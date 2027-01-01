// controller/crud/cruduser.js
import { userManager, currentUser } from '../../model/init.js';
import { validateRegister, validateLogin, validatePasswordUser } from '../validate/validateuser.js';
import { getTranslation } from '../lang.js';
import { reload } from '../../model/extension/reload.js';

export function resetFormUser() {
    registerUsername.value = '';
    registerPassword.value = '';
    registerPasswordConfirm.value = '';
    loginUserInput.value = '';
    loginPasswordInput.value = '';
    inputPasswordUser.value = '';

    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    document.querySelectorAll('input, textarea').forEach(el => el.classList.remove('error', 'success'));
}

function switchToEditUserMode() {
    const menu = document.getElementById('registerUserMenu');

    const title = menu.querySelector('h1.menu-title');
    title.setAttribute('translate', 'editUserTitle');
    title.textContent = getTranslation('editUserTitle');

    const registerButton = menu.querySelector('button#registerBtn');
    if (registerButton) {
        registerButton.setAttribute('id', 'editUserBtn');
        registerButton.setAttribute('translate', 'editUserBtn');
        registerButton.textContent = getTranslation('editUserBtn');
    }
}

function resetToRegisterMode() {
    const menu = document.getElementById('registerUserMenu');

    const title = menu.querySelector('h1.menu-title');
    title.setAttribute('translate', 'registerTitle');
    title.textContent = getTranslation('registerTitle') || 'Register';

    const editButton = menu.querySelector('button#editUserBtn');
    if (editButton) {
        editButton.setAttribute('id', 'registerBtn');
        editButton.setAttribute('translate', 'registerBtn');
        editButton.textContent = getTranslation('registerBtn') || 'Register';
    }
}

async function registerUser() {
    if (!validateRegister()) {
        return;
    }

    const username = registerUsername.value.trim();
    const password = registerPasswordConfirm.value.trim();

    const isFirstUser = userManager.users.length === 0;

    try {
        await userManager.createUser(username, password);
        await userManager.login(username, password);
        if (isFirstUser) {
            try {
                const { seedDefaultTasksFromCsv } = await import('../csv.js');
                await seedDefaultTasksFromCsv();
            } catch (seedError) {
                console.error('Error seeding default CSV tasks:', seedError.message);
            }
        }
        reload();
    } catch (error) {
        console.error('Error registering the user:', error.message);
    }
}

async function loginUser() {
    if (!await validateLogin()) {
        return;
    }

    const username = loginUserInput.value.trim();
    const password = loginPasswordInput.value.trim();

    try {
        await userManager.login(username, password);
        reload();
    } catch (error) {
        console.error('Error logging in user:', error.message);
    }
}

export function editUser() {
    switchToEditUserMode();

    if (currentUser) {
        registerUsername.value = currentUser.username;
        // Never prefill password fields
        registerPassword.value = '';
        registerPasswordConfirm.value = '';
    } else {
        console.error('No current user loaded.');
    }

    const editBtn = document.getElementById('editUserBtn');
    if (editBtn) {
        editBtn.addEventListener('click', async () => {
            await saveEditUser();
            resetFormUser();
        }, { once: true });
    }
}

async function saveEditUser() {
    const newUsername = registerUsername.value.trim();
    const newPassword = registerPasswordConfirm.value.trim();

    if (!newUsername) {
        console.error('Username field is empty.');
        return;
    }

    if (currentUser) {
        try {
            await userManager.updateCurrentUserCredentials(newUsername, newPassword);
        } catch (error) {
            console.error('Error updating user data:', error.message);
        }
    } else {
        console.error('No current user loaded.');
    }
    resetToRegisterMode();
}

export async function deleteUser() {
    if (!await validatePasswordUser()) {
        return;
    }
    await userManager.deleteCurrentUser();
    reload();
}

export function userListener() {
    document.getElementById('registerBtn').addEventListener('click', () => {
        registerUser();
    });

    document.getElementById('loginBtn').addEventListener('click', () => {
        loginUser();
    });

    document.getElementById('confirmPassworUserdBtn').addEventListener('click', () => {
        deleteUser();
    });
}