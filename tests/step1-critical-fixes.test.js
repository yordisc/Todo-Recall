import { describe, it, expect, beforeEach, vi } from 'vitest';

function createChromeMock() {
    const alarmsStore = new Map();
    const localStore = {};
    const storageListeners = [];
    const tabs = [];

    const chromeMock = {
        runtime: {
            id: 'test-extension-id',
            onInstalled: { addListener: vi.fn() },
            onStartup: { addListener: vi.fn() },
        },
        storage: {
            local: {
                get: vi.fn((keys, cb) => {
                    const keyList = Array.isArray(keys) ? keys : [keys];
                    const res = {};
                    for (const k of keyList) {
                        if (k in localStore) res[k] = localStore[k];
                    }
                    cb(res);
                }),
                set: vi.fn((items, cb) => {
                    Object.assign(localStore, items);
                    if (cb) cb();
                }),
                remove: vi.fn((keys, cb) => {
                    const keyList = Array.isArray(keys) ? keys : [keys];
                    for (const k of keyList) delete localStore[k];
                    if (cb) cb();
                }),
                clear: vi.fn((cb) => {
                    for (const k of Object.keys(localStore)) delete localStore[k];
                    if (cb) cb();
                }),
            },
            onChanged: {
                addListener: vi.fn((fn) => storageListeners.push(fn)),
            },
        },
        alarms: {
            create: vi.fn(async (name, info) => {
                alarmsStore.set(name, { name, scheduledTime: info.when });
            }),
            get: vi.fn(async (name) => alarmsStore.get(name)),
            getAll: vi.fn(async () => Array.from(alarmsStore.values())),
            clear: vi.fn(async (name) => {
                const existed = alarmsStore.delete(name);
                return existed;
            }),
            onAlarm: { addListener: vi.fn() },
        },
        tabs: {
            query: vi.fn(async () => tabs),
            remove: vi.fn(async () => {}),
            create: vi.fn(async () => {}),
        },
        notifications: {
            create: vi.fn(async () => 'notif-1'),
        },
        permissions: {
            contains: vi.fn(async () => true),
        },
        scripting: {
            executeScript: vi.fn(async () => []),
        },
    };

    return { chromeMock, alarmsStore, localStore, storageListeners, tabs };
}

