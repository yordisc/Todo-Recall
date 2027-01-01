// controller/csv.js
import TaskData from '../model/data/taskdata.js';
import taskManager, { currentUser, storageTodoRecall, userManager } from '../model/init.js';
import { generateTaskId } from '../model/extension/idgen.js';
import { passwordExport } from './password.js';
import { reloadDOM } from '../model/extension/reload.js';

export const MAX_CSV_SIZE_BYTES = 1024 * 1024; // 1 MB
export const MAX_CSV_ROWS = 5000;
export const REQUIRED_HEADERS = ['title', 'description', 'url', 'action', 'timer', 'pomodoro', 'color', 'destroy'];
export const ALLOWED_HEADERS = new Set([...REQUIRED_HEADERS, 'id']);
export const ALLOWED_ACTIONS = new Set(['none', 'openLink', 'closeTab']);
const SAFE_COLOR_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

function getPapa(parser) {
    const papa = parser || globalThis.Papa;
    if (!papa || typeof papa.parse !== 'function' || typeof papa.unparse !== 'function') {
        throw new Error('Papa Parse is not available.');
    }
    return papa;
}

export function neutralizeCsvFormula(value) {
    if (value === null || value === undefined) {
        return '';
    }
    const str = String(value);
    return FORMULA_PREFIX_PATTERN.test(str) ? `'${str}` : str;
}

export function validateCsvUrl(rawUrl) {
    const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    if (!url) {
        return '';
    }
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
        }
        return url;
    } catch {
        throw new Error('CSV contains an invalid URL. Only http:// and https:// URLs are allowed.');
    }
}

function parseCsvBoolean(value) {
    if (typeof value === 'boolean') return value;
    const normalized = String(value ?? '').trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false' || normalized === '') return false;
    throw new Error(`Invalid boolean value in CSV: "${normalized}"`);
}

export function convertTasksToCsv(tasks, parser = globalThis.Papa) {
    if (!Array.isArray(tasks) || tasks.length === 0) {
        return null;
    }
    const papa = getPapa(parser);
    const sanitizedRows = tasks.map((task) => {
        const row = {};
        for (const header of REQUIRED_HEADERS) {
            row[header] = neutralizeCsvFormula(task[header]);
        }
        return row;
    });
    return papa.unparse(sanitizedRows, { columns: REQUIRED_HEADERS });
}

export function parseTasksCsv(
    text,
    {
        existingIds = new Set(),
        userId = '',
        parser = globalThis.Papa,
        createId = generateTaskId,
    } = {}
) {
    if (typeof text !== 'string' || text.trim() === '') {
        throw new Error('The CSV file is empty.');
    }

    const byteSize = new TextEncoder().encode(text).length;
    if (byteSize > MAX_CSV_SIZE_BYTES) {
        throw new Error(`The CSV file exceeds the maximum allowed size of ${MAX_CSV_SIZE_BYTES} bytes.`);
    }

    const papa = getPapa(parser);
    const result = papa.parse(text, {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: (header) => header.trim(),
    });

    if (Array.isArray(result.errors) && result.errors.length > 0) {
        throw new Error(`Malformed CSV: ${result.errors[0].message}`);
    }

    const fields = result.meta?.fields || [];
    if (!REQUIRED_HEADERS.every((header) => fields.includes(header))) {
        throw new Error('Required columns are missing from the CSV file.');
    }

    const rows = result.data || [];
    if (rows.length === 0) {
        throw new Error('There is no data in the CSV file.');
    }
    if (rows.length > MAX_CSV_ROWS) {
        throw new Error(`The CSV file exceeds the maximum allowed row count of ${MAX_CSV_ROWS}.`);
    }

    const usedIds = new Set(existingIds);
    const tasks = [];

    for (let i = 0; i < rows.length; i++) {
        const rawRow = rows[i];
        const rowNumber = i + 2; // Account for header line
        const sanitized = {};

        for (const header of ALLOWED_HEADERS) {
            if (Object.prototype.hasOwnProperty.call(rawRow, header)) {
                sanitized[header] = rawRow[header];
            }
        }

        const title = String(sanitized.title ?? '').trim();
        const description = String(sanitized.description ?? '').trim();
        if (!title || !description) {
            throw new Error(`Row ${rowNumber}: title and description are required.`);
        }

        const url = validateCsvUrl(sanitized.url);

        const rawAction = String(sanitized.action ?? '').trim() || 'none';
        if (!ALLOWED_ACTIONS.has(rawAction)) {
            throw new Error(`Row ${rowNumber}: invalid action "${rawAction}".`);
        }

        const timer = String(sanitized.timer ?? '').trim();
        const pomodoro = parseCsvBoolean(sanitized.pomodoro);
        const destroy = parseCsvBoolean(sanitized.destroy);

        const rawColor = String(sanitized.color ?? '').trim();
        const color = SAFE_COLOR_PATTERN.test(rawColor) ? rawColor : 'default';

        let taskId = typeof sanitized.id === 'string' && sanitized.id.trim()
            ? sanitized.id.trim()
            : createId();
        while (usedIds.has(taskId)) {
            taskId = createId();
        }
        usedIds.add(taskId);

        tasks.push({
            id: taskId,
            iduser: userId,
            title,
            description,
            url,
            action: rawAction,
            timer,
            pomodoro,
            color,
            destroy,
            passwordHash: null,
            archived: false,
            trashed: false,
        });
    }

    return tasks;
}

