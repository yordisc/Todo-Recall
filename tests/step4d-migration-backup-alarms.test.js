import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    generateDataKey,
    exportRawKeyBase64,
    encryptWithKey,
    decryptWithKey,
    unwrapDataKey,
    verifyPasswordHash,
    clearActiveDataKey,
    setActiveDataKey,
} from '../js/model/storage/encrypt/encrypt.js';
import { lockVault } from '../js/model/storage/encrypt/session.js';
import {
    LEGACY_KEY_NAME,
    VAULT_ENVELOPE_KEY,
    migrateLegacyData,
} from '../js/model/storage/encrypt/migration.js';
import {
    BACKUP_FORMAT,
    createEncryptedBackup,
    restoreEncryptedBackup,
} from '../js/model/storage/encrypt/backup.js';

function createChromeMock() {
    const localStore = {};
    const sessionStore = {};
    const alarmsStore = new Map();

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
            getURL: (p) => `chrome-extension://test-ext/${p}`,
        },
        storage: {
            local: makeArea(localStore),
            session: makeArea(sessionStore),
        },
        alarms: {
            create: vi.fn(async (name, info) => {
                alarmsStore.set(name, { name, scheduledTime: info.when });
            }),
            get: vi.fn(async (name) => alarmsStore.get(name)),
            getAll: vi.fn(async () => Array.from(alarmsStore.values())),
            clear: vi.fn(async (name) => alarmsStore.delete(name)),
        },
        notifications: {
            create: vi.fn(async () => 'notif-1'),
        },
        permissions: {
            contains: vi.fn(async () => true),
        },
        tabs: {
            create: vi.fn(async () => ({ id: 1 })),
            query: vi.fn(async () => []),
            remove: vi.fn(async () => {}),
        },
    };

    return { chromeMock, localStore, sessionStore, alarmsStore };
}

