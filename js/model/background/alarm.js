// model/background/alarm.js

import TaskData from '../data/taskdata.js';
import taskManager, { userManager } from '../init.js';
import { destroyTask } from './destroytask.js';
import {
    createNotification,
    createLockedNotification,
    SNOOZE_MINUTES,
    parseTaskIdFromNotificationId,
} from './notification.js';
import { executeTaskAction, rescheduleTask, reschedulePomodoroTask } from './managertask.js';
import { isVaultUnlocked } from '../storage/encrypt/encrypt.js';
import { restoreSessionKey } from '../storage/encrypt/session.js';

const ALARM_META_KEY = 'alarmMeta';
export const ALARM_SCHEDULE_KEY = 'alarmSchedule';
export const PENDING_ALARM_ACTIONS_KEY = 'pendingAlarmActions';

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

async function getLocalJson(key, fallback) {
    const storage = getBrowser()?.storage?.local;
    if (!storage) return fallback;
    return new Promise((resolve) => {
        storage.get([key], (result) => {
            resolve(result?.[key] !== undefined ? result[key] : fallback);
        });
    });
}

async function setLocalJson(key, value) {
    const storage = getBrowser()?.storage?.local;
    if (!storage) return;
    return new Promise((resolve) => {
        storage.set({ [key]: value }, () => resolve());
    });
}

async function getAlarmMeta() {
    const meta = await getLocalJson(ALARM_META_KEY, {});
    return meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {};
}

async function saveAlarmMeta(meta) {
    await setLocalJson(ALARM_META_KEY, meta);
}

export async function getAlarmSchedule() {
    const schedule = await getLocalJson(ALARM_SCHEDULE_KEY, []);
    return Array.isArray(schedule) ? schedule : [];
}

async function saveAlarmSchedule(schedule) {
    // Store strictly { id, when } outside encryption — never title, description, URL, or password
    const minimal = schedule
        .filter((entry) => entry && typeof entry.id === 'string' && Number.isFinite(entry.when))
        .map(({ id, when }) => ({ id, when }));
    await setLocalJson(ALARM_SCHEDULE_KEY, minimal);
}

async function upsertAlarmSchedule(id, when) {
    const schedule = await getAlarmSchedule();
    const filtered = schedule.filter((entry) => entry.id !== id);
    filtered.push({ id, when });
    await saveAlarmSchedule(filtered);
}

async function removeAlarmSchedule(id) {
    const schedule = await getAlarmSchedule();
    const filtered = schedule.filter((entry) => entry.id !== id);
    if (filtered.length !== schedule.length) {
        await saveAlarmSchedule(filtered);
    }
}

export async function getPendingAlarmActions() {
    const pending = await getLocalJson(PENDING_ALARM_ACTIONS_KEY, []);
    return Array.isArray(pending) ? pending : [];
}

async function queuePendingAlarmAction(taskId) {
    const pending = await getPendingAlarmActions();
    if (!pending.some((item) => item.id === taskId)) {
        pending.push({ id: taskId, triggeredAt: Date.now() });
        await setLocalJson(PENDING_ALARM_ACTIONS_KEY, pending);
    }
}

async function clearPendingAlarmActions() {
    await setLocalJson(PENDING_ALARM_ACTIONS_KEY, []);
}

function getTimerSignature(task) {
    return task.pomodoro ? `p:${parseInt(task.timer, 10)}` : String(task.timer);
}

