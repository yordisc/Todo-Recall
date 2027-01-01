// controller/display.js
import taskManager from '../model/init.js';
import { resetFormTask } from './crud/crudtask.js';
import { resetFormUser } from './crud/cruduser.js';
import { getTranslation } from './lang.js';

const SAFE_TASK_COLORS = new Set(['yellow', 'blue', 'red', 'green', 'purple', 'orange', 'white', 'black', 'default']);

export function createTaskItem(task, actions = []) {
    const taskItem = document.createElement('li');
    const colorKey = SAFE_TASK_COLORS.has(task.color) ? task.color : 'default';
    taskItem.classList.add(`task-color-${colorKey}`);

    const titleSpan = document.createElement('span');
    titleSpan.tabIndex = 0;
    titleSpan.className = 'task-title';
    titleSpan.textContent = typeof task.title === 'string' ? task.title : String(task.title ?? '');
    titleSpan.addEventListener('click', () => viewTask(task.id));
    taskItem.appendChild(titleSpan);

    actions.forEach(({ label, action }) => {
        const button = document.createElement('button');
        button.tabIndex = 0;
        button.className = 'task-action-btn';
        button.dataset.action = label;
        button.textContent = getTranslation(label);
        const helpKey = `help${label.charAt(0).toUpperCase()}${label.slice(1)}`;
        const helpText = getTranslation(helpKey);
        if (helpText && helpText !== helpKey && typeof button.setAttribute === 'function') {
            button.setAttribute('title', helpText);
            button.setAttribute('aria-label', helpText);
            button.setAttribute('translate-title', helpKey);
        }
        button.addEventListener('click', action);
        taskItem.appendChild(button);
    });

    return taskItem;
}

// Display tasks in the corresponding view
export async function displayTasks(searchTerm = '') {
    const taskList = document.getElementById('taskList');
    const archivedTasksList = document.getElementById('archivedTasks');
    const trashTasksList = document.getElementById('trashTasks');

    const { tasks, archivedTasks, trashTasks } = await taskManager.getAllTasks();

    // Clear current tasks displayed
    taskList.replaceChildren();
    archivedTasksList.replaceChildren();
    trashTasksList.replaceChildren();

    // Filter tasks by search term
    const normalizedSearch = searchTerm.toLowerCase();
    const filteredTasks = tasks.filter(task => {
        if (typeof task.title !== 'string') {
            return false; // Filter invalid tasks.
        }
        const description = typeof task.description === 'string' ? task.description : '';
        return task.title.toLowerCase().includes(normalizedSearch) ||
               description.toLowerCase().includes(normalizedSearch);
    });

    // Display filtered tasks
    filteredTasks.forEach(task => {
        taskList.appendChild(createTaskItem(task, [
            { label: 'editBtn', action: () => editTask(task.id) },
            { label: 'archiveBtn', action: () => archiveTask(task.id) },
            { label: 'trashBtn', action: () => trashTask(task.id) }
        ]));
    });

    // Display archived tasks
    archivedTasks.forEach(task => {
        archivedTasksList.appendChild(createTaskItem(task, [
            { label: 'restoreBtn', action: () => restoreTask(task.id) }
        ]));
    });

    // Display trash tasks
    trashTasks.forEach(task => {
        trashTasksList.appendChild(createTaskItem(task, [
            { label: 'restoreBtn', action: () => restoreTask(task.id) },
            { label: 'deleteBtn', action: () => deleteTask(task.id) }
        ]));
    });
    resetFormUser();
    resetFormTask();
}