function createFakeWebLocalStorage(initial = {}) {
    const map = new Map(Object.entries(initial));
    return {
        map,
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

describe('Step 4D · Verified migration, encrypted backup, and locked-vault alarms', () => {
    let mock;

    beforeEach(async () => {
        clearActiveDataKey();
        mock = createChromeMock();
        globalThis.chrome = mock.chromeMock;
        await lockVault();
    });

    it('migrates legacy v0.1.0 data, verifies round-trip, hashes passwords, drops default user, then deletes legacy key and localStorage copies', async () => {
        const legacyKey = await generateDataKey();
        const legacyKeyBase64 = await exportRawKeyBase64(legacyKey);

        const legacyTasks = [
            { id: 't1', iduser: 'u1', title: 'Legacy Task', description: 'Desc', password: 'task-secret' },
        ];
        const legacyUsers = [
            { id: 'user-0000', username: 'default', password: 'default', active: false },
            { id: 'u1', username: 'alice', password: 'user-secret', active: true },
        ];

        mock.localStore[LEGACY_KEY_NAME] = legacyKeyBase64;
        mock.localStore.tasks = `ENC:${await encryptWithKey(legacyKey, legacyTasks)}`;
        mock.localStore.archivedTasks = `ENC:${await encryptWithKey(legacyKey, [])}`;
        mock.localStore.trashTasks = `ENC:${await encryptWithKey(legacyKey, [])}`;
        mock.localStore.users = `ENC:${await encryptWithKey(legacyKey, legacyUsers)}`;

        const webLocalStorage = createFakeWebLocalStorage({
            tasks: JSON.stringify(legacyTasks),
            archivedTasks: '[]',
            trashTasks: '[]',
            translations: '{"en":{}}',
        });

        const result = await migrateLegacyData('NewMasterPass1!', {
            legacyLocalStorage: webLocalStorage,
        });

        expect(result.migrated).toBe(true);
        expect(result.counts).toEqual({ tasks: 1, archivedTasks: 0, trashTasks: 0, users: 1 });

        // Legacy key and plaintext copies MUST be gone only after verification
        expect(LEGACY_KEY_NAME in mock.localStore).toBe(false);
        expect(webLocalStorage.map.has('tasks')).toBe(false);
        expect(webLocalStorage.map.has('archivedTasks')).toBe(false);
        expect(webLocalStorage.map.has('trashTasks')).toBe(false);
        expect(webLocalStorage.map.has('translations')).toBe(true);

        // Decrypt with new master password and verify no plaintext passwords remain
        const newKey = await unwrapDataKey(mock.localStore[VAULT_ENVELOPE_KEY], 'NewMasterPass1!');
        const migratedTasks = await decryptWithKey(newKey, mock.localStore.tasks.slice(4));
        const migratedUsers = await decryptWithKey(newKey, mock.localStore.users.slice(4));

        expect(migratedTasks).toHaveLength(1);
        expect('password' in migratedTasks[0]).toBe(false);
        expect(await verifyPasswordHash('task-secret', migratedTasks[0].passwordHash)).toBe(true);

        expect(migratedUsers).toHaveLength(1);
        expect(migratedUsers[0].username).toBe('alice');
        expect('password' in migratedUsers[0]).toBe(false);
        expect(await verifyPasswordHash('user-secret', migratedUsers[0].passwordHash)).toBe(true);
    });

    it('rolls back and preserves legacy encryptionKey + localStorage copies if verification fails', async () => {
        const legacyKey = await generateDataKey();
        const legacyKeyBase64 = await exportRawKeyBase64(legacyKey);
        const originalEncryptedTasks = `ENC:${await encryptWithKey(legacyKey, [{ id: 't1', title: 'Keep me' }])}`;

        mock.localStore[LEGACY_KEY_NAME] = legacyKeyBase64;
        mock.localStore.tasks = originalEncryptedTasks;

        const webLocalStorage = createFakeWebLocalStorage({
            tasks: '[{"id":"t1","title":"Keep me"}]',
        });

        await expect(
            migrateLegacyData('MasterPass1!', {
                legacyLocalStorage: webLocalStorage,
                verifyHook: async () => {
                    throw new Error('Simulated verification failure');
                },
            })
        ).rejects.toThrow('Simulated verification failure');

        // Legacy key, original data, and localStorage copies must remain untouched
        expect(mock.localStore[LEGACY_KEY_NAME]).toBe(legacyKeyBase64);
        expect(mock.localStore.tasks).toBe(originalEncryptedTasks);
        expect(VAULT_ENVELOPE_KEY in mock.localStore).toBe(false);
        expect(webLocalStorage.map.has('tasks')).toBe(true);
    });

    it('creates and restores encrypted JSON backups using an independent backup password', async () => {
        const payload = {
            tasks: [{ id: 't1', title: 'Backed up task', url: 'https://example.com' }],
            archivedTasks: [],
        };

        const backup = await createEncryptedBackup(payload, 'BackupOnlyPass#1');
        expect(backup.format).toBe(BACKUP_FORMAT);
        expect(JSON.stringify(backup)).not.toContain('Backed up task');

        await expect(restoreEncryptedBackup(backup, 'WrongPass#1')).rejects.toThrow(/incorrect password/i);
        await expect(restoreEncryptedBackup({ ...backup, format: 'other' }, 'BackupOnlyPass#1')).rejects.toThrow(/Unrecognized/);

        const restored = await restoreEncryptedBackup(JSON.stringify(backup), 'BackupOnlyPass#1');
        expect(restored.data).toEqual(payload);
        expect(typeof restored.exportedAt).toBe('string');
    });

    it('stores only {id, when} outside encryption, shows generic notification while locked, and flushes tab actions after unlock', async () => {
        vi.resetModules();
        const tasks = [
            {
                id: 'alarm-task-1',
                title: 'Secret Medical Reminder',
                description: 'Confidential details',
                url: 'https://private.example/report',
                action: 'openLink',
                timer: '25',
                pomodoro: true,
                destroy: false,
            },
        ];
        const fetchTasks = vi.fn(async () => tasks);

        vi.doMock('../js/model/init.js', () => ({
            default: { fetchTasks },
            userManager: { getCurrentUser: vi.fn(async () => null), loadUsers: vi.fn(async () => {}) },
        }));

        const {
            ALARM_SCHEDULE_KEY,
            PENDING_ALARM_ACTIONS_KEY,
            setAlarm,
            handleAlarm,
            flushPendingAlarmActions,
        } = await import('../js/model/background/alarm.js');

        // Store alarm schedule metadata — must contain strictly { id, when }
        await setAlarm(tasks[0]);
        const schedule = mock.localStore[ALARM_SCHEDULE_KEY];
        expect(schedule).toHaveLength(1);
        expect(Object.keys(schedule[0]).sort()).toEqual(['id', 'when']);
        expect(JSON.stringify(schedule)).not.toContain('Secret Medical');
        expect(JSON.stringify(schedule)).not.toContain('private.example');

        // Fire alarm while vault is LOCKED
        await handleAlarm({ name: 'alarm-task-1' });
        expect(fetchTasks).not.toHaveBeenCalled();
        expect(mock.chromeMock.notifications.create).toHaveBeenCalledWith(
            'todo-recall:alarm-task-1',
            expect.objectContaining({
                title: 'ToDo Recall',
                message: 'Tienes un recordatorio',
                buttons: [{ title: 'Posponer 10 min' }],
            })
        );
        expect(mock.chromeMock.tabs.create).not.toHaveBeenCalled();
        expect(mock.localStore[PENDING_ALARM_ACTIONS_KEY]).toHaveLength(1);
        expect(mock.localStore[PENDING_ALARM_ACTIONS_KEY][0].id).toBe('alarm-task-1');

        // Unlock vault via session storage (visible across module instances) and flush pending actions
        const key = await generateDataKey();
        const { saveSessionKey: saveFreshSessionKey } = await import('../js/model/storage/encrypt/session.js');
        await saveFreshSessionKey(key);
        const executed = await flushPendingAlarmActions();
        expect(executed).toBe(1);
        expect(mock.chromeMock.tabs.create).toHaveBeenCalledWith({
            url: 'https://private.example/report',
            active: false,
        });
        expect(mock.localStore[PENDING_ALARM_ACTIONS_KEY]).toEqual([]);
    });
});
