// model/background/notification.js

export const LOCKED_REMINDER_MESSAGE = 'Tienes un recordatorio';

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

export async function createNotification(task) {
    if (!task.id || !task.title || !task.description) {
        return console.error(`Missing required properties for notification: ${task?.id || 'unknown'}`);
    }

    if (!(await checkNotificationPermission())) {
        return console.log('Notification permission not available.');
    }

    const ext = getBrowser();
    try {
        await ext.notifications.create({
            type: 'basic',
            iconUrl: ext.runtime.getURL('src/icon48.png'),
            title: task.title,
            message: task.description
        });
    } catch (error) {
        console.error(`Error creating notification: ${error.message}`);
    }
}

export async function createLockedNotification() {
    if (!(await checkNotificationPermission())) {
        return;
    }

    const ext = getBrowser();
    try {
        await ext.notifications.create({
            type: 'basic',
            iconUrl: ext.runtime.getURL('src/icon48.png'),
            title: 'ToDo Recall',
            message: LOCKED_REMINDER_MESSAGE,
        });
    } catch (error) {
        console.error(`Error creating locked notification: ${error.message}`);
    }
}

function checkNotificationPermission() {
    const ext = getBrowser();
    return new Promise(resolve => {
        if (!ext?.permissions?.contains) {
            resolve(true);
            return;
        }
        Promise.resolve(ext.permissions.contains({ permissions: ['notifications'] }))
            .then(result => resolve(Boolean(result)))
            .catch(() => resolve(false));
    });
}

export async function changeTabColorBeforeNotification(task) {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) {
        return console.log('No active tab found');
    }

    let tabId = tabs[0].id;
    const color = task.color || 'default';

    try {
        let { bgColor, textColor } = await getColorsFromCSS(color, tabId);
        await browser.scripting.executeScript({
            target: { tabId },
            func: (bgColor, textColor) => {
                let style = document.createElement('style');
                style.textContent = `
                    body {
                        background-color: ${bgColor} !important;
                        color: ${textColor} !important;
                        transition: background-color 0.5s, color 0.5s;
                    }
                `;
                document.head.appendChild(style);
                setTimeout(() => document.head.removeChild(style), 3000);
            },
            args: [bgColor, textColor]
        });
    } catch (error) {
        console.log('Error changing tab color:', error.message);
    }
}

async function getColorsFromCSS(color, tabId) {
    if (typeof tabId !== 'number') {
        throw new Error('Invalid tabId');
    }

    return new Promise((resolve, reject) => {
        browser.scripting.executeScript({
            target: { tabId },
            func: (color) => {
                let rootStyles = getComputedStyle(document.documentElement);
                return {
                    bgColor: rootStyles.getPropertyValue(`--${color}-bg-color`).trim(),
                    textColor: rootStyles.getPropertyValue(`--${color}-text-color`).trim()
                };
            },
            args: [color]
        }).then(results => {
            resolve(results[0]?.result);
        }).catch(error => {
            reject(new Error(error.message));
        });
    });
}