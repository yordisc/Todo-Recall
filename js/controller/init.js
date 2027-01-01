// controller/init.js
import { initialize, currentUser } from '../model/init.js';
import { applyViewSettings } from '../model/extension/extOrWeb.js';
import { initView } from '../view/init.js';
import { showMenu } from '../view/showmenu.js';
import { initListener } from './listener.js';
import { keyboardListener } from './keyboard.js';
import { initLanguage } from './lang.js';
import { initializeMenuColor } from './color.js';
import { addBookmarkAutocomplete } from './autobookmark.js';
import { getVaultState, bindVaultListeners } from './vault.js';

let appInitialized = false;

async function bootUnlockedApp() {
    await initialize();

    if (!appInitialized) {
        initView();
        initListener();
        keyboardListener();
        addBookmarkAutocomplete();
        appInitialized = true;
    }

    applyViewSettings();
    initializeMenuColor();
    initLanguage();

    if (currentUser) {
        showMenu('mainMenu');
    } else {
        showMenu('registerUserMenu');
    }
}

async function initController() {
    bindVaultListeners({ onUnlocked: bootUnlockedApp });

    const vaultState = await getVaultState();
    applyViewSettings();
    initLanguage();

    if (vaultState === 'setup') {
        showMenu('vaultSetupMenu');
        return;
    }

    if (vaultState === 'locked') {
        showMenu('vaultUnlockMenu');
        return;
    }

    await bootUnlockedApp();
}

export { initController };