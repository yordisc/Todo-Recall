// controller/theme.js
import { storageTodoRecall } from '../model/init.js';

export const THEME_MODE_KEY = 'themeMode';
export const VALID_THEMES = new Set(['light', 'dark', 'system']);

export function normalizeThemeMode(mode) {
    return VALID_THEMES.has(mode) ? mode : 'system';
}

export function applyTheme(mode, doc = globalThis.document) {
    const normalized = normalizeThemeMode(mode);
    const root = doc?.documentElement;
    if (!root) return normalized;

    if (normalized === 'dark' || normalized === 'light') {
        root.setAttribute('data-theme', normalized);
    } else {
        root.removeAttribute('data-theme');
    }
    return normalized;
}

export async function getSavedThemeMode() {
    try {
        const saved = await storageTodoRecall.getItem(THEME_MODE_KEY);
        return normalizeThemeMode(saved);
    } catch {
        return 'system';
    }
}

export async function setThemeMode(mode) {
    const normalized = applyTheme(mode);
    await storageTodoRecall.setItem(THEME_MODE_KEY, normalized);
    return normalized;
}

export async function initTheme() {
    const mode = await getSavedThemeMode();
    applyTheme(mode);

    const toggle = globalThis.document?.getElementById('darkModeToggle');
    if (toggle) {
        toggle.checked = mode === 'dark';
        toggle.addEventListener('change', async () => {
            await setThemeMode(toggle.checked ? 'dark' : 'light');
        });
    }
    return mode;
}
