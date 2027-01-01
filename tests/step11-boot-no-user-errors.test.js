import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

function makeFakeElement(id = '') {
    return {
        id,
        value: '',
        textContent: '',
        style: {
            backgroundColor: '',
            color: '',
            setProperty: vi.fn(),
            removeProperty: vi.fn(),
        },
        classList: {
            add: vi.fn(),
            remove: vi.fn(),
        },
        setAttribute: vi.fn(),
        appendChild: vi.fn(),
        querySelector: vi.fn(() => ({ textContent: '' })),
        replaceChildren: vi.fn(),
    };
}

describe('Unauthenticated boot without noisy color/profile console errors', () => {
    let warnSpy;
    let errorSpy;

    beforeEach(() => {
        vi.resetModules();
        warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        const elements = new Map([
            ['menuColor', makeFakeElement('menuColor')],
            ['taskColor', makeFakeElement('taskColor')],
            ['buttonsContainerUserSession', makeFakeElement('buttonsContainerUserSession')],
            ['app', { innerHTML: '' }],
            ['registerUserMenu', makeFakeElement('registerUserMenu')],
            ['loginUserMenu', makeFakeElement('loginUserMenu')],
            ['mainMenu', makeFakeElement('mainMenu')],
        ]);

        globalThis.localStorage = {
            getItem: vi.fn(() => '{}'),
        };
        globalThis.getComputedStyle = vi.fn(() => ({
            getPropertyValue: vi.fn(() => ''),
        }));
        globalThis.document = {
            documentElement: makeFakeElement('html'),
            getElementById: vi.fn((id) => elements.get(id) || null),
            querySelectorAll: vi.fn((selector) =>
                selector === '.view'
                    ? [elements.get('registerUserMenu'), elements.get('mainMenu')]
                    : []
            ),
            createElement: vi.fn((tag) => makeFakeElement(tag)),
        };
    });

    afterEach(() => {
        warnSpy.mockRestore();
        errorSpy.mockRestore();
    });

    it('does not warn or persist menu color when initializing without a logged-in user', async () => {
        const updateMenuColor = vi.fn();
        vi.doMock('../js/model/init.js', () => ({
            userManager: { updateMenuColor, users: [] },
            currentUser: null,
        }));

        const { initializeMenuColor, updateAllMenusColor } = await import('../js/controller/color.js');
        await initializeMenuColor();
        await updateAllMenusColor('blue');

        expect(updateMenuColor).not.toHaveBeenCalled();
        expect(warnSpy).not.toHaveBeenCalled();
        expect(errorSpy).not.toHaveBeenCalled();
    });

    it('respects persist flag when a user is logged in', async () => {
        const updateMenuColor = vi.fn(async () => {});
        vi.doMock('../js/model/init.js', () => ({
            userManager: { updateMenuColor, users: [{ username: 'ana' }] },
            currentUser: { username: 'ana', settings: { color: 'green' } },
        }));

        const { initializeMenuColor, updateAllMenusColor } = await import('../js/controller/color.js');
        await initializeMenuColor();
        expect(updateMenuColor).not.toHaveBeenCalled();

        await updateAllMenusColor('blue');
        expect(updateMenuColor).toHaveBeenCalledWith('blue');
        expect(warnSpy).not.toHaveBeenCalled();
    });

    it('does not log "No active user found." in buttonUserProfile when unauthenticated', async () => {
        vi.doMock('../js/model/init.js', () => ({
            userManager: { users: [] },
            currentUser: null,
        }));
        vi.doMock('../js/view/showmenu.js', () => ({ showMenu: vi.fn() }));
        vi.doMock('../js/controller/lang.js', () => ({ getTranslation: (k) => k }));
        vi.doMock('../js/controller/crud/cruduser.js', () => ({ resetFormUser: vi.fn(), editUser: vi.fn() }));
        vi.doMock('../js/model/extension/reload.js', () => ({ reload: vi.fn() }));

        const { buttonUserProfile } = await import('../js/controller/userprofile.js');
        buttonUserProfile();

        expect(errorSpy).not.toHaveBeenCalled();
    });

    it('skips buttonUserProfile() when showing registerUserMenu or loginUserMenu', async () => {
        vi.doUnmock('../js/view/showmenu.js');
        const buttonUserProfile = vi.fn();
        vi.doMock('../js/controller/userprofile.js', () => ({ buttonUserProfile }));

        const { showMenu } = await import('../js/view/showmenu.js');
        showMenu('registerUserMenu');
        showMenu('loginUserMenu');
        expect(buttonUserProfile).not.toHaveBeenCalled();

        showMenu('mainMenu');
        expect(buttonUserProfile).toHaveBeenCalledTimes(1);
    });
});
