import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    createVaultKeyBundle,
    clearActiveDataKey,
    isVaultUnlocked,
} from '../js/model/storage/encrypt/encrypt.js';
import {
    SESSION_KEY_NAME,
    SESSION_LAST_ACTIVITY_NAME,
    AUTO_LOCK_MINUTES_KEY,
    DEFAULT_AUTO_LOCK_MINUTES,
    AUTO_LOCK_ALARM_NAME,
    getAutoLockMinutes,
    setAutoLockMinutes,
    unlockVault,
    restoreSessionKey,
    touchSessionActivity,
    lockVault,
} from '../js/model/storage/encrypt/session.js';
import StorageWrapper from '../js/model/storage/storagewrapper.js';

function createChromeStorageMock() {
    const localStore = {};
    const sessionStore = {};
    const alarmsStore = new Map();
    const alarmListeners = [];

    const makeArea = (store) => ({
        get: vi.fn((keys, cb) => {
            const list = Array.isArray(keys) ? keys : [keys];
            const out = {};
            for (const k of list) {
                if (k in store) out[k] = store[k];
            }
            cb(out);
        }),
        set: vi.fn((items, cb) => {
            Object.assign(store, items);
            if (cb) cb();
        }),
        remove: vi.fn((keys, cb) => {
            const list = Array.isArray(keys) ? keys : [keys];
            for (const k of list) delete store[k];
            if (cb) cb();
        }),
        clear: vi.fn((cb) => {
            for (const k of Object.keys(store)) delete store[k];
            if (cb) cb();
        }),
    });

    const chromeMock = {
        runtime: {
            id: 'test-ext',
            onInstalled: { addListener: vi.fn() },
            onStartup: { addListener: vi.fn() },
        },
        storage: {
            local: makeArea(localStore),
            session: makeArea(sessionStore),
            onChanged: { addListener: vi.fn() },
        },
        alarms: {
            create: vi.fn(async (name, info) => {
                alarmsStore.set(name, { name, scheduledTime: info.when });
            }),
            clear: vi.fn(async (name) => alarmsStore.delete(name)),
            get: vi.fn(async (name) => alarmsStore.get(name)),
            getAll: vi.fn(async () => Array.from(alarmsStore.values())),
            onAlarm: { addListener: vi.fn((fn) => alarmListeners.push(fn)) },
        },
    };

    return { chromeMock, localStore, sessionStore, alarmsStore, alarmListeners };
}

