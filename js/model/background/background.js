// /model/background/background.js

import { checkIfExtensionOrWeb } from '../extension/extOrWeb.js';
import { userManager } from '../init.js';
import { setupAlarms, removeOldAlarms, handleAlarm, handleNotificationButtonClick } from './alarm.js';
import { isAutoLockAlarm, lockVault, clearAutoLockAlarm } from '../storage/encrypt/session.js';

const ext = typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
const { environment, browserName } = checkIfExtensionOrWeb();

console.log(`Background script is running in ${browserName} on ${environment}...`);

export const PRIVACY_POLICY_URL = 'https://yordisc.github.io/Todo-Recall/';

ext.runtime.onInstalled.addListener(async (details) => {
    if (details?.reason === 'install' && ext.tabs?.create) {
        try {
            await ext.tabs.create({ url: PRIVACY_POLICY_URL });
        } catch (error) {
            console.error('Error opening privacy policy page:', error);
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
    if (area === 'local') {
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
            console.log('Alarm change');
            await setupAlarms();
        }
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