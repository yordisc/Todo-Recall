import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const LOCALES = ['de', 'en', 'es', 'hi', 'pt', 'ru', 'zh'];

describe('Contextual help messages and i18n parity across all 7 languages', () => {
    it('keeps identical key sets and non-empty strings across all 7 locales', () => {
        const maps = Object.fromEntries(
            LOCALES.map((code) => [
                code,
                JSON.parse(readFileSync(resolve(root, `locales/${code}.json`), 'utf8')),
            ])
        );

        const baseKeys = Object.keys(maps.en).sort();
        for (const code of LOCALES) {
            const keys = Object.keys(maps[code]).sort();
            expect(keys, `Locale ${code} key mismatch`).toEqual(baseKeys);
            for (const key of keys) {
                expect(typeof maps[code][key], `${code}.${key} must be string`).toBe('string');
                expect(maps[code][key].trim().length, `${code}.${key} must be non-empty`).toBeGreaterThan(0);
            }
        }
    });

    it('defines every translate-title key referenced in taskmenu.js and usermenu.js across all 7 languages', () => {
        const taskmenuSrc = readFileSync(resolve(root, 'js/view/taskmenu.js'), 'utf8');
        const usermenuSrc = readFileSync(resolve(root, 'js/view/usermenu.js'), 'utf8');
        const combined = `${taskmenuSrc}\n${usermenuSrc}`;

        const titleKeys = Array.from(combined.matchAll(/translate-title="([^"]+)"/g), (m) => m[1]);
        const uniqueTitleKeys = [...new Set(titleKeys)];
        expect(uniqueTitleKeys.length).toBeGreaterThanOrEqual(20);

        for (const code of LOCALES) {
            const locale = JSON.parse(readFileSync(resolve(root, `locales/${code}.json`), 'utf8'));
            for (const key of uniqueTitleKeys) {
                expect(locale[key], `Missing ${code}.${key}`).toBeTruthy();
            }
        }
    });

    it('includes contextual help hints for New/Edit Task checkboxes and security warnings in all 7 locales', () => {
        const requiredKeys = [
            'helpAddUrl',
            'helpAddTimer',
            'helpSingleTimer',
            'helpDailyTimer',
            'helpSelfDestruction',
            'helpPomodoro',
            'helpAddPassword',
            'helpQuickTabTaskBtn',
            'helpDarkMode',
            'helpAutoLock',
            'helpLockVaultBtn',
            'securityLimitsNote',
            'vaultSetupTitle',
            'vaultUnlockTitle',
        ];

        for (const code of LOCALES) {
            const locale = JSON.parse(readFileSync(resolve(root, `locales/${code}.json`), 'utf8'));
            for (const key of requiredKeys) {
                expect(locale[key], `Missing ${code}.${key}`).toBeTruthy();
            }
        }

        const es = JSON.parse(readFileSync(resolve(root, 'locales/es.json'), 'utf8'));
        expect(es.securityLimitsNote).toContain('no se pueden recuperar');
        expect(es.securityLimitsNote).toContain('malware');
    });

    it('wires translate-title handling in lang.js and renders .help-hint notes in editMenu/optionsMenu', () => {
        const langSrc = readFileSync(resolve(root, 'js/controller/lang.js'), 'utf8');
        const taskmenuSrc = readFileSync(resolve(root, 'js/view/taskmenu.js'), 'utf8');
        const displaySrc = readFileSync(resolve(root, 'js/controller/display.js'), 'utf8');

        expect(langSrc).toContain("getAttribute('translate-title')");
        expect(langSrc).toContain("setAttribute('title'");
        expect(langSrc).not.toContain('.innerHTML');
        expect(taskmenuSrc).toContain('class="help-hint"');
        expect(displaySrc).toContain("setAttribute('translate-title'");
    });
});
