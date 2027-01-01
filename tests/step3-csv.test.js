import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Papa from 'papaparse';

describe('Step 3 · Safe and robust CSV with Papa Parse', () => {
    let csvModule;

    beforeEach(async () => {
        vi.resetModules();
        vi.doMock('../js/model/init.js', () => ({
            default: { addTask: vi.fn(), getAllTasks: vi.fn(), getTasks: vi.fn() },
            currentUser: { id: 'u1', username: 'alice' },
        }));
        vi.doMock('../js/controller/password.js', () => ({ passwordExport: vi.fn() }));
        vi.doMock('../js/model/extension/reload.js', () => ({ reloadDOM: vi.fn() }));
        globalThis.Papa = Papa;
        csvModule = await import('../js/controller/csv.js');
    });

    it('parses the repository Import me.csv accurately', () => {
        const samplePath = resolve(import.meta.dirname, '..', 'Import me.csv');
        const sampleCsv = readFileSync(samplePath, 'utf8');

        const tasks = csvModule.parseTasksCsv(sampleCsv, { userId: 'u-test' });
        expect(tasks).toHaveLength(4);
        expect(tasks[0]).toMatchObject({
            iduser: 'u-test',
            title: 'Welcome',
            action: 'none',
            pomodoro: false,
            destroy: false,
            color: 'black',
        });
        expect(tasks[3]).toMatchObject({
            iduser: 'u-test',
            title: 'Concentrate !!',
            url: 'https://www.youtube.com/*',
            action: 'closeTab',
            timer: '20',
            pomodoro: true,
            color: 'red',
        });
    });

    it('handles commas, escaped quotes, and multiline descriptions', () => {
        const trickyCsv = [
            'title,description,url,action,timer,pomodoro,color,destroy',
            '"Task, with comma","Line 1\n""Quoted"" Line 2","https://example.com/a?b=1","openLink","09:30","false","blue","false"',
        ].join('\n');

        const tasks = csvModule.parseTasksCsv(trickyCsv, { userId: 'u1' });
        expect(tasks).toHaveLength(1);
        expect(tasks[0].title).toBe('Task, with comma');
        expect(tasks[0].description).toBe('Line 1\n"Quoted" Line 2');
        expect(tasks[0].url).toBe('https://example.com/a?b=1');
    });

    it('neutralizes CSV formula prefixes on export', () => {
        expect(csvModule.neutralizeCsvFormula('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
        expect(csvModule.neutralizeCsvFormula('+cmd|calc')).toBe("'+cmd|calc");
        expect(csvModule.neutralizeCsvFormula('-2+3')).toBe("'-2+3");
        expect(csvModule.neutralizeCsvFormula('@evil')).toBe("'@evil");
        expect(csvModule.neutralizeCsvFormula('normal text')).toBe('normal text');

        const exported = csvModule.convertTasksToCsv([
            {
                title: '=HYPERLINK("https://evil.test","click")',
                description: '+1,234',
                url: 'https://example.com',
                action: 'none',
                timer: '',
                pomodoro: false,
                color: 'blue',
                destroy: false,
            },
        ]);

        expect(exported).toContain(`"'=HYPERLINK(""https://evil.test"",""click"")"`);
        expect(exported).toContain(`"'+1,234"`);
    });

    it('rejects unsafe URL schemes and disallowed protocols', () => {
        const makeCsv = (url) =>
            `title,description,url,action,timer,pomodoro,color,destroy\n"T","D","${url}","openLink","","false","blue","false"`;

        expect(() => csvModule.parseTasksCsv(makeCsv('javascript:alert(1)'))).toThrow(/URL/);
        expect(() => csvModule.parseTasksCsv(makeCsv('data:text/html,hi'))).toThrow(/URL/);
        expect(() => csvModule.parseTasksCsv(makeCsv('ftp://example.com/file'))).toThrow(/URL/);
    });

    it('rejects oversized CSV files, missing headers, and invalid actions', () => {
        const oversized = 'title,description,url,action,timer,pomodoro,color,destroy\n' + 'a'.repeat(csvModule.MAX_CSV_SIZE_BYTES + 10);
        expect(() => csvModule.parseTasksCsv(oversized)).toThrow(/maximum allowed size/);

        expect(() => csvModule.parseTasksCsv('title,description\n"A","B"')).toThrow(/Required columns/);

        const badAction = 'title,description,url,action,timer,pomodoro,color,destroy\n"T","D","","runScript","","false","blue","false"';
        expect(() => csvModule.parseTasksCsv(badAction)).toThrow(/invalid action/);
    });

    it('drops disallowed columns, enforces userId, and deduplicates colliding task IDs', () => {
        const csvWithExtras = [
            'id,iduser,password,title,description,url,action,timer,pomodoro,color,destroy,extraCol',
            '"dup-id","victim","secret","Task 1","Desc 1","","none","","false","blue","false","ignored"',
        ].join('\n');

        let counter = 0;
        const tasks = csvModule.parseTasksCsv(csvWithExtras, {
            existingIds: new Set(['dup-id']),
            userId: 'current-u',
            createId: () => `gen-${++counter}`,
        });

        expect(tasks).toHaveLength(1);
        expect(tasks[0].id).toBe('gen-1');
        expect(tasks[0].iduser).toBe('current-u');
        expect(tasks[0].passwordHash).toBeNull();
        expect('password' in tasks[0]).toBe(false);
        expect('extraCol' in tasks[0]).toBe(false);
    });

    it('awaits each addTask sequentially and warns before unencrypted export', () => {
        const root = resolve(import.meta.dirname, '..');
        const csvSource = readFileSync(resolve(root, 'js/controller/csv.js'), 'utf8');
        const htmlSource = readFileSync(resolve(root, 'background.html'), 'utf8');

        expect(csvSource).toMatch(/await taskManager\.addTask\(/);
        expect(csvSource).not.toMatch(/tasksFromCsv\.forEach/);
        expect(csvSource).toMatch(/NOT encrypted/);
        expect(htmlSource).toContain('./js/vendor/papaparse.min.js');
    });
});
