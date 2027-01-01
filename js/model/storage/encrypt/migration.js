// model/storage/encrypt/migration.js
import {
    createVaultKeyBundle,
    unwrapDataKey,
    importRawKeyBase64,
    encryptWithKey,
    decryptWithKey,
    hashPassword,
    isPasswordHashRecord,
} from './encrypt.js';
import { saveSessionKey } from './session.js';
import { purgeLegacyPlaintextLocalStorage } from '../storagetask.js';

export const LEGACY_KEY_NAME = 'encryptionKey';
export const VAULT_ENVELOPE_KEY = 'vaultKeyEnvelope';
export const MIGRATED_DATA_KEYS = ['tasks', 'archivedTasks', 'trashTasks', 'users'];

function getLocalArea(override) {
    if (override) return override;
    const ext = typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
    return ext?.storage?.local || null;
}

function areaGet(area, keys) {
    return new Promise((resolve) => {
        area.get(keys, (items) => resolve(items || {}));
    });
}

function areaSet(area, items) {
    return new Promise((resolve) => {
        area.set(items, () => resolve());
    });
}

function areaRemove(area, keys) {
    return new Promise((resolve) => {
        area.remove(keys, () => resolve());
    });
}

export async function hasLegacyEncryptionKey(localStorageArea = null) {
    const area = getLocalArea(localStorageArea);
    if (!area) return false;
    const items = await areaGet(area, [LEGACY_KEY_NAME]);
    return Boolean(items[LEGACY_KEY_NAME] && typeof items[LEGACY_KEY_NAME] === 'string');
}

async function decodeLegacyValue(rawValue, legacyKey) {
    if (rawValue === undefined || rawValue === null || rawValue === '') {
        return [];
    }
    if (typeof rawValue === 'string' && rawValue.startsWith('ENC:')) {
        if (!legacyKey) {
            throw new Error('Cannot decrypt legacy encrypted data without legacy encryptionKey.');
        }
        return decryptWithKey(legacyKey, rawValue.slice(4));
    }
    if (typeof rawValue === 'string') {
        return JSON.parse(rawValue);
    }
    return rawValue;
}

async function sanitizeMigratedUsers(rawUsers) {
    if (!Array.isArray(rawUsers)) return [];
    const cleaned = [];
    for (const user of rawUsers) {
        if (!user || !user.id || !user.username) continue;
        if (user.id === 'user-0000' || String(user.username).toLowerCase() === 'default') {
            continue;
        }
        let passwordHash = isPasswordHashRecord(user.passwordHash) ? user.passwordHash : null;
        if (!passwordHash && typeof user.password === 'string' && user.password.length > 0) {
            passwordHash = await hashPassword(user.password);
        }
        const { password: _removed, ...rest } = user;
        cleaned.push({ ...rest, passwordHash });
    }
    return cleaned;
}

async function sanitizeMigratedTasks(rawTasks) {
    if (!Array.isArray(rawTasks)) return [];
    const cleaned = [];
    for (const task of rawTasks) {
        if (!task || typeof task !== 'object') continue;
        let passwordHash = isPasswordHashRecord(task.passwordHash) ? task.passwordHash : null;
        if (!passwordHash && typeof task.password === 'string' && task.password.length > 0) {
            passwordHash = await hashPassword(task.password);
        }
        const { password: _removed, ...rest } = task;
        cleaned.push({ ...rest, passwordHash });
    }
    return cleaned;
}

/**
 * Safely migrates v0.1.0 data encrypted with a raw stored `encryptionKey`
 * to the two-level master-password vault. Re-reads and verifies every
 * re-encrypted key BEFORE deleting `encryptionKey` or legacy localStorage copies.
 */
export async function migrateLegacyData(
    masterPassword,
    {
        localStorageArea = null,
        legacyLocalStorage = globalThis.localStorage,
        verifyHook = null,
    } = {}
) {
    const area = getLocalArea(localStorageArea);
    if (!area) {
        throw new Error('Extension storage is not available for migration.');
    }

    const rawSnapshot = await areaGet(area, [LEGACY_KEY_NAME, VAULT_ENVELOPE_KEY, ...MIGRATED_DATA_KEYS]);
    const legacyKeyBase64 = rawSnapshot[LEGACY_KEY_NAME];
    if (!legacyKeyBase64 || typeof legacyKeyBase64 !== 'string') {
        return { migrated: false, reason: 'no_legacy_key' };
    }

    const legacyKey = await importRawKeyBase64(legacyKeyBase64);

    // 1. Decode and sanitize all legacy records
    const plaintextData = {};
    for (const key of MIGRATED_DATA_KEYS) {
        const decoded = await decodeLegacyValue(rawSnapshot[key], legacyKey);
        plaintextData[key] = key === 'users'
            ? await sanitizeMigratedUsers(decoded)
            : await sanitizeMigratedTasks(decoded);
    }

    // 2. Create new two-level vault key bundle and encrypt every key with fresh IVs
    const { dataKey, envelope } = await createVaultKeyBundle(masterPassword);
    const encryptedPayload = { [VAULT_ENVELOPE_KEY]: envelope };
    for (const key of MIGRATED_DATA_KEYS) {
        encryptedPayload[key] = `ENC:${await encryptWithKey(dataKey, plaintextData[key])}`;
    }

    await areaSet(area, encryptedPayload);

    // 3. Verify that the new vault envelope and every re-encrypted key decrypt cleanly
    try {
        const verifySnapshot = await areaGet(area, [VAULT_ENVELOPE_KEY, ...MIGRATED_DATA_KEYS]);
        const verifiedKey = await unwrapDataKey(verifySnapshot[VAULT_ENVELOPE_KEY], masterPassword);

        for (const key of MIGRATED_DATA_KEYS) {
            const stored = verifySnapshot[key];
            if (typeof stored !== 'string' || !stored.startsWith('ENC:')) {
                throw new Error(`Migration verification failed: key "${key}" is not encrypted.`);
            }
            const roundTripped = await decryptWithKey(verifiedKey, stored.slice(4));
            if (JSON.stringify(roundTripped) !== JSON.stringify(plaintextData[key])) {
                throw new Error(`Migration verification failed: data mismatch for key "${key}".`);
            }
        }

        if (typeof verifyHook === 'function') {
            await verifyHook(verifySnapshot);
        }
    } catch (error) {
        // Roll back to original raw snapshot and keep legacy encryptionKey intact
        const rollback = {};
        const keysToRemove = [];
        for (const key of [VAULT_ENVELOPE_KEY, ...MIGRATED_DATA_KEYS]) {
            if (key in rawSnapshot) {
                rollback[key] = rawSnapshot[key];
            } else {
                keysToRemove.push(key);
            }
        }
        if (Object.keys(rollback).length > 0) {
            await areaSet(area, rollback);
        }
        if (keysToRemove.length > 0) {
            await areaRemove(area, keysToRemove);
        }
        throw error;
    }

    // 4. Only AFTER verification succeeds: delete legacy encryptionKey and plaintext copies
    await areaRemove(area, [LEGACY_KEY_NAME]);
    purgeLegacyPlaintextLocalStorage(legacyLocalStorage);
    await saveSessionKey(dataKey);

    return {
        migrated: true,
        counts: {
            tasks: plaintextData.tasks.length,
            archivedTasks: plaintextData.archivedTasks.length,
            trashTasks: plaintextData.trashTasks.length,
            users: plaintextData.users.length,
        },
    };
}
