// controller/quicktask.js
import { getSafeHttpUrl, resetFormTask } from './crud/crudtask.js';
import { getTranslation } from './lang.js';
import { updateMenuColor } from './color.js';
import { showMenu } from '../view/showmenu.js';

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

export async function getActiveTabInfo() {
    const ext = getBrowser();
    if (!ext?.tabs?.query) {
        return null;
    }
    const tabs = await ext.tabs.query({ active: true, currentWindow: true });
    const tab = Array.isArray(tabs) ? tabs[0] : null;
    if (!tab) return null;

    const safeUrl = getSafeHttpUrl(tab.url || '');
    const title = typeof tab.title === 'string' && tab.title.trim()
        ? tab.title.trim()
        : (safeUrl || '');

    return { title, url: safeUrl || '' };
}

export async function openQuickTaskFromCurrentTab() {
    const tabInfo = await getActiveTabInfo();
    resetFormTask();

    const menuColorEl = document.getElementById('menuColor');
    if (menuColorEl) {
        updateMenuColor('editMenu', menuColorEl.value);
    }

    const editTitle = document.querySelector('#editMenu h1');
    if (editTitle) {
        editTitle.textContent = getTranslation('newTaskTitle');
    }

    if (tabInfo) {
        const titleInput = document.getElementById('taskTitle');
        const descInput = document.getElementById('taskDesc');
        const urlInput = document.getElementById('taskUrl');
        const urlCheckbox = document.getElementById('addUrlCheckbox');
        const getUrlBtn = document.getElementById('getUrlBtn');
        const clearUrlBtn = document.getElementById('clearUrlBtn');

        if (titleInput) titleInput.value = tabInfo.title;
        if (descInput) descInput.value = tabInfo.url || tabInfo.title;
        if (tabInfo.url && urlInput && urlCheckbox) {
            urlCheckbox.checked = true;
            urlInput.value = tabInfo.url;
            urlInput.classList.add('visible');
            getUrlBtn?.classList.add('visible');
            clearUrlBtn?.classList.add('visible');
        }
    }

    showMenu('editMenu');
    return tabInfo;
}
