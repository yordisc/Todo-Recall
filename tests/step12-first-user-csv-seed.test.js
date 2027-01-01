import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Papa from 'papaparse';

const root = resolve(import.meta.dirname, '..');
const sampleCsv = readFileSync(resolve(root, 'Import me.csv'), 'utf8');

describe('First-user automatic CSV task seeding', () => {
    beforeEach(() => {
        vi.resetModules();
        globalThis.window = {};
        vi.doMock('../js/model/extension/reload.js', () => ({
            reload: vi.fn(),
            reloadDOM: vi.fn(),
        }));
        vi.doMock('../js/controller/password.js', () => ({
            passwordExport: vi.fn(),
        }));
    });

    it('seeds all tasks from Import me.csv for the first user and marks defaultCsvSeeded', async () => {
        const addedTasks = [];
        const store = new Map();

        vi.doMock('../js/model/init.js', () => ({
            default: {
                getAllTasks: vi.fn(async () => ({ tasks: [], archivedTasks: [], trashTasks: [] })),
                addTask: vi.fn(async (task) => {
                    addedTasks.push(task);
                    return `task-${addedTasks.length}`;
                }),
            },
            currentUser: null,
            userManager: {
                getCurrentUser: vi.fn(async () => ({ id: 'user-first-1', username: 'alice' })),
            },
            storageTodoRecall: {
                getItem: vi.fn(async (key) => store.get(key) ?? null),
                setItem: vi.fn(async (key, value) => {
                    store.set(key, value);
                }),
            },
        }));

        const { seedDefaultTasksFromCsv, DEFAULT_CSV_SEEDED_KEY } = await import('../js/controller/csv.js');
        const fetchFn = vi.fn(async () => ({
            ok: true,
            text: async () => sampleCsv,
        }));

        const count = await seedDefaultTasksFromCsv({ fetchFn, parser: Papa });

        expect(count).toBe(4);
        expect(fetchFn).toHaveBeenCalledWith('./Import%20me.csv');
        expect(addedTasks).toHaveLength(4);
        expect(addedTasks[0].title).toBe('Welcome');
        expect(addedTasks[3].title).toBe('Concentrate !!');
        expect(addedTasks[3].pomodoro).toBe(true);
        expect(addedTasks.every((t) => t.iduser === 'user-first-1')).toBe(true);
        expect(store.get(DEFAULT_CSV_SEEDED_KEY)).toBe(true);

        // Second call must be a no-op
        const secondCount = await seedDefaultTasksFromCsv({ fetchFn, parser: Papa });
        expect(secondCount).toBe(0);
        expect(fetchFn).toHaveBeenCalledTimes(1);
        expect(addedTasks).toHaveLength(4);
    });

    it('wires first-user seeding in cruduser.js and bundles Import me.csv in build-zip.mjs', () => {
        const cruduserSrc = readFileSync(resolve(root, 'js/controller/crud/cruduser.js'), 'utf8');
        const buildZipSrc = readFileSync(resolve(root, 'scripts/build-zip.mjs'), 'utf8');

        expect(cruduserSrc).toContain('const isFirstUser = userManager.users.length === 0;');
        expect(cruduserSrc).toContain('if (isFirstUser)');
        expect(cruduserSrc).toContain("await import('../csv.js')");
        expect(cruduserSrc).toContain('await seedDefaultTasksFromCsv();');
        expect(buildZipSrc).toContain("'Import me.csv'");
    });
});
