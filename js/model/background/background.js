// /model/background/background.js

import { checkIfExtensionOrWeb } from '../extension/extOrWeb.js';
import { userManager } from '../init.js';
import { setupAlarms, removeOldAlarms, handleAlarm, handleNotificationButtonClick } from './alarm.js';
import { isAutoLockAlarm, lockVault, clearAutoLockAlarm, restoreSessionKey } from '../storage/encrypt/session.js';
import { isVaultUnlocked } from '../storage/encrypt/encrypt.js';

const ext = typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
const { environment, browserName } = checkIfExtensionOrWeb();

console.log(`Background script is running in ${browserName} on ${environment}...`);

export const PRIVACY_POLICY_URL = 'https://yordisc.github.io/Todo-Recall/privacy-policy.html';
export const DONATE_PUBLIC_URL = 'https://yordisc.github.io/Todo-Recall/donate.html';
export const DONATE_PAGE_PATH = 'donate.html';

function isVaultLockedError(error) {
    return Boolean(error?.message && error.message.includes('Vault is locked'));
}

ext.runtime.onInstalled.addListener(async (details) => {
    if (details?.reason === 'install' && ext.tabs?.create) {
        try {
            const installUrl = typeof ext.runtime?.getURL === 'function'
                ? ext.runtime.getURL(DONATE_PAGE_PATH)
                : DONATE_PUBLIC_URL;
            await ext.tabs.create({ url: installUrl });
        } catch (error) {
            console.error('Error opening welcome/donation page:', error);
        }
    }
    await setupAlarms();
});

ext.runtime.onStartup.addListener(async () => {
    console.log('Alarms assigned');
    await clearAutoLockAlarm();
    await setupAlarms();
});

ext.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local') {
        return;
    }

    if (!changes.users && !changes.tasks) {
        return;
    }

    try {
        if (!isVaultUnlocked() && !(await restoreSessionKey())) {
            return;
        }

        if (changes.users) {
            console.log('User change detected, reloading alarms...');
            await userManager.loadUsers();
            const newUser = await userManager.getCurrentUser();
            if (newUser) {
                await removeOldAlarms(newUser.id);
                await setupAlarms();
            }
        }

        if (changes.tasks) {
            if (!isVaultUnlocked() && !(await restoreSessionKey())) {
                return;
            }
            console.log('Alarm change');
            await setupAlarms();
        }
    } catch (error) {
        if (isVaultLockedError(error)) {
            return;
        }
        console.error('Error handling storage change:', error);
    }
});

ext.alarms.onAlarm.addListener(async (alarm) => {
    if (isAutoLockAlarm(alarm)) {
        await lockVault();
        return;
    }
    await handleAlarm(alarm);
});

if (ext.notifications?.onButtonClicked?.addListener) {
    ext.notifications.onButtonClicked.addListener(handleNotificationButtonClick);
}

if (ext.commands?.onCommand?.addListener) {
    ext.commands.onCommand.addListener(async (command) => {
        if (command === 'quick-task-from-tab') {
            ext.storage?.local?.set?.({ quickTaskPending: true }, () => {
                if (ext.action?.openPopup) {
                    Promise.resolve(ext.action.openPopup()).catch(() => {});
                }
            });
        }
    });
}