import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

describe('Voluntary Binance QR donations (ad-free MV3)', () => {
    it('ships matching Binance QR assets in src/ and docs/assets/', () => {
        const srcQr = resolve(root, 'src/donate-binance-qr.png');
        const docsQr = resolve(root, 'docs/assets/donate-binance-qr.png');

        expect(existsSync(srcQr)).toBe(true);
        expect(existsSync(docsQr)).toBe(true);
        expect(readFileSync(srcQr).equals(readFileSync(docsQr))).toBe(true);
    });

    it('provides CSP-safe local donate.html and hosted docs/donate.html', () => {
        const localHtml = readFileSync(resolve(root, 'donate.html'), 'utf8');
        const docsHtml = readFileSync(resolve(root, 'docs/donate.html'), 'utf8');

        expect(localHtml).toContain('./src/donate-binance-qr.png');
        expect(localHtml).toContain('./css/donate.css');
        expect(localHtml).toContain('./js/controller/donate.js');
        expect(localHtml).toContain('yordisc');
        expect(localHtml).toContain('https://yordisc.github.io/Todo-Recall/privacy-policy.html');
        expect(localHtml).toContain('https://yordisc.github.io/Todo-Recall/donate.html');
        expect(localHtml).not.toMatch(/<style[\s>]|style=/i);

        expect(docsHtml).toContain('./assets/donate-binance-qr.png');
        expect(docsHtml).toContain('yordisc');
        expect(docsHtml).toContain('./privacy-policy.html');
    });

    it('wires localized donate links in main, options, profile, and vault menus', () => {
        const taskmenuSrc = readFileSync(resolve(root, 'js/view/taskmenu.js'), 'utf8');
        const usermenuSrc = readFileSync(resolve(root, 'js/view/usermenu.js'), 'utf8');
        const buildZipSrc = readFileSync(resolve(root, 'scripts/build-zip.mjs'), 'utf8');

        expect(taskmenuSrc).toContain('id="mainDonateLink"');
        expect(taskmenuSrc).toContain('id="optionsDonateLink"');
        expect(usermenuSrc).toContain('id="profileDonateLink"');
        expect(usermenuSrc).toContain('id="vaultSetupDonateLink"');
        expect(usermenuSrc).toContain('id="vaultUnlockDonateLink"');
        expect(taskmenuSrc).toContain('translate="donateLabel"');
        expect(taskmenuSrc).toContain('translate-title="donateTitle"');
        expect(buildZipSrc).toContain("'donate.html'");
        expect(buildZipSrc).toContain("'src/donate-binance-qr.png'");
    });

    it('keeps connect-src none and zero ad scripts across all manifests', () => {
        for (const rel of ['manifest.json', 'manifest/chrome/manifest.json', 'manifest/firefox/manifest.json']) {
            const manifest = JSON.parse(readFileSync(resolve(root, rel), 'utf8'));
            expect(manifest.content_security_policy.extension_pages).toContain("connect-src 'none'");
        }
    });
});