export async function setAlarm(task, metaOverride = null) {
    const ext = getBrowser();

    if (!task.timer) {
        await ext.alarms.clear(task.id);
        await removeAlarmSchedule(task.id);
        return false;
    }

    const now = new Date();
    const nowMs = now.getTime();
    const existing = await ext.alarms.get(task.id);
    const meta = metaOverride || await getAlarmMeta();
    const signature = getTimerSignature(task);

    let alarmTime;

    if (task.pomodoro) {
        const minutes = parseInt(task.timer, 10);
        if (isNaN(minutes) || minutes <= 0) {
            console.error(`Invalid timer for Pomodoro task: ${task.id}`);
            return false;
        }
        if (existing && existing.scheduledTime > nowMs && meta[task.id] === signature) {
            await upsertAlarmSchedule(task.id, existing.scheduledTime);
            return false;
        }
        alarmTime = nowMs + minutes * 60 * 1000;
    } else {
        alarmTime = calculateAlarmTime(task.timer, now);
        if (isNaN(alarmTime)) {
            console.error(`Invalid alarm time for task: ${task.id}`);
            return false;
        }
        if (task.timer.includes('T') && alarmTime <= nowMs) {
            if (existing) {
                await ext.alarms.clear(task.id);
            }
            await removeAlarmSchedule(task.id);
            delete meta[task.id];
            if (!metaOverride) await saveAlarmMeta(meta);
            return false;
        }
        if (existing && Math.abs(existing.scheduledTime - alarmTime) < 1000) {
            meta[task.id] = signature;
            await upsertAlarmSchedule(task.id, existing.scheduledTime);
            if (!metaOverride) await saveAlarmMeta(meta);
            return false;
        }
    }

    await ext.alarms.create(task.id, { when: alarmTime });
    await upsertAlarmSchedule(task.id, alarmTime);
    meta[task.id] = signature;
    if (!metaOverride) await saveAlarmMeta(meta);
    return true;
}

export function calculateAlarmTime(timer, now = new Date()) {
    if (typeof timer !== 'string' || !timer.trim()) {
        return NaN;
    }

    if (timer.includes('T')) {
        const alarmTime = new Date(timer).getTime();
        if (isNaN(alarmTime)) {
            console.error('Invalid datetime-local format for timer');
            return NaN;
        }
        return alarmTime;
    } else {
        const [hours, minutes] = timer.split(':').map(Number);
        if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
            console.error('Invalid time format for timer');
            return NaN;
        }

        const targetTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
        if (now > targetTime) {
            targetTime.setDate(targetTime.getDate() + 1);
        }
        return targetTime.getTime();
    }
}

export async function flushPendingAlarmActions() {
    const pending = await getPendingAlarmActions();
    if (pending.length === 0) {
        return 0;
    }
    if (!isVaultUnlocked() && !(await restoreSessionKey())) {
        return 0;
    }

    // Clear first so a failing action does not cause infinite retries
    await clearPendingAlarmActions();

    const tasks = await taskManager.fetchTasks();
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    let executed = 0;

    for (const entry of pending) {
        const task = taskMap.get(entry.id);
        if (!task) continue;

        await executeTaskAction(task);
        executed++;

        if (task.destroy) {
            await destroyTask(task);
            await removeAlarmSchedule(task.id);
        } else if (task.pomodoro) {
            await reschedulePomodoroTask(task);
        } else if (typeof task.timer === 'string' && !task.timer.includes('T') && task.timer) {
            await rescheduleTask(task);
        } else {
            await removeAlarmSchedule(task.id);
        }
    }

    return executed;
}

export async function snoozeAlarm(taskId, minutes = SNOOZE_MINUTES) {
    if (!taskId || typeof taskId !== 'string') {
        throw new Error('A valid taskId is required to snooze an alarm.');
    }
    const snoozeMinutes = Number.isFinite(Number(minutes)) && Number(minutes) > 0
        ? Number(minutes)
        : SNOOZE_MINUTES;
    const when = Date.now() + snoozeMinutes * 60 * 1000;
    const ext = getBrowser();
    await ext.alarms.create(taskId, { when });
    await upsertAlarmSchedule(taskId, when);
    return { id: taskId, when };
}

