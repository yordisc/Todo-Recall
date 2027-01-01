import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function createFakeElement(tagName) {
    const children = [];
    let innerHtmlSetterCalled = false;
    const classes = new Set();
    const el = {
        tagName: tagName.toUpperCase(),
        className: '',
        classList: {
            add: (...names) => names.forEach((n) => classes.add(n)),
            remove: (...names) => names.forEach((n) => classes.delete(n)),
            contains: (name) => classes.has(name),
        },
        tabIndex: 0,
        dataset: {},
        style: {},
        href: '',
        target: '',
        rel: '',
        _textContent: '',
        listeners: {},
        get textContent() {
            if (children.length > 0 && !this._textContent) {
                return children.map((c) => c.textContent ?? c.nodeValue ?? '').join('');
            }
            return this._textContent;
        },
        set textContent(v) {
            this._textContent = String(v);
            children.length = 0;
        },
        get children() {
            return children;
        },
        get innerHTML() {
            throw new Error('innerHTML should not be read in sanitized code');
        },
        set innerHTML(_v) {
            innerHtmlSetterCalled = true;
            throw new Error('innerHTML setter must not be called in sanitized code');
        },
        get innerHtmlSetterCalled() {
            return innerHtmlSetterCalled;
        },
        appendChild(node) {
            children.push(node);
            return node;
        },
        replaceChildren(...nodes) {
            children.length = 0;
            this._textContent = '';
            children.push(...nodes);
        },
        addEventListener(type, fn) {
            this.listeners[type] = fn;
        },
    };
    return el;
}