describe('Step 1 · Critical fixes', () => {
    let mock;

    beforeEach(() => {
        vi.resetModules();
        mock = createChromeMock();
        globalThis.chrome = mock.chromeMock;
    });

    describe('managertask.js · URL wildcard escaping', () => {
        it('escapes regex metacharacters before expanding * wildcards', async () => {
            const { buildUrlPatternRegex } = await import('../js/model/background/managertask.js');

            const regex = buildUrlPatternRegex('https://example.com/a?b=1*');
            expect(regex.test('https://example.com/a?b=1')).toBe(true);
            expect(regex.test('https://example.com/a?b=1&c=2')).toBe(true);
            // Dot and ? must be literal, not regex operators
            expect(regex.test('https://exampleXcom/a?b=1')).toBe(false);
            expect(regex.test('https://example.com/b=1')).toBe(false);
        });

        it('closes only matching tabs with closeTabsByUrlPattern', async () => {
            mock.tabs.push(
                { id: 1, url: 'https://example.com/path/page' },
                { id: 2, url: 'https://exampleXcom/path/page' },
                { id: 3, url: 'https://other.org' }
            );
            const { closeTabsByUrlPattern } = await import('../js/model/background/managertask.js');
            await closeTabsByUrlPattern('https://example.com/*');

            expect(mock.chromeMock.tabs.remove).toHaveBeenCalledTimes(1);
            expect(mock.chromeMock.tabs.remove).toHaveBeenCalledWith(1);
        });
    });

    describe('destroytask.js · reload before delete', () => {
        it('calls loadTasks() before deleteTask()', async () => {
            const callOrder = [];
            const fakeTaskManager = {
                loadTasks: vi.fn(async () => callOrder.push('loadTasks')),
                deleteTask: vi.fn(async () => callOrder.push('deleteTask')),
            };
            const fakeUserManager = {
                getCurrentUser: vi.fn(async () => ({
                    destroyTaskStats: vi.fn(),
                })),
            };

            vi.doMock('../js/model/init.js', () => ({
                default: fakeTaskManager,
                userManager: fakeUserManager,
            }));

            const { destroyTask } = await import('../js/model/background/destroytask.js');
            await destroyTask({ id: 'task-1' });

            expect(callOrder).toEqual(['loadTasks', 'deleteTask']);
            expect(fakeTaskManager.deleteTask).toHaveBeenCalledWith('task-1');
        });
    });

    describe('alarm.js · Pomodoro preservation, past dates, and null-user guard', () => {
        it('does not reset an active Pomodoro alarm when duration is unchanged, but resets when duration changes', async () => {
            vi.doMock('../js/model/init.js', () => ({
                default: { fetchTasks: vi.fn(async () => []) },
                userManager: { getCurrentUser: vi.fn(async () => null), loadUsers: vi.fn(async () => {}) },
            }));

            const { setAlarm } = await import('../js/model/background/alarm.js');
            const task = { id: 'pomo-1', title: 'Focus', timer: '25', pomodoro: true };

            const createdFirst = await setAlarm(task);
            expect(createdFirst).toBe(true);
            const firstScheduled = mock.alarmsStore.get('pomo-1').scheduledTime;

            // Saving again with same duration must NOT recreate the alarm
            const createdSecond = await setAlarm({ ...task, title: 'Focus edited' });
            expect(createdSecond).toBe(false);
            expect(mock.alarmsStore.get('pomo-1').scheduledTime).toBe(firstScheduled);
            expect(mock.chromeMock.alarms.create).toHaveBeenCalledTimes(1);

            // Changing duration from 25 to 15 MUST recreate the alarm
            const createdThird = await setAlarm({ ...task, timer: '15' });
            expect(createdThird).toBe(true);
            expect(mock.chromeMock.alarms.create).toHaveBeenCalledTimes(2);
        });

        it('does not schedule past single alarms and clears stale ones', async () => {
            vi.doMock('../js/model/init.js', () => ({
                default: { fetchTasks: vi.fn(async () => []) },
                userManager: { getCurrentUser: vi.fn(async () => null), loadUsers: vi.fn(async () => {}) },
            }));

            const { setAlarm } = await import('../js/model/background/alarm.js');
            const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString().slice(0, 16);
            mock.alarmsStore.set('old-1', { name: 'old-1', scheduledTime: Date.now() + 5000 });

            const created = await setAlarm({
                id: 'old-1',
                title: 'Past task',
                timer: pastIso,
                pomodoro: false,
            });

            expect(created).toBe(false);
            expect(mock.alarmsStore.has('old-1')).toBe(false);
            expect(mock.chromeMock.alarms.create).not.toHaveBeenCalled();
        });

        it('returns early in setupAlarms when there is no active user', async () => {
            const fetchTasks = vi.fn(async () => []);
            vi.doMock('../js/model/init.js', () => ({
                default: { fetchTasks },
                userManager: {
                    getCurrentUser: vi.fn(async () => null),
                    loadUsers: vi.fn(async () => {}),
                },
            }));

            const { setupAlarms } = await import('../js/model/background/alarm.js');
            await expect(setupAlarms()).resolves.toBeUndefined();
            expect(fetchTasks).not.toHaveBeenCalled();
        });

        it('clears alarms for archived, trashed, missing, or other-user tasks', async () => {
            mock.alarmsStore.set('keep', { name: 'keep', scheduledTime: Date.now() + 60000 });
            mock.alarmsStore.set('archived', { name: 'archived', scheduledTime: Date.now() + 60000 });
            mock.alarmsStore.set('other', { name: 'other', scheduledTime: Date.now() + 60000 });
            mock.alarmsStore.set('deleted', { name: 'deleted', scheduledTime: Date.now() + 60000 });

            const tasks = [
                { id: 'keep', iduser: 'u1', timer: '09:00', archived: false, trashed: false },
                { id: 'archived', iduser: 'u1', timer: '09:00', archived: true, trashed: false },
                { id: 'other', iduser: 'u2', timer: '09:00', archived: false, trashed: false },
            ];

            vi.doMock('../js/model/init.js', () => ({
                default: { fetchTasks: vi.fn(async () => tasks) },
                userManager: { getCurrentUser: vi.fn(async () => ({ id: 'u1' })) },
            }));

            const { removeOldAlarms } = await import('../js/model/background/alarm.js');
            await removeOldAlarms('u1', tasks);

            expect(mock.alarmsStore.has('keep')).toBe(true);
            expect(mock.alarmsStore.has('archived')).toBe(false);
            expect(mock.alarmsStore.has('other')).toBe(false);
            expect(mock.alarmsStore.has('deleted')).toBe(false);
        });
    });

    describe('background.js · userManager import and changes.users listener', () => {
        it('reloads users and updates alarms when changes.users fires', async () => {
            const loadUsers = vi.fn(async () => {});
            const getCurrentUser = vi.fn(async () => ({ id: 'u1' }));
            const removeOldAlarms = vi.fn(async () => {});
            const setupAlarms = vi.fn(async () => {});

            vi.doMock('../js/model/init.js', () => ({
                default: { fetchTasks: vi.fn(async () => []) },
                userManager: { loadUsers, getCurrentUser },
            }));
            vi.doMock('../js/model/background/alarm.js', () => ({
                setupAlarms,
                removeOldAlarms,
                handleAlarm: vi.fn(),
                handleNotificationButtonClick: vi.fn(),
            }));
            vi.doMock('../js/model/storage/encrypt/encrypt.js', () => ({
                isVaultUnlocked: () => true,
            }));

            await import('../js/model/background/background.js');
            expect(mock.storageListeners).toHaveLength(1);

            await mock.storageListeners[0]({ currentUser: { newValue: {} } }, 'local');
            expect(loadUsers).not.toHaveBeenCalled();

            await mock.storageListeners[0]({ users: { newValue: 'ENC:...' } }, 'local');
            expect(loadUsers).toHaveBeenCalledTimes(1);
            expect(getCurrentUser).toHaveBeenCalledTimes(1);
            expect(removeOldAlarms).toHaveBeenCalledWith('u1');
            expect(setupAlarms).toHaveBeenCalledTimes(1);
        });
    });
});
