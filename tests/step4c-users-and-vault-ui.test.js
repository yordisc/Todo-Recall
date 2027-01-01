import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    hashPassword,
    verifyPasswordHash,
    clearActiveDataKey,
    createVaultKeyBundle,
} from '../js/model/storage/encrypt/encrypt.js';
import { lockVault, saveSessionKey } from '../js/model/storage/encrypt/session.js';
import UserData from '../js/model/data/userdata.js';
import TaskData from '../js/model/data/taskdata.js';
import StorageWrapper from '../js/model/storage/storagewrapper.js';
import StorageUser from '../js/model/storage/storageuser.js';
import { vaultSetupMenu, vaultUnlockMenu } from '../js/view/usermenu.js';
import { optionsMenu } from '../js/view/taskmenu.js';

function createChromeMock() {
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

    return {
        localStore,
        sessionStore,
        chromeMock: {
            runtime: { id: 'test-ext' },
            storage: {
                local: makeArea(localStore),
                session: makeArea(sessionStore),
            },
            alarms: {
                create: vi.fn(async (name, info) => alarmsStore.set(name, info)),
                clear: vi.fn(async (name) => alarmsStore.delete(name)),
            },
        },
    };
}

describe('Step 4C · Users without default, hashed passwords, and vault UI flow', () => {
    let mock;

    beforeEach(async () => {
        clearActiveDataKey();
        mock = createChromeMock();
        globalThis.chrome = mock.chromeMock;
        await lockVault();
    });

    it('hashes and verifies passwords with unique random salts via PBKDF2-SHA-256', async () => {
        const hash1 = await hashPassword('StrongPass1!');
        const hash2 = await hashPassword('StrongPass1!');

        expect(hash1.salt).not.toBe(hash2.salt);
        expect(hash1.hash).not.toBe(hash2.hash);
        expect(hash1.iterations).toBeGreaterThanOrEqual(600_000);
        expect(await verifyPasswordHash('StrongPass1!', hash1)).toBe(true);
        expect(await verifyPasswordHash('WrongPass1!', hash1)).toBe(false);
        expect(await verifyPasswordHash('StrongPass1!', { ...hash1, hash: 'AAAA' })).toBe(false);
    });

    it('never serializes plaintext passwords on UserData or TaskData', () => {
        const user = new UserData({ id: 'u1', username: 'alice', password: 'plaintext-ignored' });
        const userJson = user.toJSON();
        expect('password' in userJson).toBe(false);
        expect(userJson.passwordHash).toBeNull();

        const task = new TaskData({ id: 't1', title: 'Test', password: 'plaintext-ignored' });
        const taskJson = task.toJSON();
        expect('password' in taskJson).toBe(false);
        expect(taskJson.passwordHash).toBeNull();
    });

    it('removes default user creation, rejects "default", hashes passwords, and locks vault on logout', async () => {
        const { dataKey } = await createVaultKeyBundle('vault-master-pass');
        await saveSessionKey(dataKey);

        const wrapper = new StorageWrapper();
        const userManager = new StorageUser(wrapper);

        // No default user should be created when storage is empty
        await userManager.loadUsers();
        expect(userManager.users).toHaveLength(0);
        expect(await userManager.getCurrentUser()).toBeNull();

        await expect(userManager.createUser('default', 'StrongPass1!')).rejects.toThrow(/not allowed/);
        await expect(userManager.createUser('DEFAULT', 'StrongPass1!')).rejects.toThrow(/not allowed/);

        const userId = await userManager.createUser('alice', 'StrongPass1!');
        expect(userId).toBeTruthy();
        expect(mock.localStore.users.startsWith('ENC:')).toBe(true);

        // Wrong password fails login; valid password succeeds
        await expect(userManager.login('alice', 'WrongPass!')).rejects.toThrow(/Invalid username or password/);
        await expect(userManager.login('alice', 'StrongPass1!')).resolves.toBe(userId);

        // Legacy default users must be ignored on load
        await wrapper.setItem('users', [
            { id: 'user-0000', username: 'default', password: 'default', active: true },
            ...userManager.users,
        ]);
        await userManager.loadUsers();
        expect(userManager.users.some((u) => u.username === 'default')).toBe(false);
        expect(userManager.users).toHaveLength(1);

        // Logout clears currentUser and locks the vault
        await userManager.logout();
        expect(await userManager.getCurrentUser()).toBeNull();
        expect('vaultDataKey' in mock.sessionStore).toBe(false);
    });

    it('transitions vault state between setup, unlocked, and locked in vault.js', async () => {
        vi.resetModules();
        vi.doMock('../js/view/showmenu.js', () => ({ showMenu: vi.fn() }));
        const { getVaultState, setupVault, lockCurrentVault, unlockExistingVault } =
            await import('../js/controller/vault.js');

        expect(await getVaultState()).toBe('setup');

        await expect(setupVault('short', 'short')).rejects.toThrow(/al menos 8 caracteres/);
        await expect(setupVault('ValidPass1!', 'Mismatch1!')).rejects.toThrow(/no coinciden/);

        await setupVault('ValidPass1!', 'ValidPass1!');
        expect(await getVaultState()).toBe('unlocked');

        await lockCurrentVault();
        expect(await getVaultState()).toBe('locked');

        await expect(unlockExistingVault('WrongPass1!')).rejects.toThrow();
        expect(await getVaultState()).toBe('locked');

        await unlockExistingVault('ValidPass1!');
        expect(await getVaultState()).toBe('unlocked');
    });

    it('includes vault setup/unlock views, auto-lock controls, and security limits notice in templates', () => {
        expect(vaultSetupMenu).toContain('id="vaultSetupMenu"');
        expect(vaultSetupMenu).toContain('id="vaultMasterPassword"');
        expect(vaultSetupMenu).toContain('no se pueden recuperar');
        expect(vaultSetupMenu).toContain('malware');

        expect(vaultUnlockMenu).toContain('id="vaultUnlockMenu"');
        expect(vaultUnlockMenu).toContain('id="vaultUnlockPassword"');
        expect(vaultUnlockMenu).toContain('no se pueden recuperar');

        expect(optionsMenu).toContain('id="autoLockMinutesInput"');
        expect(optionsMenu).toContain('id="lockVaultBtn"');
        expect(optionsMenu).toContain('security-limits-note');
    });
});
