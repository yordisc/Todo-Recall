// model/storage/encrypt/backup.js
import {
    DEFAULT_PBKDF2_ITERATIONS,
    createVaultKeyBundle,
    unwrapDataKey,
    encryptWithKey,
    decryptWithKey,
    validateKeyEnvelope,
} from './encrypt.js';

export const BACKUP_FORMAT = 'todo-recall-encrypted-backup';
export const BACKUP_VERSION = 1;

export async function createEncryptedBackup(
    payload,
    backupPassword,
    { iterations = DEFAULT_PBKDF2_ITERATIONS } = {}
) {
    if (typeof backupPassword !== 'string' || backupPassword.length === 0) {
        throw new Error('A non-empty backup password is required.');
    }

    const { dataKey, envelope } = await createVaultKeyBundle(backupPassword, { iterations });
    const wrappedPayload = {
        exportedAt: new Date().toISOString(),
        data: payload,
    };
    const ciphertext = await encryptWithKey(dataKey, wrappedPayload);

    return {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        envelope,
        ciphertext,
    };
}

export async function restoreEncryptedBackup(backupInput, backupPassword) {
    if (typeof backupPassword !== 'string' || backupPassword.length === 0) {
        throw new Error('A non-empty backup password is required.');
    }

    let backupObj = backupInput;
    if (typeof backupInput === 'string') {
        try {
            backupObj = JSON.parse(backupInput);
        } catch {
            throw new Error('Invalid backup file: malformed JSON.');
        }
    }

    if (!backupObj || typeof backupObj !== 'object') {
        throw new Error('Invalid backup file format.');
    }
    if (backupObj.format !== BACKUP_FORMAT) {
        throw new Error('Unrecognized backup format.');
    }
    if (backupObj.version !== BACKUP_VERSION) {
        throw new Error(`Unsupported backup version: ${backupObj.version}.`);
    }

    validateKeyEnvelope(backupObj.envelope);
    if (typeof backupObj.ciphertext !== 'string' || !backupObj.ciphertext.includes(':')) {
        throw new Error('Invalid backup ciphertext.');
    }

    const dataKey = await unwrapDataKey(backupObj.envelope, backupPassword);
    const decrypted = await decryptWithKey(dataKey, backupObj.ciphertext);
    if (!decrypted || typeof decrypted !== 'object' || !('data' in decrypted)) {
        throw new Error('Backup payload is corrupted.');
    }

    return decrypted;
}
