// model/background/managertask.js

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

export async function reschedulePomodoroTask(task) {
    let minutes = parseInt(task.timer, 10);
    if (isNaN(minutes) || minutes <= 0) {
        return console.error(`Invalid timer for Pomodoro task: ${task.title}`);
    }

    let nextAlarmTime = Date.now() + minutes * 60 * 1000;
    console.log(`Rescheduling Pomodoro task: ${task.title} for ${minutes} minutes later at ${new Date(nextAlarmTime).toISOString()}`);
    await getBrowser().alarms.create(task.id, { when: nextAlarmTime });
}

export async function rescheduleTask(task) {
    let [hours, minutes] = task.timer.split(':').map(Number);
    let now = new Date();
    let nextAlarmTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hours, minutes, 0, 0).getTime();

    console.log(`Rescheduling task: ${task.title} for the next day at ${new Date(nextAlarmTime).toISOString()}`);
    await getBrowser().alarms.create(task.id, { when: nextAlarmTime });
}

export async function executeTaskAction(task) {
    console.log(`Executing action: ${task.action} for task: ${task.title}`);
    const ext = getBrowser();

    switch (task.action) {
        case 'none':
            console.log(`No action taken for task: ${task.title} as the action is 'none'.`);
            break;
        case 'openLink':
            await ext.tabs.create({ url: task.url || 'about:blank', active: false });
            break;
        case 'closeTab':
            task.url ? await closeTabsByUrlPattern(task.url) : await closeCurrentTab();
            break;
        default:
            console.error(`Unknown action type: ${task.action}`);
    }
}

async function closeCurrentTab() {
    const ext = getBrowser();
    let tabs = await ext.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0) {
        await ext.tabs.remove(tabs[0].id);
    }
}

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildUrlPatternRegex(pattern) {
    const regexBody = pattern.split('*').map(escapeRegExp).join('.*');
    return new RegExp('^' + regexBody, 'i');
}

export async function closeTabsByUrlPattern(pattern) {
    const ext = getBrowser();
    const regexPattern = buildUrlPatternRegex(pattern);
    let tabs = await ext.tabs.query({});
    for (let tab of tabs) {
        if (tab.url && regexPattern.test(tab.url)) {
            await ext.tabs.remove(tab.id);
            console.log(`Closed tab with URL: ${tab.url}`);
        }
    }
}