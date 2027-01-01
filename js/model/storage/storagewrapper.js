// model/storage/storagewrapper.js
import { checkIfExtensionOrWeb } from '../extension/extOrWeb.js';
import { SetEncrypt, GetEncrypt, isVaultUnlocked } from './encrypt/encrypt.js';
import { restoreSessionKey } from './encrypt/session.js';

export const PUBLIC_METADATA_KEYS = new Set([
    'menuColor',
    'language',
    'themeMode',
    'quickTaskPending',
    'autoLockMinutes',
    'vaultKeyEnvelope',
    'alarmMeta',
    'alarmSchedule',
    'pendingAlarmActions',
]);

function getExtensionStorage() {
    const ext = typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
    return ext?.storage || null;
}

export default class StorageWrapper {
    constructor() {
        const { environment } = checkIfExtensionOrWeb();
        this.isExtension = environment === 'extension';
        this.isEncryptionInitialized = false;
        this.initializationPromise = null;
    }

    invalidateEncryptionState() {
        this.isEncryptionInitialized = false;
        this.initializationPromise = null;
    }

    async initializeEncryption() {
        try {
            const restored = await restoreSessionKey();
            this.isEncryptionInitialized = Boolean(restored);
            return this.isEncryptionInitialized;
        } catch (error) {
            console.error('Error initializing encryption:', error.message);
            this.isEncryptionInitialized = false;
            return false;
        }
    }

    async ensureInitializedEncryption() {
        if (isVaultUnlocked()) {
            this.isEncryptionInitialized = true;
            return true;
        }
        if (this.isEncryptionInitialized) {
            // Vault was locked after a previous initialization; force fresh check
            this.invalidateEncryptionState();
        }
        if (!this.initializationPromise) {
            this.initializationPromise = this.initializeEncryption().finally(() => {
                if (!isVaultUnlocked()) {
                    this.initializationPromise = null;
                }
            });
        }
        return this.initializationPromise;
    }

    _isPublicMetadataKey(key) {
        return PUBLIC_METADATA_KEYS.has(key);
    }

    _parseJSON(key, value) {
        if (value && typeof value === 'object') {
            return value;
        }
        try {
            return value ? JSON.parse(value) : null;
        } catch (e) {
            console.error(`Error parsing JSON for key ${key}:`, e.message);
            return null;
        }
    }

    async getItem(key) {
        const value = await this._getRawItem(key);

        if (value === null || value === undefined || value === '') {
            return null;
        }

        if (typeof value === 'string' && value.startsWith('ENC:')) {
            await this.ensureInitializedEncryption();
            if (!isVaultUnlocked()) {
                throw new Error(`Vault is locked: cannot read encrypted key "${key}".`);
            }
            const encryptedValue = value.slice(4);
            const decryptedValue = await GetEncrypt(key, encryptedValue);
            return decryptedValue ?? null;
        }

        return this._parseJSON(key, value);
    }

    async _getRawItem(key) {
        if (this.isExtension) {
            const storage = getExtensionStorage();
            if (!storage?.local) return null;
            return new Promise((resolve) => {
                storage.local.get([key], (result) => {
                    resolve(result?.[key] ?? null);
                });
            });
        }
        const value = globalThis.localStorage?.getItem(key);
        return value ?? null;
    }

    async setItem(key, value) {
        if (this._isPublicMetadataKey(key)) {
            await this._setRawItem(key, JSON.stringify(value));
            return;
        }

        await this.ensureInitializedEncryption();
        if (!isVaultUnlocked()) {
            throw new Error(`Vault is locked: cannot write encrypted key "${key}".`);
        }

        const encryptedValue = await SetEncrypt(key, value);
        await this._setRawItem(key, `ENC:${encryptedValue}`);
    }

    async _setRawItem(key, value) {
        if (this.isExtension) {
            const storage = getExtensionStorage();
            if (!storage?.local) {
                throw new Error('Extension storage is not available.');
            }
            return new Promise((resolve) => {
                storage.local.set({ [key]: value }, () => resolve());
            });
        }
        globalThis.localStorage?.setItem(key, value);
    }

    async removeItem(key) {
        if (this.isExtension) {
            const storage = getExtensionStorage();
            if (!storage?.local) return;
            return new Promise((resolve) => {
                storage.local.remove([key], () => resolve());
            });
        }
        globalThis.localStorage?.removeItem(key);
    }

    async clear() {
        if (this.isExtension) {
            const storage = getExtensionStorage();
            if (!storage?.local) return;
            return new Promise((resolve) => {
                storage.local.clear(() => resolve());
            });
        }
        globalThis.localStorage?.clear();
    }
}