export async function handleNotificationButtonClick(notificationId, buttonIndex) {
    if (buttonIndex !== 0) {
        return false;
    }
    const taskId = parseTaskIdFromNotificationId(notificationId);
    if (!taskId) {
        return false;
    }
    await snoozeAlarm(taskId, SNOOZE_MINUTES);
    const ext = getBrowser();
    if (ext?.notifications?.clear) {
        await ext.notifications.clear(notificationId);
    }
    return true;
}

function isVaultLockedError(error) {
    return Boolean(error?.message && error.message.includes('Vault is locked'));
}

export async function handleAlarm(alarm) {
    try {
        const unlocked = isVaultUnlocked() || await restoreSessionKey();
        if (!unlocked) {
            await createLockedNotification(alarm.name);
            await queuePendingAlarmAction(alarm.name);
            return;
        }

        let tasks = await taskManager.fetchTasks();
        let task = tasks.find(t => t.id === alarm.name);

        if (!task) {
            await removeAlarmSchedule(alarm.name);
            return;
        }

        let currentUser = await userManager.getCurrentUser();
        if (currentUser) {
            let now = new Date().toISOString();
            currentUser.setLastAlarm(now);
            await userManager.saveUsers();
        } else {
            console.error('No current user available');
        }

        await createNotification(task);
        await executeTaskAction(task);

        if (task.destroy) {
            await destroyTask(task);
            await removeAlarmSchedule(task.id);
        } else if (task.pomodoro) {
            await reschedulePomodoroTask(task);
        } else if (!task.timer.includes('T')) {
            await rescheduleTask(task);
        } else {
            await removeAlarmSchedule(task.id);
        }
    } catch (error) {
        if (isVaultLockedError(error)) {
            return;
        }
        console.error('Error handling alarm:', error);
    }
}

export async function setupAlarms() {
    try {
        if (!isVaultUnlocked() && !(await restoreSessionKey())) {
            return;
        }

        let currentUser = await userManager.getCurrentUser();
        if (!currentUser) {
            await userManager.loadUsers();
            currentUser = await userManager.getCurrentUser();
        }
        if (!currentUser) {
            console.log('No active user found');
            return;
        }

        let tasks = await taskManager.fetchTasks();
        console.log('Current user:', currentUser.id);

        await removeOldAlarms(currentUser.id, tasks);

        const meta = await getAlarmMeta();
        let userTasks = tasks.filter(task => task.iduser === currentUser.id);

        for (let task of userTasks.filter(task => !task.archived && !task.trashed)) {
            await setAlarm(new TaskData(task), meta);
        }

        await saveAlarmMeta(meta);
    } catch (error) {
        if (isVaultLockedError(error)) {
            return;
        }
        console.error('Error setting up alarms:', error);
    }
}

export async function removeOldAlarms(currentUserId, prefetchedTasks = null) {
    try {
        if (!prefetchedTasks && !isVaultUnlocked() && !(await restoreSessionKey())) {
            return;
        }
        const ext = getBrowser();
        const alarms = await ext.alarms.getAll();
        const tasks = prefetchedTasks || await taskManager.fetchTasks();
        const taskMap = new Map(tasks.map(t => [t.id, t]));
        const meta = await getAlarmMeta();
        let metaChanged = false;

        for (const alarm of alarms) {
            if (alarm.name === '__vault_auto_lock__') continue;
            const task = taskMap.get(alarm.name);
            if (!task || task.iduser !== currentUserId || task.archived || task.trashed || !task.timer) {
                await ext.alarms.clear(alarm.name);
                await removeAlarmSchedule(alarm.name);
                if (alarm.name in meta) {
                    delete meta[alarm.name];
                    metaChanged = true;
                }
                console.log(`Cleared alarm for task ID: ${alarm.name}`);
            }
        }

        if (metaChanged) {
            await saveAlarmMeta(meta);
        }
    } catch (error) {
        if (isVaultLockedError(error)) {
            return;
        }
        console.error('Error removing old alarms:', error);
    }
}