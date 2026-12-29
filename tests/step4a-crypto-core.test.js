import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
    CRYPTO_VERSION,
    KDF_NAME,
    DEFAULT_PBKDF2_ITERATIONS,
    MIN_PBKDF2_ITERATIONS,
    createVaultKeyBundle,
    unwrapDataKey,
    rewrapDataKey,
    encryptWithKey,
    decryptWithKey,
    exportRawKeyBase64,
    importRawKeyBase64,
    setActiveDataKey,
    clearActiveDataKey,
    isVaultUnlocked,
    loadEncryptionKey,
    SetEncrypt,
    GetEncrypt,
    validateKeyEnvelope,
} from '../js/model/storage/encrypt/encrypt.js';
import {
    LEGACY_LOCAL_STORAGE_KEYS,
    purgeLegacyPlaintextLocalStorage,
} from '../js/model/storage/storagetask.js';

describe('Step 4A · Two-level Web Crypto core and plaintext cleanup', () => {
    beforeEach(() => {
        clearActiveDataKey();
    });

    it('creates a versioned envelope with PBKDF2-SHA-256 (600,000 iterations) and random AES-256 data key', async () => {
        const { dataKey, envelope } = await createVaultKeyBundle('correct-horse-battery-staple');

        expect(dataKey.algorithm.name).toBe('AES-GCM');
        expect(dataKey.algorithm.length).toBe(256);

        expect(envelope.version).toBe(CRYPTO_VERSION);
        expect(envelope.kdf).toBe(KDF_NAME);
        expect(envelope.iterations).toBe(DEFAULT_PBKDF2_ITERATIONS);
        expect(envelope.iterations).toBeGreaterThanOrEqual(MIN_PBKDF2_ITERATIONS);
        expect(typeof envelope.salt).toBe('string');
        expect(typeof envelope.iv).toBe('string');
        expect(typeof envelope.wrappedKey).toBe('string');

        expect(() => validateKeyEnvelope(envelope)).not.toThrow();

        const rawBase64 = await exportRawKeyBase64(dataKey);
        const reimported = await importRawKeyBase64(rawBase64);
        expect(reimported.algorithm.name).toBe('AES-GCM');
    });

    it('rejects wrong passwords, tampered envelopes, and weak PBKDF2 iterations', async () => {
        const { envelope } = await createVaultKeyBundle('master-pass-1');

        await expect(unwrapDataKey(envelope, 'wrong-password')).rejects.toThrow(/incorrect password/i);

        expect(() =>
            validateKeyEnvelope({ ...envelope, iterations: 100_000 })
        ).toThrow(/>= 600000/);

        expect(() =>
            validateKeyEnvelope({ ...envelope, version: 99 })
        ).toThrow(/Unsupported encryption envelope version/);

        expect(() =>
            validateKeyEnvelope({ ...envelope, kdf: 'SHA-1' })
        ).toThrow(/Unsupported KDF/);
    });

    it('uses a fresh unique IV on every encryption and rejects tampered ciphertext', async () => {
        const { dataKey } = await createVaultKeyBundle('iv-test-password');
        const payload = [{ id: 't1', title: 'Secret task', url: 'https://private.example' }];

        const first = await encryptWithKey(dataKey, payload);
        const second = await encryptWithKey(dataKey, payload);

        expect(first).not.toBe(second);
        expect(first.split(':')[0]).not.toBe(second.split(':')[0]);

        expect(await decryptWithKey(dataKey, first)).toEqual(payload);
        expect(await decryptWithKey(dataKey, second)).toEqual(payload);

        // Tamper with ciphertext
        const [iv, ct] = first.split(':');
        const tampered = `${iv}:${ct.slice(0, -2)}AA`;
        await expect(decryptWithKey(dataKey, tampered)).rejects.toThrow(/Failed to decrypt/);
    });

    it('rewraps the same data key on master password change without re-encrypting tasks', async () => {
        const { dataKey, envelope } = await createVaultKeyBundle('old-password');
        const taskPayload = [{ id: 't1', title: 'Persist across password change' }];
        const encryptedTasks = await encryptWithKey(dataKey, taskPayload);

        const newEnvelope = await rewrapDataKey(envelope, 'old-password', 'new-strong-password');
        expect(newEnvelope.salt).not.toBe(envelope.salt);
        expect(newEnvelope.iv).not.toBe(envelope.iv);

        // Old password must fail
        await expect(unwrapDataKey(newEnvelope, 'old-password')).rejects.toThrow(/incorrect password/i);

        // New password recovers the exact same data key and decrypts existing tasks
        const recoveredKey = await unwrapDataKey(newEnvelope, 'new-strong-password');
        expect(await decryptWithKey(recoveredKey, encryptedTasks)).toEqual(taskPayload);
    });

    it('refuses SetEncrypt/GetEncrypt while locked and never persists raw keys on disk', async () => {
        expect(isVaultUnlocked()).toBe(false);
        expect(await loadEncryptionKey()).toBe(false);

        await expect(SetEncrypt('tasks', [{ title: 'x' }])).rejects.toThrow(/Vault is locked/);
        await expect(GetEncrypt('tasks', 'a:b')).rejects.toThrow(/Vault is locked/);

        const { dataKey } = await createVaultKeyBundle('session-pass');
        setActiveDataKey(dataKey);
        expect(isVaultUnlocked()).toBe(true);
        expect(await loadEncryptionKey()).toBe(true);

        const enc = await SetEncrypt('tasks', { ok: true });
        expect(await GetEncrypt('tasks', enc)).toEqual({ ok: true });

        clearActiveDataKey();
        expect(isVaultUnlocked()).toBe(false);
    });

    it('removes syncToLocalStorage/syncToChromeStorage and purges legacy plaintext localStorage keys', () => {
        const root = resolve(import.meta.dirname, '..');
        const storageTaskSource = readFileSync(resolve(root, 'js/model/storage/storagetask.js'), 'utf8');
        const encryptSource = readFileSync(resolve(root, 'js/model/storage/encrypt/encrypt.js'), 'utf8');

        expect(storageTaskSource).not.toMatch(/syncToLocalStorage|syncToChromeStorage/);
        expect(encryptSource).not.toMatch(/encryptionKey/);

        const data = new Map([
            ['tasks', '[{"title":"leak"}]'],
            ['archivedTasks', '[]'],
            ['trashTasks', '[]'],
            ['translations', '{"en":{}}'],
        ]);
        const fakeStorage = {
            removeItem: (k) => data.delete(k),
        };

        expect(purgeLegacyPlaintextLocalStorage(fakeStorage)).toBe(true);
        for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
            expect(data.has(key)).toBe(false);
        }
        // Unrelated keys must remain intact
        expect(data.has('translations')).toBe(true);
    });
});
