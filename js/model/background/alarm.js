// model/background/alarm.js

import TaskData from '../data/taskdata.js';
import taskManager, { userManager } from '../init.js';
import { destroyTask } from './destroytask.js';
import { createNotification, changeTabColorBeforeNotification } from './notification.js';
import { executeTaskAction, rescheduleTask, reschedulePomodoroTask } from './managertask.js';

const ALARM_META_KEY = 'alarmMeta';

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

async function getAlarmMeta() {
    const storage = getBrowser().storage?.local;
    if (!storage) return {};
    return new Promise((resolve) => {
        storage.get([ALARM_META_KEY], (result) => {
            resolve(result?.[ALARM_META_KEY] && typeof result[ALARM_META_KEY] === 'object'
                ? result[ALARM_META_KEY]
                : {});
        });
    });
}

async function saveAlarmMeta(meta) {
    const storage = getBrowser().storage?.local;
    if (!storage) return;
    return new Promise((resolve) => {
        storage.set({ [ALARM_META_KEY]: meta }, () => resolve());
    });
}

function getTimerSignature(task) {
    return task.pomodoro ? `p:${parseInt(task.timer, 10)}` : String(task.timer);
}

export async function setAlarm(task, metaOverride = null) {
    const ext = getBrowser();
    console.log(`Setting alarm for task: ${task.title} at ${task.timer}`);

    if (!task.timer) {
        await ext.alarms.clear(task.id);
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
            console.error(`Invalid timer for Pomodoro task: ${task.title}`);
            return false;
        }
        if (existing && existing.scheduledTime > nowMs && meta[task.id] === signature) {
            return false;
        }
        alarmTime = nowMs + minutes * 60 * 1000;
    } else {
        alarmTime = calculateAlarmTime(task.timer, now);
        if (isNaN(alarmTime)) {
            console.error(`Invalid alarm time for task: ${task.title}`);
            return false;
        }
        if (task.timer.includes('T') && alarmTime <= nowMs) {
            if (existing) {
                await ext.alarms.clear(task.id);
            }
            delete meta[task.id];
            if (!metaOverride) await saveAlarmMeta(meta);
            return false;
        }
        if (existing && Math.abs(existing.scheduledTime - alarmTime) < 1000) {
            meta[task.id] = signature;
            if (!metaOverride) await saveAlarmMeta(meta);
            return false;
        }
    }

    console.log(`Final alarm time for task: ${task.title} is ${new Date(alarmTime).toISOString()}`);
    await ext.alarms.create(task.id, { when: alarmTime });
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
            console.error(`Invalid datetime-local format for timer: ${timer}`);
            return NaN;
        }
        return alarmTime;
    } else {
        const [hours, minutes] = timer.split(':').map(Number);
        if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
            console.error(`Invalid time format for timer: ${timer}`);
            return NaN;
        }

        const targetTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
        if (now > targetTime) {
            targetTime.setDate(targetTime.getDate() + 1);
        }
        return targetTime.getTime();
    }
}

export async function handleAlarm(alarm) {
    try {
        console.log(`Alarm triggered for task ID: ${alarm.name}`);

        let tasks = await taskManager.fetchTasks();
        let task = tasks.find(t => t.id === alarm.name);

        if (!task) {
            return console.log(`Task not found for ID: ${alarm.name}`);
        }

        console.log(`Executing task: ${task.title}`);

        let currentUser = await userManager.getCurrentUser();
        if (currentUser) {
            let now = new Date().toISOString();
            currentUser.setLastAlarm(now);
            await userManager.saveUsers();
            console.log(`Last alarm set for user ${currentUser.username} at ${now}`);
        } else {
            console.error('No current user available');
        }

        await changeTabColorBeforeNotification(task);

        setTimeout(async () => {
            await createNotification(task);
            await executeTaskAction(task);

            if (task.destroy) {
                await destroyTask(task);
            } else if (task.pomodoro) {
                await reschedulePomodoroTask(task);
            } else if (!task.timer.includes('T')) {
                await rescheduleTask(task);
            }
        }, 3000);
    } catch (error) {
        console.error('Error handling alarm:', error);
    }
}

export async function setupAlarms() {
    try {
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
        console.error('Error setting up alarms:', error);
    }
}

export async function removeOldAlarms(currentUserId, prefetchedTasks = null) {
    try {
        const ext = getBrowser();
        const alarms = await ext.alarms.getAll();
        const tasks = prefetchedTasks || await taskManager.fetchTasks();
        const taskMap = new Map(tasks.map(t => [t.id, t]));
        const meta = await getAlarmMeta();
        let metaChanged = false;

        for (const alarm of alarms) {
            const task = taskMap.get(alarm.name);
            if (!task || task.iduser !== currentUserId || task.archived || task.trashed || !task.timer) {
                await ext.alarms.clear(alarm.name);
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
        console.error('Error removing old alarms:', error);
    }
}