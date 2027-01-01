// controller/autobookmark.js

function getBrowser() {
    return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : globalThis.browser;
}

export async function hasBookmarksPermission() {
    const ext = getBrowser();
    if (!ext?.permissions?.contains) {
        return Boolean(ext?.bookmarks?.search);
    }
    try {
        return Boolean(await ext.permissions.contains({ permissions: ['bookmarks'] }));
    } catch {
        return false;
    }
}

export async function requestBookmarksPermission() {
    const ext = getBrowser();
    if (await hasBookmarksPermission()) {
        return true;
    }
    if (!ext?.permissions?.request) {
        return false;
    }
    try {
        return Boolean(await ext.permissions.request({ permissions: ['bookmarks'] }));
    } catch {
        return false;
    }
}

function searchBookmarks(query) {
    const ext = getBrowser();
    if (!ext?.bookmarks?.search) {
        return Promise.resolve([]);
    }
    return new Promise((resolve) => {
        try {
            const result = ext.bookmarks.search(query, (items) => resolve(Array.isArray(items) ? items : []));
            if (result && typeof result.then === 'function') {
                result.then((items) => resolve(Array.isArray(items) ? items : [])).catch(() => resolve([]));
            }
        } catch {
            resolve([]);
        }
    });
}

function hideDropdown(dropdown) {
    dropdown.replaceChildren();
    dropdown.classList.remove('is-open');
}

export function addBookmarkAutocomplete() {
    const taskUrlInput = document.getElementById('taskUrl');
    const clearUrlBtn = document.getElementById('clearUrlBtn');
    const addUrlCheckbox = document.getElementById('addUrlCheckbox');
    if (!taskUrlInput) return;

    const existingDropdown = document.getElementById('bookmarkSuggestions');
    const dropdown = existingDropdown || document.createElement('div');
    dropdown.id = 'bookmarkSuggestions';
    dropdown.classList.add('suggestions-dropdown');
    if (!existingDropdown && taskUrlInput.parentNode) {
        taskUrlInput.parentNode.insertBefore(dropdown, taskUrlInput.nextSibling);
    }

    // Request optional bookmarks permission only when the user clicks/interacts with the URL field
    taskUrlInput.addEventListener('click', async () => {
        if (!(await hasBookmarksPermission())) {
            await requestBookmarksPermission();
        }
    });

    taskUrlInput.addEventListener('input', async function () {
        const query = this.value.trim();
        if (query.length === 0) {
            hideDropdown(dropdown);
            return;
        }

        if (!(await hasBookmarksPermission())) {
            hideDropdown(dropdown);
            return;
        }

        const results = await searchBookmarks(query);
        dropdown.replaceChildren();

        const validResults = results.filter((bookmark) => bookmark && bookmark.url);
        if (validResults.length === 0) {
            hideDropdown(dropdown);
            return;
        }

        dropdown.classList.add('is-open');
        validResults.forEach((bookmark) => {
            const option = document.createElement('div');
            option.classList.add('bookmark-option');
            option.textContent = bookmark.title || bookmark.url;
            option.setAttribute('data-url', bookmark.url);
            option.addEventListener('click', function () {
                taskUrlInput.value = bookmark.url;
                hideDropdown(dropdown);
            });
            dropdown.appendChild(option);
        });
    });

    if (clearUrlBtn) {
        clearUrlBtn.addEventListener('click', function () {
            taskUrlInput.value = '';
            hideDropdown(dropdown);
        });
    }

    if (addUrlCheckbox) {
        addUrlCheckbox.addEventListener('change', function () {
            if (!this.checked) {
                taskUrlInput.value = '';
                hideDropdown(dropdown);
            }
        });
    }

    document.addEventListener('click', function (event) {
        if (!taskUrlInput.contains(event.target) && !dropdown.contains(event.target)) {
            dropdown.classList.remove('is-open');
        }
    });
}