describe('Step 2 · DOM sanitization and sensitive log cleanup', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.doUnmock('../js/controller/crud/crudtask.js');
        globalThis.window = {};
    });

    it('renders malicious task titles strictly via textContent in createTaskItem', async () => {
        const fakeDoc = {
            documentElement: {},
            createElement: (tag) => createFakeElement(tag),
            createTextNode: (text) => ({ nodeValue: String(text), textContent: String(text) }),
        };
        globalThis.document = fakeDoc;
        globalThis.getComputedStyle = () => ({
            getPropertyValue: () => '#fff',
        });

        vi.doMock('../js/model/init.js', () => ({ default: {} }));
        vi.doMock('../js/controller/crud/crudtask.js', () => ({ resetFormTask: vi.fn() }));
        vi.doMock('../js/controller/crud/cruduser.js', () => ({ resetFormUser: vi.fn() }));
        vi.doMock('../js/controller/lang.js', () => ({ getTranslation: (k) => k }));

        const { createTaskItem } = await import('../js/controller/display.js');
        const payload = '<img src=x onerror="alert(1)">';
        const item = createTaskItem(
            { id: 't1', title: payload, color: 'blue' },
            [{ label: 'editBtn', action: vi.fn() }]
        );

        expect(item.children[0].tagName).toBe('SPAN');
        expect(item.children[0].textContent).toBe(payload);
        expect(item.children[1].tagName).toBe('BUTTON');
        expect(item.children[1].textContent).toBe('editBtn');
    });

    it('allows only http/https URLs in getSafeHttpUrl and blocks javascript:/data:', async () => {
        vi.doMock('../js/model/init.js', () => ({ default: {} }));
        vi.doMock('../js/controller/validate/validatetask.js', () => ({ validateTask: vi.fn() }));
        vi.doMock('../js/controller/lang.js', () => ({ getTranslation: (k) => k }));
        vi.doMock('../js/view/showmenu.js', () => ({ showMenu: vi.fn() }));
        vi.doMock('../js/controller/display.js', () => ({ displayTasks: vi.fn() }));
        vi.doMock('../js/controller/color.js', () => ({
            updateAllMenusColor: vi.fn(),
            updateMenuColor: vi.fn(),
            styleTaskMenu: vi.fn(),
        }));

        const { getSafeHttpUrl } = await import('../js/controller/crud/crudtask.js');

        expect(getSafeHttpUrl('https://example.com/path')).toBe('https://example.com/path');
        expect(getSafeHttpUrl('http://example.com')).toBe('http://example.com/');
        expect(getSafeHttpUrl('javascript:alert(1)')).toBeNull();
        expect(getSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
        expect(getSafeHttpUrl('not a url')).toBeNull();
        expect(getSafeHttpUrl('')).toBeNull();
    });

    it('does not use innerHTML in displayTaskContent and sets noopener noreferrer on safe links', async () => {
        const viewContainer = createFakeElement('div');
        globalThis.document = {
            createElement: (tag) => createFakeElement(tag),
            createTextNode: (text) => ({ nodeValue: String(text), textContent: String(text) }),
            getElementById: (id) => (id === 'viewTaskContent' ? viewContainer : null),
        };

        vi.doMock('../js/model/init.js', () => ({ default: {} }));
        vi.doMock('../js/controller/validate/validatetask.js', () => ({ validateTask: vi.fn() }));
        vi.doMock('../js/controller/lang.js', () => ({ getTranslation: (k) => k }));
        vi.doMock('../js/view/showmenu.js', () => ({ showMenu: vi.fn() }));
        vi.doMock('../js/controller/display.js', () => ({ displayTasks: vi.fn() }));
        vi.doMock('../js/controller/color.js', () => ({
            updateAllMenusColor: vi.fn(),
            updateMenuColor: vi.fn(),
            styleTaskMenu: vi.fn(),
        }));

        const { displayTaskContent } = await import('../js/controller/crud/crudtask.js');
        displayTaskContent({
            title: '<script>alert(1)</script>',
            description: '<b>bold</b>',
            url: 'javascript:alert(1)',
            action: 'none',
            timer: '',
            color: 'blue',
            password: '',
            destroy: false,
            pomodoro: false,
        });

        expect(viewContainer.children[0].tagName).toBe('H2');
        expect(viewContainer.children[0].textContent).toBe('<script>alert(1)</script>');
        expect(viewContainer.children[1].tagName).toBe('P');
        expect(viewContainer.children[1].textContent).toBe('<b>bold</b>');
        // Unsafe javascript: URL must NOT produce an <a> tag
        const urlParagraph = viewContainer.children[2];
        expect(urlParagraph.children.some((c) => c.tagName === 'A')).toBe(false);

        displayTaskContent({
            title: 'Safe link task',
            description: 'desc',
            url: 'https://example.com',
            action: 'openLink',
            timer: '',
            color: 'blue',
            password: '',
            destroy: false,
            pomodoro: false,
        });
        const safeLink = viewContainer.children[2].children.find((c) => c.tagName === 'A');
        expect(safeLink).toBeTruthy();
        expect(safeLink.href).toBe('https://example.com/');
        expect(safeLink.rel).toBe('noopener noreferrer');
    });

    it('contains no innerHTML assignments in sanitized controllers and no decrypted/CSV logs', () => {
        const root = resolve(import.meta.dirname, '..');
        const noInnerHtmlFiles = [
            'js/controller/display.js',
            'js/controller/crud/crudtask.js',
            'js/controller/userprofile.js',
        ];
        for (const relPath of noInnerHtmlFiles) {
            const content = readFileSync(resolve(root, relPath), 'utf8');
            expect(content).not.toMatch(/\.innerHTML\b/);
        }

        expect(readFileSync(resolve(root, 'js/model/storage/encrypt/encrypt.js'), 'utf8'))
            .not.toMatch(/Decrypted value for key|raw decrypted value/);
        expect(readFileSync(resolve(root, 'js/model/storage/storagewrapper.js'), 'utf8'))
            .not.toMatch(/Decrypted value for key/);
        expect(readFileSync(resolve(root, 'js/controller/csv.js'), 'utf8'))
            .not.toMatch(/CSV file content:|Tasks from CSV:/);
        expect(readFileSync(resolve(root, 'js/model/storage/storagetask.js'), 'utf8'))
            .not.toMatch(/Loaded tasks from storage:|Filtered tasks:|Fetched tasks:/);
    });
});
