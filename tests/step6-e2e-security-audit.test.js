import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Papa from 'papaparse';
import {
    clearActiveDataKey,
    createVaultKeyBundle,
    hashPassword,
} from '../js/model/storage/encrypt/encrypt.js';
import {
    SESSION_KEY_NAME,
    lockVault,
    saveSessionKey,
} from '../js/model/storage/encrypt/session.js';

const root = resolve(import.meta.dirname, '..');

function collectJsFiles(dir) {
    const files = [];
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (entry === 'vendor') continue;
        if (statSync(full).isDirectory()) {
            files.push(...collectJsFiles(full));
        } else if (entry.endsWith('.js')) {
            files.push(full);
        }
    }
    return files;
}

function createChromeEnvMock() {
    const localStore = {};
    const sessionStore = {};
    const alarmsStore = new Map();

    const makeArea = (store) => ({
        get: vi.fn((keys, cb) => {
            const list = Array.isArray(keys) ? keys : [keys];
            const out = {};
            for (const k of list) {
                if (k in store) out[k] = store[k];
            }
            cb(out);
        }),
        set: vi.fn((items, cb) => {
            Object.assign(store, items);
            if (cb) cb();
        }),
        remove: vi.fn((keys, cb) => {
            const list = Array.isArray(keys) ? keys : [keys];
            for (const k of list) delete store[k];
            if (cb) cb();
        }),
        clear: vi.fn((cb) => {
            for (const k of Object.keys(store)) delete store[k];
            if (cb) cb();
        }),
    });

    const chromeMock = {
        runtime: {
            id: 'todo-recall-e2e',
            getURL: (p) => `chrome-extension://todo-recall-e2e/${p}`,
        },
        storage: {
            local: makeArea(localStore),
            session: makeArea(sessionStore),
        },
        alarms: {
            create: vi.fn(async (name, info) => {
                alarmsStore.set(name, { name, scheduledTime: info.when });
            }),
            get: vi.fn(async (name) => alarmsStore.get(name)),
            getAll: vi.fn(async () => Array.from(alarmsStore.values())),
            clear: vi.fn(async (name) => alarmsStore.delete(name)),
        },
        notifications: { create: vi.fn(async () => 'n1') },
        permissions: { contains: vi.fn(async () => true) },
        tabs: {
            create: vi.fn(async () => ({ id: 10 })),
            query: vi.fn(async () => []),
            remove: vi.fn(async () => {}),
        },
    };

    const webLocalStorage = new Map();
    const localStorageMock = {
        getItem: (k) => (webLocalStorage.has(k) ? webLocalStorage.get(k) : null),
        setItem: (k, v) => webLocalStorage.set(k, String(v)),
        removeItem: (k) => webLocalStorage.delete(k),
        clear: () => webLocalStorage.clear(),
    };

    return { chromeMock, localStore, sessionStore, alarmsStore, webLocalStorage, localStorageMock };
}

