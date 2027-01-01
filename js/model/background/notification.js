// model/background/notification.js

export const LOCKED_REMINDER_MESSAGE = 'Tienes un recordatorio';
export const NOTIFICATION_PREFIX = 'todo-recall:';
export const SNOOZE_MINUTES = 10;
export const SNOOZE_BUTTON_TITLE = `Posponer ${SNOOZE_MINUTES} min`;

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

export function buildNotificationId(taskId) {
    return `${NOTIFICATION_PREFIX}${taskId}`;
}

export function parseTaskIdFromNotificationId(notificationId) {
    if (typeof notificationId !== 'string' || !notificationId.startsWith(NOTIFICATION_PREFIX)) {
        return null;
    }
    const taskId = notificationId.slice(NOTIFICATION_PREFIX.length);
    return taskId || null;
}

async function sendNotification(ext, notificationId, options) {
    try {
        await ext.notifications.create(notificationId, options);
    } catch (error) {
        if ('buttons' in options) {
            const { buttons: _ignored, ...fallbackOptions } = options;
            await ext.notifications.create(notificationId, fallbackOptions);
            return;
        }
        throw error;
    }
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
        await sendNotification(ext, buildNotificationId(task.id), {
            type: 'basic',
            iconUrl: ext.runtime.getURL('src/icon48.png'),
            title: task.title,
            message: task.description,
            buttons: [{ title: SNOOZE_BUTTON_TITLE }],
        });
    } catch (error) {
        console.error(`Error creating notification: ${error.message}`);
    }
}

export async function createLockedNotification(taskId = 'locked') {
    if (!(await checkNotificationPermission())) {
        return;
    }

    const ext = getBrowser();
    try {
        await sendNotification(ext, buildNotificationId(taskId), {
            type: 'basic',
            iconUrl: ext.runtime.getURL('src/icon48.png'),
            title: 'ToDo Recall',
            message: LOCKED_REMINDER_MESSAGE,
            buttons: [{ title: SNOOZE_BUTTON_TITLE }],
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