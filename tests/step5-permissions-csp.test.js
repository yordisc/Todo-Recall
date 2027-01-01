import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

describe('Step 5 · Minimal permissions, hardened CSP, and inline style cleanup', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    it('keeps manifest.json and manifest/chrome/manifest.json synced at v1.0.0 with minimal permissions and hardened CSP', () => {
        const rootManifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
        const chromeManifest = JSON.parse(readFileSync(resolve(root, 'manifest/chrome/manifest.json'), 'utf8'));

        expect(chromeManifest).toEqual(rootManifest);
        expect(rootManifest.version).toBe('1.0.0');
        expect(rootManifest.description).not.toMatch(/CS50/i);

        expect(rootManifest.permissions.sort()).toEqual(['alarms', 'notifications', 'storage', 'tabs']);
        expect(rootManifest.optional_permissions).toEqual(['bookmarks']);
        expect(rootManifest.host_permissions).toBeUndefined();
        expect(rootManifest.content_scripts).toBeUndefined();
        expect(rootManifest.permissions).not.toContain('scripting');
        expect(rootManifest.permissions).not.toContain('activeTab');
        expect(rootManifest.permissions).not.toContain('bookmarks');

        const csp = rootManifest.content_security_policy.extension_pages;
        expect(csp).toContain("default-src 'self'");
        expect(csp).toContain("script-src 'self'");
        expect(csp).toContain("object-src 'none'");
        expect(csp).toContain("base-uri 'none'");
        expect(csp).toContain("img-src 'self'");
        expect(csp).toContain("connect-src 'none'");

        // Chrome and Edge default manifest MUST use service_worker without scripts (Edge store requirement)
        expect(rootManifest.background.service_worker).toBe('js/model/background/background.js');
        expect(rootManifest.background.type).toBe('module');
        expect(rootManifest.background.scripts).toBeUndefined();

        // Firefox manifest must stay synced on MV3 v1.0.0 with scripts + gecko settings
        const firefoxManifest = JSON.parse(readFileSync(resolve(root, 'manifest/firefox/manifest.json'), 'utf8'));
        expect(firefoxManifest.manifest_version).toBe(3);
        expect(firefoxManifest.version).toBe('1.0.0');
        expect(firefoxManifest.permissions.sort()).toEqual(['alarms', 'notifications', 'storage', 'tabs']);
        expect(firefoxManifest.optional_permissions).toEqual(['bookmarks']);
        expect(firefoxManifest.content_security_policy.extension_pages).toBe(csp);
        expect(firefoxManifest.background.scripts).toEqual(['js/model/background/background.js']);
        expect(firefoxManifest.background.type).toBe('module');
        expect(firefoxManifest.browser_specific_settings.gecko.strict_min_version).toBe('115.0');
    });

    it('removes tab color injection code and scripting references', () => {
        const notificationSrc = readFileSync(resolve(root, 'js/model/background/notification.js'), 'utf8');
        const alarmSrc = readFileSync(resolve(root, 'js/model/background/alarm.js'), 'utf8');

        expect(notificationSrc).not.toMatch(/changeTabColorBeforeNotification|getColorsFromCSS|executeScript/);
        expect(alarmSrc).not.toMatch(/changeTabColorBeforeNotification/);
    });

    it('requests optional bookmarks permission on demand in autobookmark.js', async () => {
        const contains = vi.fn(async () => false);
        const request = vi.fn(async () => true);
        globalThis.chrome = {
            permissions: { contains, request },
            bookmarks: { search: vi.fn() },
        };

        const { hasBookmarksPermission, requestBookmarksPermission } = await import('../js/controller/autobookmark.js');
        expect(await hasBookmarksPermission()).toBe(false);
        expect(await requestBookmarksPermission()).toBe(true);
        expect(request).toHaveBeenCalledWith({ permissions: ['bookmarks'] });
    });

    it('removes inline styles from taskmenu.js, display.js, and autobookmark.js', () => {
        const taskmenuSrc = readFileSync(resolve(root, 'js/view/taskmenu.js'), 'utf8');
        const displaySrc = readFileSync(resolve(root, 'js/controller/display.js'), 'utf8');
        const autobookmarkSrc = readFileSync(resolve(root, 'js/controller/autobookmark.js'), 'utf8');

        expect(taskmenuSrc).not.toMatch(/style=/);
        expect(displaySrc).not.toMatch(/\.style\./);
        expect(autobookmarkSrc).not.toMatch(/\.style\.|\.innerHTML/);
        expect(taskmenuSrc).not.toMatch(/CS50/i);
    });
});
