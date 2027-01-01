import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

describe('Step 8 · Product UX improvements (360px popup, dark mode, quick tab task, snooze)', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    it('widens popup to 360px and defines dark mode CSS variables and toggle', () => {
        const extSrc = readFileSync(resolve(root, 'js/model/extension/extOrWeb.js'), 'utf8');
        const colorCss = readFileSync(resolve(root, 'css/styles/color.css'), 'utf8');
        const taskmenuSrc = readFileSync(resolve(root, 'js/view/taskmenu.js'), 'utf8');

        expect(extSrc).toContain("width: '360px'");
        expect(extSrc).toContain("maxWidth: '360px'");
        expect(colorCss).toContain(':root[data-theme="dark"]');
        expect(colorCss).toContain('@media (prefers-color-scheme: dark)');
        expect(taskmenuSrc).toContain('id="darkModeToggle"');
        expect(taskmenuSrc).toContain('id="quickTabTaskBtn"');
    });

    it('applies light, dark, and system themes cleanly via applyTheme', async () => {
        vi.doMock('../js/model/init.js', () => ({
            storageTodoRecall: { getItem: vi.fn(), setItem: vi.fn() },
        }));
        const { applyTheme } = await import('../js/controller/theme.js');

        const attrs = new Map();
        const fakeDoc = {
            documentElement: {
                setAttribute: (k, v) => attrs.set(k, v),
                removeAttribute: (k) => attrs.delete(k),
            },
        };

        applyTheme('dark', fakeDoc);
        expect(attrs.get('data-theme')).toBe('dark');

        applyTheme('light', fakeDoc);
        expect(attrs.get('data-theme')).toBe('light');

        applyTheme('system', fakeDoc);
        expect(attrs.has('data-theme')).toBe(false);
    });

    it('extracts active tab title and safe http/https URL while stripping unsafe schemes', async () => {
        globalThis.chrome = {
            tabs: {
                query: vi.fn(async () => [{ title: 'Docs Page', url: 'https://example.com/docs' }]),
            },
        };
        vi.doMock('../js/controller/crud/crudtask.js', () => ({
            getSafeHttpUrl: (u) => {
                try {
                    const p = new URL(u);
                    return p.protocol === 'http:' || p.protocol === 'https:' ? p.href : null;
                } catch {
                    return null;
                }
            },
            resetFormTask: vi.fn(),
        }));
        vi.doMock('../js/controller/lang.js', () => ({ getTranslation: (k) => k }));
        vi.doMock('../js/controller/color.js', () => ({ updateMenuColor: vi.fn() }));
        vi.doMock('../js/view/showmenu.js', () => ({ showMenu: vi.fn() }));

        const { getActiveTabInfo } = await import('../js/controller/quicktask.js');
        expect(await getActiveTabInfo()).toEqual({
            title: 'Docs Page',
            url: 'https://example.com/docs',
        });

        globalThis.chrome.tabs.query.mockResolvedValueOnce([{ title: 'New Tab', url: 'chrome://newtab/' }]);
        expect(await getActiveTabInfo()).toEqual({
            title: 'New Tab',
            url: '',
        });

        const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
        expect(manifest.commands['quick-task-from-tab'].suggested_key.default).toBe('Ctrl+Shift+Y');
    });

    it('creates notifications with Snooze 10 min button and snoozes alarm on button click', async () => {
        const alarmsStore = new Map();
        const localStore = {};
        globalThis.chrome = {
            runtime: { id: 'test-ext', getURL: (p) => `chrome-extension://test-ext/${p}` },
            storage: {
                local: {
                    get: vi.fn((keys, cb) => {
                        const out = {};
                        for (const k of Array.isArray(keys) ? keys : [keys]) {
                            if (k in localStore) out[k] = localStore[k];
                        }
                        cb(out);
                    }),
                    set: vi.fn((items, cb) => {
                        Object.assign(localStore, items);
                        if (cb) cb();
                    }),
                },
            },
            alarms: {
                create: vi.fn(async (name, info) => alarmsStore.set(name, { name, scheduledTime: info.when })),
                get: vi.fn(async (name) => alarmsStore.get(name)),
                getAll: vi.fn(async () => Array.from(alarmsStore.values())),
                clear: vi.fn(async (name) => alarmsStore.delete(name)),
            },
            notifications: {
                create: vi.fn(async () => 'todo-recall:t-99'),
                clear: vi.fn(async () => true),
            },
            permissions: {
                contains: vi.fn(async () => true),
            },
        };

        vi.doMock('../js/model/init.js', () => ({
            default: { fetchTasks: vi.fn(async () => []) },
            userManager: { getCurrentUser: vi.fn(async () => null), loadUsers: vi.fn(async () => {}) },
        }));

        const {
            buildNotificationId,
            parseTaskIdFromNotificationId,
            createNotification,
            SNOOZE_BUTTON_TITLE,
            SNOOZE_MINUTES,
        } = await import('../js/model/background/notification.js');
        const { handleNotificationButtonClick, ALARM_SCHEDULE_KEY } =
            await import('../js/model/background/alarm.js');

        const notifId = buildNotificationId('t-99');
        expect(parseTaskIdFromNotificationId(notifId)).toBe('t-99');
        expect(parseTaskIdFromNotificationId('other:t-99')).toBeNull();

        await createNotification({ id: 't-99', title: 'Stand up', description: 'Stretch' });
        expect(globalThis.chrome.notifications.create).toHaveBeenCalledWith(
            notifId,
            expect.objectContaining({
                buttons: [{ title: SNOOZE_BUTTON_TITLE }],
            })
        );

        const handled = await handleNotificationButtonClick(notifId, 0);
        expect(handled).toBe(true);
        expect(alarmsStore.has('t-99')).toBe(true);

        const deltaMinutes = (alarmsStore.get('t-99').scheduledTime - Date.now()) / 60000;
        expect(deltaMinutes).toBeGreaterThan(SNOOZE_MINUTES - 0.5);
        expect(deltaMinutes).toBeLessThanOrEqual(SNOOZE_MINUTES + 0.1);
        expect(localStore[ALARM_SCHEDULE_KEY]).toHaveLength(1);
        expect(globalThis.chrome.notifications.clear).toHaveBeenCalledWith(notifId);
    });
});
