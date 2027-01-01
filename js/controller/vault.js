// controller/vault.js
import { createVaultKeyBundle, isVaultUnlocked } from '../model/storage/encrypt/encrypt.js';
import {
    saveSessionKey,
    unlockVault,
    lockVault,
    restoreSessionKey,
    getAutoLockMinutes,
    setAutoLockMinutes,
    touchSessionActivity,
} from '../model/storage/encrypt/session.js';
import { storageTodoRecall } from '../model/init.js';
import { hasLegacyEncryptionKey, migrateLegacyData } from '../model/storage/encrypt/migration.js';
import { flushPendingAlarmActions } from '../model/background/alarm.js';
import { showMenu } from '../view/showmenu.js';

export const VAULT_ENVELOPE_KEY = 'vaultKeyEnvelope';
export const MIN_MASTER_PASSWORD_LENGTH = 8;
export const SECURITY_LIMITS_NOTICE =
    'Si olvidas tu contraseña maestra, tus datos no se pueden recuperar. El cifrado no protege frente a un equipo con malware mientras la extensión está desbloqueada.';

export async function getVaultEnvelope() {
    return storageTodoRecall.getItem(VAULT_ENVELOPE_KEY);
}

export async function hasVaultEnvelope() {
    const envelope = await getVaultEnvelope();
    return Boolean(envelope && typeof envelope === 'object' && envelope.wrappedKey);
}

export async function setupVault(password, confirmPassword) {
    const masterPassword = typeof password === 'string' ? password : '';
    const confirm = typeof confirmPassword === 'string' ? confirmPassword : '';

    if (masterPassword.length < MIN_MASTER_PASSWORD_LENGTH) {
        throw new Error(`La contraseña maestra debe tener al menos ${MIN_MASTER_PASSWORD_LENGTH} caracteres.`);
    }
    if (masterPassword !== confirm) {
        throw new Error('Las contraseñas maestras no coinciden.');
    }

    if (await hasLegacyEncryptionKey()) {
        await migrateLegacyData(masterPassword);
        storageTodoRecall.invalidateEncryptionState();
        return getVaultEnvelope();
    }

    const { dataKey, envelope } = await createVaultKeyBundle(masterPassword);
    await storageTodoRecall.setItem(VAULT_ENVELOPE_KEY, envelope);
    await saveSessionKey(dataKey);
    storageTodoRecall.invalidateEncryptionState();
    return envelope;
}

export async function unlockExistingVault(password) {
    const envelope = await getVaultEnvelope();
    if (!envelope) {
        throw new Error('No se encontró una bóveda configurada.');
    }
    const dataKey = await unlockVault(envelope, password);
    storageTodoRecall.invalidateEncryptionState();
    try {
        await flushPendingAlarmActions();
    } catch (error) {
        console.error('Error flushing pending alarm actions:', error.message);
    }
    return Boolean(dataKey);
}

export async function lockCurrentVault() {
    await lockVault();
    storageTodoRecall.invalidateEncryptionState();
}

export async function getVaultState() {
    const configured = await hasVaultEnvelope();
    if (!configured) {
        return 'setup';
    }
    const unlocked = isVaultUnlocked() || await restoreSessionKey();
    return unlocked ? 'unlocked' : 'locked';
}

function setVaultError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) {
        el.textContent = message || '';
    }
}

export function bindVaultListeners({ onUnlocked } = {}) {
    const setupBtn = document.getElementById('vaultSetupBtn');
    const unlockBtn = document.getElementById('vaultUnlockBtn');
    const lockBtn = document.getElementById('lockVaultBtn');
    const autoLockInput = document.getElementById('autoLockMinutesInput');

    if (setupBtn) {
        setupBtn.addEventListener('click', async () => {
            const passEl = document.getElementById('vaultMasterPassword');
            const confirmEl = document.getElementById('vaultMasterPasswordConfirm');
            setVaultError('vaultSetupError', '');
            try {
                await setupVault(passEl?.value || '', confirmEl?.value || '');
                if (passEl) passEl.value = '';
                if (confirmEl) confirmEl.value = '';
                if (typeof onUnlocked === 'function') {
                    await onUnlocked();
                }
            } catch (error) {
                setVaultError('vaultSetupError', error.message);
            }
        });
    }

    if (unlockBtn) {
        unlockBtn.addEventListener('click', async () => {
            const passEl = document.getElementById('vaultUnlockPassword');
            setVaultError('vaultUnlockError', '');
            try {
                await unlockExistingVault(passEl?.value || '');
                if (passEl) passEl.value = '';
                if (typeof onUnlocked === 'function') {
                    await onUnlocked();
                }
            } catch {
                setVaultError('vaultUnlockError', 'Contraseña maestra incorrecta.');
            }
        });
    }

    if (lockBtn) {
        lockBtn.addEventListener('click', async () => {
            await lockCurrentVault();
            showMenu('vaultUnlockMenu');
        });
    }

    if (autoLockInput) {
        getAutoLockMinutes().then((minutes) => {
            autoLockInput.value = String(minutes);
        });
        autoLockInput.addEventListener('change', async () => {
            const updated = await setAutoLockMinutes(autoLockInput.value);
            autoLockInput.value = String(updated);
        });
    }

    // Refresh inactivity timer on direct user interaction inside the popup
    const doc = globalThis.document;
    if (doc && typeof doc.addEventListener === 'function') {
        doc.addEventListener('pointerdown', () => {
            touchSessionActivity();
        });
        doc.addEventListener('keydown', () => {
            touchSessionActivity();
        });
    }
}
