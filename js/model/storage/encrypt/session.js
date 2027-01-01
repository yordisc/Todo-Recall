// model/storage/encrypt/session.js
import {
    exportRawKeyBase64,
    importRawKeyBase64,
    unwrapDataKey,
    setActiveDataKey,
    clearActiveDataKey,
    isVaultUnlocked,
} from './encrypt.js';

export const SESSION_KEY_NAME = 'vaultDataKey';
export const SESSION_LAST_ACTIVITY_NAME = 'vaultLastActivity';
export const AUTO_LOCK_MINUTES_KEY = 'autoLockMinutes';
export const DEFAULT_AUTO_LOCK_MINUTES = 15;
export const MIN_AUTO_LOCK_MINUTES = 1;
export const MAX_AUTO_LOCK_MINUTES = 1440;
export const AUTO_LOCK_ALARM_NAME = '__vault_auto_lock__';

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

function getSessionStorage() {
    return getBrowser()?.storage?.session || null;
}

function getLocalStorageArea() {
    return getBrowser()?.storage?.local || null;
}

function getAlarmsApi() {
    return getBrowser()?.alarms || null;
}

function sessionGet(keys) {
    const session = getSessionStorage();
    if (!session) return Promise.resolve({});
    return new Promise((resolve) => {
        const result = session.get(keys, (items) => resolve(items || {}));
        if (result && typeof result.then === 'function') {
            result.then((items) => resolve(items || {})).catch(() => resolve({}));
        }
    });
}

function sessionSet(items) {
    const session = getSessionStorage();
    if (!session) return Promise.resolve();
    return new Promise((resolve) => {
        const result = session.set(items, () => resolve());
        if (result && typeof result.then === 'function') {
            result.then(() => resolve()).catch(() => resolve());
        }
    });
}

function sessionRemove(keys) {
    const session = getSessionStorage();
    if (!session) return Promise.resolve();
    return new Promise((resolve) => {
        const result = session.remove(keys, () => resolve());
        if (result && typeof result.then === 'function') {
            result.then(() => resolve()).catch(() => resolve());
        }
    });
}

function localGet(keys) {
    const local = getLocalStorageArea();
    if (!local) return Promise.resolve({});
    return new Promise((resolve) => {
        const result = local.get(keys, (items) => resolve(items || {}));
        if (result && typeof result.then === 'function') {
            result.then((items) => resolve(items || {})).catch(() => resolve({}));
        }
    });
}

function localSet(items) {
    const local = getLocalStorageArea();
    if (!local) return Promise.resolve();
    return new Promise((resolve) => {
        const result = local.set(items, () => resolve());
        if (result && typeof result.then === 'function') {
            result.then(() => resolve()).catch(() => resolve());
        }
    });
}

export function normalizeAutoLockMinutes(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
        return DEFAULT_AUTO_LOCK_MINUTES;
    }
    const rounded = Math.round(parsed);
    if (rounded < MIN_AUTO_LOCK_MINUTES) return MIN_AUTO_LOCK_MINUTES;
    if (rounded > MAX_AUTO_LOCK_MINUTES) return MAX_AUTO_LOCK_MINUTES;
    return rounded;
}

export async function getAutoLockMinutes() {
    const result = await localGet([AUTO_LOCK_MINUTES_KEY]);
    return normalizeAutoLockMinutes(result[AUTO_LOCK_MINUTES_KEY]);
}

export async function setAutoLockMinutes(minutes) {
    const normalized = normalizeAutoLockMinutes(minutes);
    await localSet({ [AUTO_LOCK_MINUTES_KEY]: normalized });
    if (isVaultUnlocked()) {
        await scheduleAutoLock(normalized);
    }
    return normalized;
}

export async function scheduleAutoLock(minutes = null) {
    const alarms = getAlarmsApi();
    if (!alarms || typeof alarms.create !== 'function') return;
    const effectiveMinutes = minutes === null
        ? await getAutoLockMinutes()
        : normalizeAutoLockMinutes(minutes);
    const when = Date.now() + effectiveMinutes * 60 * 1000;
    await alarms.create(AUTO_LOCK_ALARM_NAME, { when });
}

export async function clearAutoLockAlarm() {
    const alarms = getAlarmsApi();
    if (!alarms || typeof alarms.clear !== 'function') return;
    await alarms.clear(AUTO_LOCK_ALARM_NAME);
}

export function isAutoLockAlarm(alarm) {
    return Boolean(alarm && alarm.name === AUTO_LOCK_ALARM_NAME);
}

export async function saveSessionKey(dataKey) {
    if (!dataKey) {
        throw new Error('A valid data key is required to start a session.');
    }
    const base64Key = await exportRawKeyBase64(dataKey);
    const now = Date.now();
    setActiveDataKey(dataKey);
    // Store unlocked key ONLY in chrome.storage.session (memory), never on disk
    await sessionSet({
        [SESSION_KEY_NAME]: base64Key,
        [SESSION_LAST_ACTIVITY_NAME]: now,
    });
    await scheduleAutoLock();
    return true;
}

export async function restoreSessionKey() {
    const session = getSessionStorage();
    if (!session) {
        return isVaultUnlocked();
    }

    const stored = await sessionGet([SESSION_KEY_NAME, SESSION_LAST_ACTIVITY_NAME]);
    const base64Key = stored[SESSION_KEY_NAME];
    const lastActivity = Number(stored[SESSION_LAST_ACTIVITY_NAME]);

    if (!base64Key || typeof base64Key !== 'string') {
        clearActiveDataKey();
        return false;
    }

    const limitMinutes = await getAutoLockMinutes();
    const limitMs = limitMinutes * 60 * 1000;
    if (Number.isFinite(lastActivity) && Date.now() - lastActivity >= limitMs) {
        await lockVault();
        return false;
    }

    try {
        const dataKey = await importRawKeyBase64(base64Key);
        setActiveDataKey(dataKey);
        return true;
    } catch {
        await lockVault();
        return false;
    }
}

export async function touchSessionActivity() {
    if (!isVaultUnlocked()) {
        return false;
    }
    const now = Date.now();
    await sessionSet({ [SESSION_LAST_ACTIVITY_NAME]: now });
    await scheduleAutoLock();
    return true;
}

export async function lockVault() {
    clearActiveDataKey();
    await sessionRemove([SESSION_KEY_NAME, SESSION_LAST_ACTIVITY_NAME]);
    await clearAutoLockAlarm();
}

export async function unlockVault(envelope, password) {
    const dataKey = await unwrapDataKey(envelope, password);
    await saveSessionKey(dataKey);
    return dataKey;
}
