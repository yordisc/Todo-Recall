import { describe, it, expect, vi, beforeEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const LOCALES = ['de', 'en', 'es', 'hi', 'pt', 'ru', 'zh'];

describe('Localized help documentation and dynamic help links', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.doMock('../js/model/init.js', () => ({
            userManager: { updateUserLanguage: vi.fn() },
            currentUser: null,
        }));
    });

    it('provides a complete Markdown help guide for each of the 7 supported languages', () => {
        for (const code of LOCALES) {
            const filePath = resolve(root, `help/${code}.md`);
            expect(existsSync(filePath), `Missing help/${code}.md`).toBe(true);

            const content = readFileSync(filePath, 'utf8');
            expect(content.trim().length, `help/${code}.md is too short`).toBeGreaterThan(800);
            expect(content, `help/${code}.md missing PRIVACY.md link`).toContain('../PRIVACY.md');
            expect(content, `help/${code}.md missing shortcut documentation`).toContain('Ctrl+Shift+Y');

            for (const other of LOCALES) {
                if (other !== code) {
                    expect(content, `help/${code}.md missing cross-link to ${other}.md`).toContain(`./${other}.md`);
                }
            }
        }
    });

    it('resolves the matching GitHub help URL and falls back to English for unsupported values', async () => {
        const { getHelpUrl } = await import('../js/controller/lang.js');

        for (const code of LOCALES) {
            expect(getHelpUrl(code)).toBe(`https://github.com/yordisc/Todo-Recall/blob/main/help/${code}.md`);
        }

        expect(getHelpUrl('"es"')).toBe('https://github.com/yordisc/Todo-Recall/blob/main/help/es.md');
        expect(getHelpUrl('DE')).toBe('https://github.com/yordisc/Todo-Recall/blob/main/help/de.md');
        expect(getHelpUrl('fr')).toBe('https://github.com/yordisc/Todo-Recall/blob/main/help/en.md');
        expect(getHelpUrl('')).toBe('https://github.com/yordisc/Todo-Recall/blob/main/help/en.md');
    });

    it('updates all data-help-link elements safely in updateHelpLinks()', async () => {
        const fakeLinks = [
            { setAttribute: vi.fn() },
            { setAttribute: vi.fn() },
        ];
        globalThis.document = {
            querySelectorAll: vi.fn((selector) => (selector === 'a[data-help-link]' ? fakeLinks : [])),
        };

        const { updateHelpLinks } = await import('../js/controller/lang.js');
        updateHelpLinks('pt');

        for (const link of fakeLinks) {
            expect(link.setAttribute).toHaveBeenCalledWith(
                'href',
                'https://github.com/yordisc/Todo-Recall/blob/main/help/pt.md'
            );
            expect(link.setAttribute).toHaveBeenCalledWith('target', '_blank');
            expect(link.setAttribute).toHaveBeenCalledWith('rel', 'noopener noreferrer');
        }
    });

    it('wires localized help links in optionsMenu and vault views', () => {
        const taskmenuSrc = readFileSync(resolve(root, 'js/view/taskmenu.js'), 'utf8');
        const usermenuSrc = readFileSync(resolve(root, 'js/view/usermenu.js'), 'utf8');
        const langSrc = readFileSync(resolve(root, 'js/controller/lang.js'), 'utf8');

        expect(taskmenuSrc).toContain('id="helpLink" data-help-link');
        expect(usermenuSrc).toContain('id="vaultSetupHelpLink" data-help-link');
        expect(usermenuSrc).toContain('id="vaultUnlockHelpLink" data-help-link');
        expect(langSrc).toContain('updateHelpLinks(language);');
        expect(taskmenuSrc).toContain('translate="helpGuideLabel"');
        expect(taskmenuSrc).toContain('translate-title="helpGuideTitle"');
    });
});
