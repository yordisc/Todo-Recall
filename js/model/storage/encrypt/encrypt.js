// model/storage/encrypt/encrypt.js

export const CRYPTO_VERSION = 1;
export const KDF_NAME = 'PBKDF2-SHA-256';
export const DEFAULT_PBKDF2_ITERATIONS = 600_000;
export const MIN_PBKDF2_ITERATIONS = 600_000;
export const SALT_LENGTH = 16;
export const IV_LENGTH = 12;
export const KEY_LENGTH = 256;

const BASE64_CHUNK_SIZE = 0x8000;
let ACTIVE_DATA_KEY = null;

function getSubtle() {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
        throw new Error('Web Crypto API is not available in this environment.');
    }
    return subtle;
}

function getRandomBytes(length) {
    const cryptoObj = globalThis.crypto;
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
        throw new Error('Secure random generator is not available.');
    }
    return cryptoObj.getRandomValues(new Uint8Array(length));
}

export function toBase64(arrayBuffer) {
    const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += BASE64_CHUNK_SIZE) {
        const chunk = bytes.subarray(i, i + BASE64_CHUNK_SIZE);
        binary += String.fromCharCode(...chunk);
    }
    return btoa(binary);
}

export function fromBase64(base64String) {
    if (typeof base64String !== 'string' || base64String.length === 0) {
        throw new Error('Invalid base64 string.');
    }
    const binary = atob(base64String);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function assertValidPassword(password) {
    if (typeof password !== 'string' || password.length === 0) {
        throw new Error('A non-empty password is required.');
    }
}

function assertValidIterations(iterations) {
    if (!Number.isInteger(iterations) || iterations < MIN_PBKDF2_ITERATIONS) {
        throw new Error(`PBKDF2 iterations must be an integer >= ${MIN_PBKDF2_ITERATIONS}.`);
    }
}

export function validateKeyEnvelope(envelope) {
    if (!envelope || typeof envelope !== 'object') {
        throw new Error('Invalid key envelope.');
    }
    if (envelope.version !== CRYPTO_VERSION) {
        throw new Error(`Unsupported encryption envelope version: ${envelope.version}.`);
    }
    if (envelope.kdf !== KDF_NAME) {
        throw new Error(`Unsupported KDF: ${envelope.kdf}.`);
    }
    assertValidIterations(envelope.iterations);

    const salt = fromBase64(envelope.salt);
    const iv = fromBase64(envelope.iv);
    const wrappedKey = fromBase64(envelope.wrappedKey);

    if (salt.length < SALT_LENGTH) {
        throw new Error('Invalid salt length in key envelope.');
    }
    if (iv.length !== IV_LENGTH) {
        throw new Error('Invalid IV length in key envelope.');
    }
    if (wrappedKey.length === 0) {
        throw new Error('Wrapped key is empty.');
    }

    return { salt, iv, wrappedKey, iterations: envelope.iterations };
}

export async function generateDataKey() {
    return getSubtle().generateKey(
        { name: 'AES-GCM', length: KEY_LENGTH },
        true,
        ['encrypt', 'decrypt']
    );
}

export async function exportRawKeyBase64(key) {
    const raw = await getSubtle().exportKey('raw', key);
    return toBase64(raw);
}

export async function importRawKeyBase64(base64Key) {
    const rawKey = fromBase64(base64Key);
    if (rawKey.length !== KEY_LENGTH / 8) {
        throw new Error('Invalid AES-256 key length.');
    }
    return getSubtle().importKey(
        'raw',
        rawKey,
        { name: 'AES-GCM', length: KEY_LENGTH },
        true,
        ['encrypt', 'decrypt']
    );
}

export async function deriveWrappingKey(password, salt, iterations = DEFAULT_PBKDF2_ITERATIONS) {
    assertValidPassword(password);
    assertValidIterations(iterations);
    if (!(salt instanceof Uint8Array) || salt.length < SALT_LENGTH) {
        throw new Error(`Salt must be a Uint8Array of at least ${SALT_LENGTH} bytes.`);
    }

    const subtle = getSubtle();
    const passwordBytes = new TextEncoder().encode(password);
    const keyMaterial = await subtle.importKey(
        'raw',
        passwordBytes,
        'PBKDF2',
        false,
        ['deriveKey']
    );

    return subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt,
            iterations,
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: KEY_LENGTH },
        false,
        ['wrapKey', 'unwrapKey']
    );
}

export async function wrapDataKey(
    dataKey,
    password,
    { iterations = DEFAULT_PBKDF2_ITERATIONS, salt = getRandomBytes(SALT_LENGTH) } = {}
) {
    const wrappingKey = await deriveWrappingKey(password, salt, iterations);
    const iv = getRandomBytes(IV_LENGTH);
    const wrappedBuffer = await getSubtle().wrapKey(
        'raw',
        dataKey,
        wrappingKey,
        { name: 'AES-GCM', iv }
    );

    return {
        version: CRYPTO_VERSION,
        kdf: KDF_NAME,
        iterations,
        salt: toBase64(salt),
        iv: toBase64(iv),
        wrappedKey: toBase64(wrappedBuffer),
    };
}

export async function unwrapDataKey(envelope, password) {
    assertValidPassword(password);
    const { salt, iv, wrappedKey, iterations } = validateKeyEnvelope(envelope);
    const wrappingKey = await deriveWrappingKey(password, salt, iterations);

    try {
        return await getSubtle().unwrapKey(
            'raw',
            wrappedKey,
            wrappingKey,
            { name: 'AES-GCM', iv },
            { name: 'AES-GCM', length: KEY_LENGTH },
            true,
            ['encrypt', 'decrypt']
        );
    } catch {
        throw new Error('Failed to unlock vault: incorrect password or corrupted key envelope.');
    }
}

