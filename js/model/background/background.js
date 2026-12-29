// /model/background/background.js

import { checkIfExtensionOrWeb } from '../extension/extOrWeb.js';
import { userManager } from '../init.js';
import { setupAlarms, removeOldAlarms, handleAlarm } from './alarm.js';

const ext = typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
const { environment, browserName } = checkIfExtensionOrWeb();

console.log(`Background script is running in ${browserName} on ${environment}...`);

ext.runtime.onInstalled.addListener(async () => {
    await setupAlarms();
});

ext.runtime.onStartup.addListener(async () => {
    console.log('Alarms assigned');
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

ext.alarms.onAlarm.addListener(handleAlarm);