describe('Step 6 · End-to-end security and regression audit', () => {
    let env;

    beforeEach(async () => {
        vi.resetModules();
        clearActiveDataKey();
        env = createChromeEnvMock();
        globalThis.chrome = env.chromeMock;
        globalThis.localStorage = env.localStorageMock;
        globalThis.Papa = Papa;
        await lockVault();
    });

    it('keeps zero titles, descriptions, URLs, usernames, or passwords readable in storage.local or localStorage', async () => {
        const { default: StorageWrapper } = await import('../js/model/storage/storagewrapper.js');
        const { default: StorageUser } = await import('../js/model/storage/storageuser.js');
        const { default: StorageTask } = await import('../js/model/storage/storagetask.js');

        const { dataKey, envelope } = await createVaultKeyBundle('AuditMasterPass#1');
        const wrapper = new StorageWrapper();
        await wrapper.setItem('vaultKeyEnvelope', envelope);
        await saveSessionKey(dataKey);

        const userManager = new StorageUser(wrapper);
        const taskManager = new StorageTask(userManager, wrapper);

        await userManager.createUser('secret_alice', 'AliceUserPass#1');
        const taskPassHash = await hashPassword('TaskSecret#99');

        const activeId = await taskManager.addTask({
            title: 'SECRET_ACTIVE_TITLE',
            description: 'SECRET_ACTIVE_DESC',
            url: 'https://confidential.example/bank',
            action: 'openLink',
            timer: '30',
            pomodoro: true,
            color: 'blue',
            passwordHash: taskPassHash,
            destroy: true,
        });

        const archivedId = await taskManager.addTask({
            title: 'SECRET_ARCHIVED_TITLE',
            description: 'Keep archived safe',
            url: 'https://confidential.example/archive',
            action: 'none',
        });
        await taskManager.archiveTask(archivedId);

        const trashId = await taskManager.addTask({
            title: 'SECRET_TRASH_TITLE',
            description: 'Keep trash safe',
            url: 'https://confidential.example/trash',
            action: 'none',
        });
        await taskManager.trashTask(trashId);

        // Update active task (previously triggered syncToLocalStorage plaintext leak!)
        await taskManager.updateTask(activeId, { title: 'SECRET_ACTIVE_TITLE_V2' });

        // Inspect raw serialized storage.local and localStorage
        const localDump = JSON.stringify(env.localStore);
        const webLocalDump = JSON.stringify(Object.fromEntries(env.webLocalStorage.entries()));

        const forbiddenStrings = [
            'secret_alice',
            'AliceUserPass#1',
            'TaskSecret#99',
            'SECRET_ACTIVE_TITLE',
            'SECRET_ACTIVE_DESC',
            'SECRET_ARCHIVED_TITLE',
            'SECRET_TRASH_TITLE',
            'confidential.example',
            'AuditMasterPass#1',
        ];

        for (const secret of forbiddenStrings) {
            expect(localDump).not.toContain(secret);
            expect(webLocalDump).not.toContain(secret);
        }

        expect(SESSION_KEY_NAME in env.localStore).toBe(false);
        expect('encryptionKey' in env.localStore).toBe(false);
        expect(env.webLocalStorage.size).toBe(0);

        // Simulate fresh service worker wake-up where StorageTask starts with empty arrays
        const freshTaskManager = new StorageTask(userManager, wrapper);
        expect(freshTaskManager.archivedTasks).toHaveLength(0);
        expect(freshTaskManager.trashTasks).toHaveLength(0);

        await freshTaskManager.loadTasks();
        await freshTaskManager.deleteTask(activeId);

        // Reload and verify archived and trash tasks were NOT wiped
        const verifyTaskManager = new StorageTask(userManager, wrapper);
        await verifyTaskManager.loadTasks();
        expect(verifyTaskManager.tasks).toHaveLength(0);
        expect(verifyTaskManager.archivedTasks.map((t) => t.id)).toEqual([archivedId]);
        expect(verifyTaskManager.trashTasks.map((t) => t.id)).toEqual([trashId]);
    });

    it('rejects malicious CSV URLs and safely handles XSS/formula payloads end-to-end', async () => {
        vi.doMock('../js/model/init.js', () => ({
            default: { addTask: vi.fn(), getAllTasks: vi.fn(), getTasks: vi.fn() },
            currentUser: { id: 'u1', username: 'alice' },
        }));
        vi.doMock('../js/controller/password.js', () => ({ passwordExport: vi.fn() }));
        vi.doMock('../js/model/extension/reload.js', () => ({ reloadDOM: vi.fn() }));

        const { parseTasksCsv, convertTasksToCsv } = await import('../js/controller/csv.js');

        const maliciousUrlCsv = [
            'title,description,url,action,timer,pomodoro,color,destroy',
            '"Bad","Link","javascript:alert(document.cookie)","openLink","","false","red","false"',
        ].join('\n');
        expect(() => parseTasksCsv(maliciousUrlCsv, { userId: 'u1' })).toThrow(/URL/);

        const formulaAndXssCsv = [
            'title,description,url,action,timer,pomodoro,color,destroy',
            '"=CMD|\' /C calc\'!A0","<img src=x onerror=alert(1)>","https://example.com","none","","false","blue","false"',
        ].join('\n');
        const parsed = parseTasksCsv(formulaAndXssCsv, { userId: 'u1' });
        expect(parsed).toHaveLength(1);
        expect(parsed[0].description).toBe('<img src=x onerror=alert(1)>');

        const reExported = convertTasksToCsv(parsed);
        expect(reExported).toContain(`'=CMD|' /C calc'!A0`);
    });

    it('has no dangerous dynamic code execution or legacy plaintext sync across js/', () => {
        const jsFiles = collectJsFiles(resolve(root, 'js'));
        expect(jsFiles.length).toBeGreaterThan(10);

        for (const filePath of jsFiles) {
            const content = readFileSync(filePath, 'utf8');
            const rel = filePath.replace(root + '/', '');

            expect(content, `${rel} uses eval()`).not.toMatch(/\beval\s*\(/);
            expect(content, `${rel} uses new Function()`).not.toMatch(/\bnew\s+Function\s*\(/);
            expect(content, `${rel} uses document.write()`).not.toMatch(/\bdocument\.write\s*\(/);
            expect(content, `${rel} references syncToLocalStorage`).not.toMatch(/syncToLocalStorage/);

            if (!rel.endsWith('migration.js')) {
                expect(content, `${rel} references legacy encryptionKey`).not.toMatch(/\bencryptionKey\b/);
            }
        }
    });
});