export async function createVaultKeyBundle(password, { iterations = DEFAULT_PBKDF2_ITERATIONS } = {}) {
    const dataKey = await generateDataKey();
    const envelope = await wrapDataKey(dataKey, password, { iterations });
    return { dataKey, envelope };
}

export async function rewrapDataKey(
    envelope,
    currentPassword,
    newPassword,
    { iterations = DEFAULT_PBKDF2_ITERATIONS } = {}
) {
    assertValidPassword(newPassword);
    const dataKey = await unwrapDataKey(envelope, currentPassword);
    return wrapDataKey(dataKey, newPassword, { iterations });
}

export async function encryptWithKey(key, value) {
    if (!key) {
        throw new Error('Vault is locked: encryption key is not initialized.');
    }
    const iv = getRandomBytes(IV_LENGTH);
    const plaintext = new TextEncoder().encode(JSON.stringify(value));
    const ciphertext = await getSubtle().encrypt(
        { name: 'AES-GCM', iv },
        key,
        plaintext
    );
    return `${toBase64(iv)}:${toBase64(ciphertext)}`;
}

export async function decryptWithKey(key, encryptedText) {
    if (!key) {
        throw new Error('Vault is locked: encryption key is not initialized.');
    }
    if (!encryptedText || typeof encryptedText !== 'string') {
        throw new Error('Invalid encrypted text.');
    }

    const parts = encryptedText.split(':');
    if (parts.length !== 2) {
        throw new Error('Invalid encrypted text format.');
    }

    const iv = fromBase64(parts[0]);
    const ciphertext = fromBase64(parts[1]);
    if (iv.length !== IV_LENGTH || ciphertext.length === 0) {
        throw new Error('Invalid encrypted payload parameters.');
    }

    try {
        const decryptedBuffer = await getSubtle().decrypt(
            { name: 'AES-GCM', iv },
            key,
            ciphertext
        );
        const decoded = new TextDecoder().decode(decryptedBuffer);
        try {
            return JSON.parse(decoded);
        } catch {
            return decoded;
        }
    } catch {
        throw new Error('Failed to decrypt data.');
    }
}

function constantTimeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a[i] ^ b[i];
    }
    return diff === 0;
}

export function isPasswordHashRecord(record) {
    return Boolean(
        record &&
        typeof record === 'object' &&
        record.version === CRYPTO_VERSION &&
        record.kdf === KDF_NAME &&
        Number.isInteger(record.iterations) &&
        record.iterations >= MIN_PBKDF2_ITERATIONS &&
        typeof record.salt === 'string' &&
        record.salt.length > 0 &&
        typeof record.hash === 'string' &&
        record.hash.length > 0
    );
}

export async function hashPassword(
    password,
    { iterations = DEFAULT_PBKDF2_ITERATIONS, salt = getRandomBytes(SALT_LENGTH) } = {}
) {
    assertValidPassword(password);
    assertValidIterations(iterations);
    if (!(salt instanceof Uint8Array) || salt.length < SALT_LENGTH) {
        throw new Error(`Salt must be a Uint8Array of at least ${SALT_LENGTH} bytes.`);
    }
    const subtle = getSubtle();
    const keyMaterial = await subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const derivedBits = await subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
        keyMaterial,
        KEY_LENGTH
    );
    return {
        version: CRYPTO_VERSION,
        kdf: KDF_NAME,
        iterations,
        salt: toBase64(salt),
        hash: toBase64(derivedBits),
    };
}

export async function verifyPasswordHash(password, record) {
    if (typeof password !== 'string' || password.length === 0 || !isPasswordHashRecord(record)) {
        return false;
    }
    try {
        const salt = fromBase64(record.salt);
        const expected = fromBase64(record.hash);
        if (salt.length < SALT_LENGTH || expected.length !== KEY_LENGTH / 8) {
            return false;
        }
        const computedRecord = await hashPassword(password, {
            iterations: record.iterations,
            salt,
        });
        const actual = fromBase64(computedRecord.hash);
        return constantTimeEqual(actual, expected);
    } catch {
        return false;
    }
}

export function setActiveDataKey(key) {
    ACTIVE_DATA_KEY = key || null;
}

export function getActiveDataKey() {
    return ACTIVE_DATA_KEY;
}

export function clearActiveDataKey() {
    ACTIVE_DATA_KEY = null;
}

export function isVaultUnlocked() {
    return ACTIVE_DATA_KEY !== null;
}

// Legacy-compatible entrypoint (never creates or persists a raw key on disk)
export async function loadEncryptionKey() {
    return isVaultUnlocked();
}

export async function SetEncrypt(key, value) {
    if (!ACTIVE_DATA_KEY) {
        throw new Error(`Vault is locked: cannot encrypt key "${key}".`);
    }
    return encryptWithKey(ACTIVE_DATA_KEY, value);
}

export async function GetEncrypt(key, value) {
    if (!ACTIVE_DATA_KEY) {
        throw new Error(`Vault is locked: cannot decrypt key "${key}".`);
    }
    try {
        return await decryptWithKey(ACTIVE_DATA_KEY, value);
    } catch (error) {
        console.error(`Error decrypting value for key ${key}:`, error.message);
        return null;
    }
}