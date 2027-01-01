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