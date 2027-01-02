import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Locked vault guards in background.js, alarm.js, and storagetask.js', () => {
    let errorSpy;

    beforeEach(() => {
        vi.resetModules();
        errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        errorSpy.mockRestore();
    });

    it('skips reading encrypted users/tasks in background.js storage.onChanged while vault is locked', async () => {
        let onChangedListener = null;
        const loadUsers = vi.fn(async () => {
            throw new Error('Vault is locked: cannot read encrypted key "users".');
        });
        const getCurrentUser = vi.fn(async () => ({ id: 'u1' }));
        const removeOldAlarms = vi.fn(async () => {});
        const setupAlarms = vi.fn(async () => {});

        globalThis.chrome = {
            runtime: {
                onInstalled: { addListener: vi.fn() },
                onStartup: { addListener: vi.fn() },
            },
            storage: {
                onChanged: {
                    addListener: vi.fn((fn) => {
                        onChangedListener = fn;
                    }),
                },
                local: { get: vi.fn(), set: vi.fn() },
                session: { get: vi.fn((_k, cb) => cb({})) },
            },
            alarms: { onAlarm: { addListener: vi.fn() }, getAll: vi.fn(async () => []) },
            notifications: { onButtonClicked: { addListener: vi.fn() } },
            commands: { onCommand: { addListener: vi.fn() } },
        };

        vi.doMock('../js/model/extension/extOrWeb.js', () => ({
            checkIfExtensionOrWeb: () => ({ environment: 'extension', browserName: 'Edge' }),
        }));
        vi.doMock('../js/model/init.js', () => ({
            userManager: { loadUsers, getCurrentUser },
        }));
        vi.doMock('../js/model/background/alarm.js', () => ({
            setupAlarms,
            removeOldAlarms,
            handleAlarm: vi.fn(),
            handleNotificationButtonClick: vi.fn(),
        }));
        vi.doMock('../js/model/storage/encrypt/encrypt.js', () => ({
            isVaultUnlocked: () => false,
        }));
        vi.doMock('../js/model/storage/encrypt/session.js', () => ({
            isAutoLockAlarm: () => false,
            lockVault: vi.fn(),
            clearAutoLockAlarm: vi.fn(),
            restoreSessionKey: vi.fn(async () => false),
        }));

        await import('../js/model/background/background.js');
        await onChangedListener({ users: { newValue: 'ENC:abc' } }, 'local');
        await onChangedListener({ tasks: { newValue: 'ENC:def' } }, 'local');

        expect(loadUsers).not.toHaveBeenCalled();
        expect(removeOldAlarms).not.toHaveBeenCalled();
        expect(setupAlarms).not.toHaveBeenCalled();
        expect(errorSpy).not.toHaveBeenCalled();
    });

    it('catches mid-race "Vault is locked" rejections in background.js storage.onChanged without throwing', async () => {
        let onChangedListener = null;
        const loadUsers = vi.fn(async () => {
            throw new Error('Vault is locked: cannot read encrypted key "users".');
        });

        globalThis.chrome = {
            runtime: {
                onInstalled: { addListener: vi.fn() },
                onStartup: { addListener: vi.fn() },
            },
            storage: {
                onChanged: {
                    addListener: vi.fn((fn) => {
                        onChangedListener = fn;
                    }),
                },
                local: { get: vi.fn(), set: vi.fn() },
            },
            alarms: { onAlarm: { addListener: vi.fn() } },
            notifications: { onButtonClicked: { addListener: vi.fn() } },
            commands: { onCommand: { addListener: vi.fn() } },
        };

        vi.doMock('../js/model/extension/extOrWeb.js', () => ({
            checkIfExtensionOrWeb: () => ({ environment: 'extension', browserName: 'Edge' }),
        }));
        vi.doMock('../js/model/init.js', () => ({
            userManager: { loadUsers, getCurrentUser: vi.fn() },
        }));
        vi.doMock('../js/model/background/alarm.js', () => ({
            setupAlarms: vi.fn(),
            removeOldAlarms: vi.fn(),
            handleAlarm: vi.fn(),
            handleNotificationButtonClick: vi.fn(),
        }));
        vi.doMock('../js/model/storage/encrypt/encrypt.js', () => ({
            isVaultUnlocked: () => true,
        }));
        vi.doMock('../js/model/storage/encrypt/session.js', () => ({
            isAutoLockAlarm: () => false,
            lockVault: vi.fn(),
            clearAutoLockAlarm: vi.fn(),
            restoreSessionKey: vi.fn(async () => true),
        }));

        await import('../js/model/background/background.js');
        await expect(
            onChangedListener({ users: { newValue: 'ENC:abc' } }, 'local')
        ).resolves.toBeUndefined();

        expect(errorSpy).not.toHaveBeenCalled();
    });

    it('returns early from removeOldAlarms without fetching tasks when vault is locked', async () => {
        const fetchTasks = vi.fn(async () => {
            throw new Error('Vault is locked: cannot read encrypted key "tasks".');
        });
        const getAll = vi.fn(async () => []);

        globalThis.chrome = {
            storage: { local: { get: vi.fn((_k, cb) => cb({})) } },
            alarms: { getAll, clear: vi.fn() },
        };

        vi.doMock('../js/model/init.js', () => ({
            default: { fetchTasks },
            userManager: { getCurrentUser: vi.fn(async () => null) },
        }));
        vi.doMock('../js/model/storage/encrypt/encrypt.js', () => ({
            isVaultUnlocked: () => false,
        }));
        vi.doMock('../js/model/storage/encrypt/session.js', () => ({
            restoreSessionKey: vi.fn(async () => false),
        }));

        const { removeOldAlarms } = await import('../js/model/background/alarm.js');
        await removeOldAlarms('u1');

        expect(fetchTasks).not.toHaveBeenCalled();
        expect(getAll).not.toHaveBeenCalled();
        expect(errorSpy).not.toHaveBeenCalled();
    });

    it('returns [] silently in StorageTask.fetchTasks when StorageWrapper throws Vault is locked', async () => {
        const { default: StorageTask } = await import('../js/model/storage/storagetask.js');
        const lockedWrapper = {
            getItem: vi.fn(async () => {
                throw new Error('Vault is locked: cannot read encrypted key "tasks".');
            }),
        };
        const taskManager = new StorageTask({}, lockedWrapper);

        const result = await taskManager.fetchTasks();
        expect(result).toEqual([]);
        expect(errorSpy).not.toHaveBeenCalled();

        // Real unexpected errors must still be logged
        const brokenWrapper = {
            getItem: vi.fn(async () => {
                throw new Error('Storage corruption');
            }),
        };
        const brokenManager = new StorageTask({}, brokenWrapper);
        expect(await brokenManager.fetchTasks()).toEqual([]);
        expect(errorSpy).toHaveBeenCalledTimes(1);
    });
});