describe('Step 4B · Session storage, auto-lock, and fail-closed StorageWrapper', () => {
    let mock;

    beforeEach(async () => {
        clearActiveDataKey();
        mock = createChromeStorageMock();
        globalThis.chrome = mock.chromeMock;
        await lockVault();
    });

    it('stores unlocked key ONLY in chrome.storage.session and schedules default 15-min auto-lock', async () => {
        const { envelope } = await createVaultKeyBundle('master-pass');
        await unlockVault(envelope, 'master-pass');

        expect(isVaultUnlocked()).toBe(true);
        expect(typeof mock.sessionStore[SESSION_KEY_NAME]).toBe('string');
        expect(SESSION_KEY_NAME in mock.localStore).toBe(false);
        expect(await getAutoLockMinutes()).toBe(DEFAULT_AUTO_LOCK_MINUTES);
        expect(mock.alarmsStore.has(AUTO_LOCK_ALARM_NAME)).toBe(true);

        const alarm = mock.alarmsStore.get(AUTO_LOCK_ALARM_NAME);
        const deltaMinutes = (alarm.scheduledTime - Date.now()) / 60000;
        expect(deltaMinutes).toBeGreaterThan(14.5);
        expect(deltaMinutes).toBeLessThanOrEqual(15.1);
    });

    it('restores the key from session storage and auto-locks once inactivity exceeds configured timeout', async () => {
        const { envelope } = await createVaultKeyBundle('master-pass');
        await unlockVault(envelope, 'master-pass');

        // Simulate popup reopen / service worker restart (in-memory cleared)
        clearActiveDataKey();
        expect(isVaultUnlocked()).toBe(false);

        const restored = await restoreSessionKey();
        expect(restored).toBe(true);
        expect(isVaultUnlocked()).toBe(true);

        // Configure 5-minute timeout and simulate 6 minutes of inactivity
        await setAutoLockMinutes(5);
        expect(mock.localStore[AUTO_LOCK_MINUTES_KEY]).toBe(5);
        mock.sessionStore[SESSION_LAST_ACTIVITY_NAME] = Date.now() - 6 * 60 * 1000;
        clearActiveDataKey();

        const expiredRestore = await restoreSessionKey();
        expect(expiredRestore).toBe(false);
        expect(isVaultUnlocked()).toBe(false);
        expect(SESSION_KEY_NAME in mock.sessionStore).toBe(false);
        expect(mock.alarmsStore.has(AUTO_LOCK_ALARM_NAME)).toBe(false);
    });

    it('touches activity and clears all session state on manual lock', async () => {
        const { envelope } = await createVaultKeyBundle('master-pass');
        await unlockVault(envelope, 'master-pass');

        const oldActivity = Date.now() - 60_000;
        mock.sessionStore[SESSION_LAST_ACTIVITY_NAME] = oldActivity;
        await touchSessionActivity();
        expect(mock.sessionStore[SESSION_LAST_ACTIVITY_NAME]).toBeGreaterThan(oldActivity);

        await lockVault();
        expect(isVaultUnlocked()).toBe(false);
        expect(SESSION_KEY_NAME in mock.sessionStore).toBe(false);
        expect(mock.alarmsStore.has(AUTO_LOCK_ALARM_NAME)).toBe(false);
    });

    it('fails closed in StorageWrapper when locked while allowing public metadata keys', async () => {
        const wrapper = new StorageWrapper();
        const { envelope } = await createVaultKeyBundle('master-pass');

        // Locked: sensitive writes MUST throw and never fall back to plaintext
        await expect(wrapper.setItem('tasks', [{ title: 'Secret' }])).rejects.toThrow(/Vault is locked/);
        expect('tasks' in mock.localStore).toBe(false);

        // Unknown keys also default to fail-closed
        await expect(wrapper.setItem('customSecret', { token: '123' })).rejects.toThrow(/Vault is locked/);
        expect('customSecret' in mock.localStore).toBe(false);

        // Public metadata keys still work while locked
        await wrapper.setItem('language', 'es');
        expect(await wrapper.getItem('language')).toBe('es');

        // Unlock, save encrypted tasks, verify ENC: prefix, then lock and verify reads throw
        await unlockVault(envelope, 'master-pass');
        await wrapper.setItem('tasks', [{ id: 't1', title: 'Private Task' }]);
        expect(mock.localStore.tasks.startsWith('ENC:')).toBe(true);
        expect(mock.localStore.tasks).not.toContain('Private Task');
        expect(await wrapper.getItem('tasks')).toEqual([{ id: 't1', title: 'Private Task' }]);

        await lockVault();
        wrapper.invalidateEncryptionState();
        await expect(wrapper.getItem('tasks')).rejects.toThrow(/Vault is locked/);
    });

    it('intercepts AUTO_LOCK_ALARM_NAME in background.js without forwarding to handleAlarm', async () => {
        vi.resetModules();
        const handleAlarm = vi.fn(async () => {});
        const lockVaultMock = vi.fn(async () => {});
        const clearAutoLockAlarmMock = vi.fn(async () => {});

        vi.doMock('../js/model/init.js', () => ({
            default: { fetchTasks: vi.fn(async () => []) },
            userManager: { loadUsers: vi.fn(async () => {}), getCurrentUser: vi.fn(async () => null) },
        }));
        vi.doMock('../js/model/background/alarm.js', () => ({
            setupAlarms: vi.fn(async () => {}),
            removeOldAlarms: vi.fn(async () => {}),
            handleAlarm,
            handleNotificationButtonClick: vi.fn(),
        }));
        vi.doMock('../js/model/storage/encrypt/session.js', () => ({
            isAutoLockAlarm: (alarm) => alarm?.name === AUTO_LOCK_ALARM_NAME,
            lockVault: lockVaultMock,
            clearAutoLockAlarm: clearAutoLockAlarmMock,
        }));

        await import('../js/model/background/background.js');
        expect(mock.alarmListeners).toHaveLength(1);

        await mock.alarmListeners[0]({ name: AUTO_LOCK_ALARM_NAME });
        expect(lockVaultMock).toHaveBeenCalledTimes(1);
        expect(handleAlarm).not.toHaveBeenCalled();

        await mock.alarmListeners[0]({ name: 'task-123' });
        expect(handleAlarm).toHaveBeenCalledWith({ name: 'task-123' });
    });
});