function downloadCsv(csvString, filename) {
    if (!csvString) return;

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert('Export completed successfully.');
}

function exportCsv() {
    if (!currentUser) {
        alert('No user is currently logged in.');
        return;
    }

    function proceedWithExport() {
        const tasksToExport = taskManager.getTasks()
            .filter((task) => task.iduser === currentUser.id)
            .map((task) => ({
                title: task.title,
                description: task.description,
                url: task.url,
                action: task.action,
                timer: task.timer,
                pomodoro: task.pomodoro,
                color: task.color,
                destroy: task.destroy,
            }));

        const csvString = convertTasksToCsv(tasksToExport);
        if (!csvString) {
            alert('There are no tasks to export.');
            return;
        }

        const confirmed = confirm(
            'Warning: exported CSV files are NOT encrypted and contain your task data in plain text. Do you want to continue?'
        );
        if (!confirmed) {
            return;
        }

        downloadCsv(csvString, 'tasks.csv');
    }

    if (currentUser.passwordHash) {
        passwordExport(proceedWithExport);
    } else {
        proceedWithExport();
    }
}

function importCsv() {
    if (!currentUser) {
        alert('No user is currently logged in.');
        return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';

    input.addEventListener('change', async (event) => {
        const file = event.target.files?.[0];
        if (!file) {
            console.error('No file selected');
            return;
        }

        if (file.size > MAX_CSV_SIZE_BYTES) {
            alert(`The CSV file exceeds the maximum allowed size of ${MAX_CSV_SIZE_BYTES} bytes.`);
            return;
        }

        const reader = new FileReader();

        reader.onload = async (e) => {
            try {
                const text = e.target.result;
                const { tasks = [], archivedTasks = [], trashTasks = [] } = await taskManager.getAllTasks();
                const existingIds = new Set(
                    [...tasks, ...archivedTasks, ...trashTasks].map((task) => task.id)
                );

                const tasksFromCsv = parseTasksCsv(text, {
                    existingIds,
                    userId: currentUser.id,
                });

                for (const taskData of tasksFromCsv) {
                    const newTask = new TaskData(taskData);
                    await taskManager.addTask(newTask);
                }

                alert('Import completed successfully.');
                reloadDOM();
            } catch (error) {
                console.error('Error importing CSV:', error.message);
                alert(`There was an error importing the CSV file: ${error.message}`);
            }
        };

        reader.readAsText(file);
    });

    input.click();
}

export const DEFAULT_CSV_PATH = './Import%20me.csv';
export const DEFAULT_CSV_SEEDED_KEY = 'defaultCsvSeeded';

export async function seedDefaultTasksFromCsv({
    csvUrl = DEFAULT_CSV_PATH,
    fetchFn = globalThis.fetch,
    parser = globalThis.Papa,
} = {}) {
    const alreadySeeded = await storageTodoRecall.getItem(DEFAULT_CSV_SEEDED_KEY);
    if (alreadySeeded) {
        return 0;
    }

    const activeUser = await userManager.getCurrentUser();
    if (!activeUser) {
        return 0;
    }

    if (typeof fetchFn !== 'function') {
        throw new Error('Fetch API is not available to load default CSV tasks.');
    }

    const response = await fetchFn(csvUrl);
    if (!response || !response.ok) {
        throw new Error(`Failed to load default CSV (${response?.status ?? 'unknown'}).`);
    }

    const text = await response.text();
    const { tasks = [], archivedTasks = [], trashTasks = [] } = await taskManager.getAllTasks();
    const existingIds = new Set(
        [...tasks, ...archivedTasks, ...trashTasks].map((task) => task.id)
    );

    const tasksFromCsv = parseTasksCsv(text, {
        existingIds,
        userId: activeUser.id,
        parser,
    });

    for (const taskData of tasksFromCsv) {
        const newTask = new TaskData(taskData);
        await taskManager.addTask(newTask);
    }

    await storageTodoRecall.setItem(DEFAULT_CSV_SEEDED_KEY, true);
    return tasksFromCsv.length;
}

function importExportListener() {
    document.getElementById('importCsvBtn').addEventListener('click', importCsv);
    document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);
}

export { importExportListener };