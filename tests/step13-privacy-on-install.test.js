import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Open privacy policy on extension install', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    async function loadBackground({ tabsCreate = vi.fn(async () => {}), getURL = vi.fn((p) => `chrome-extension://abc/${p}`) } = {}) {
        let onInstalledHandler = null;
        const setupAlarms = vi.fn(async () => {});

        globalThis.chrome = {
            runtime: {
                getURL,
                onInstalled: {
                    addListener: vi.fn((fn) => {
                        onInstalledHandler = fn;
                    }),
                },
                onStartup: { addListener: vi.fn() },
            },
            storage: {
                onChanged: { addListener: vi.fn() },
                local: { set: vi.fn() },
            },
            alarms: { onAlarm: { addListener: vi.fn() } },
            notifications: { onButtonClicked: { addListener: vi.fn() } },
            commands: { onCommand: { addListener: vi.fn() } },
            tabs: { create: tabsCreate },
        };

        vi.doMock('../js/model/extension/extOrWeb.js', () => ({
            checkIfExtensionOrWeb: () => ({ environment: 'extension', browserName: 'Chrome' }),
        }));
        vi.doMock('../js/model/init.js', () => ({
            userManager: { loadUsers: vi.fn(), getCurrentUser: vi.fn() },
        }));
        vi.doMock('../js/model/background/alarm.js', () => ({
            setupAlarms,
            removeOldAlarms: vi.fn(),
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

        const mod = await import('../js/model/background/background.js');
        return { mod, onInstalledHandler, tabsCreate, setupAlarms, getURL };
    }

    it('opens the local donate.html page (QR + privacy link) on fresh install', async () => {
        const { mod, onInstalledHandler, tabsCreate, setupAlarms, getURL } = await loadBackground();

        expect(mod.DONATE_PAGE_PATH).toBe('donate.html');
        expect(mod.DONATE_PUBLIC_URL).toBe('https://yordisc.github.io/Todo-Recall/donate.html');
        expect(mod.PRIVACY_POLICY_URL).toBe('https://yordisc.github.io/Todo-Recall/privacy-policy.html');

        await onInstalledHandler({ reason: 'install' });

        expect(getURL).toHaveBeenCalledWith('donate.html');
        expect(tabsCreate).toHaveBeenCalledTimes(1);
        expect(tabsCreate).toHaveBeenCalledWith({ url: 'chrome-extension://abc/donate.html' });
        expect(setupAlarms).toHaveBeenCalledTimes(1);
    });

    it('does not reopen the welcome/donation tab on updates or reloads', async () => {
        const { onInstalledHandler, tabsCreate, setupAlarms } = await loadBackground();

        await onInstalledHandler({ reason: 'update' });
        await onInstalledHandler({ reason: 'chrome_update' });
        await onInstalledHandler();

        expect(tabsCreate).not.toHaveBeenCalled();
        expect(setupAlarms).toHaveBeenCalledTimes(3);
    });

    it('still sets up alarms if opening the tab fails', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const tabsCreate = vi.fn(async () => {
            throw new Error('tab error');
        });
        const { onInstalledHandler, setupAlarms } = await loadBackground({ tabsCreate });

        await onInstalledHandler({ reason: 'install' });

        expect(setupAlarms).toHaveBeenCalledTimes(1);
        errorSpy.mockRestore();
    });
});
