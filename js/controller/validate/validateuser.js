// controller/validate/validateuser.js
import { userManager, currentUser } from '../../model/init.js';
import { getTranslation } from '../lang.js';
import { showError, clearError, clearValidationErrors } from './validatetask.js';
import { verifyPasswordHash } from '../../model/storage/encrypt/encrypt.js';

function validateUsernameR() {
    const username = registerUsername.value.trim();
    const userExists = userManager.users.some(user => user.username === username);
    clearValidationErrors();

    if (username === '' || username.length < 5 || /\s/.test(username)) {
        showError(registerUsername, getTranslation('usernameInvalid'));
        registerUsername.classList.add('error');
        return false;
    } else if (username.toLowerCase() === 'default') {
        showError(registerUsername, getTranslation('usernameInvalid'));
        registerUsername.classList.add('error');
        return false;
    } else if (userExists) {
        showError(registerUsername, getTranslation('usernameExists'));
        registerUsername.classList.add('error');
        return false;
    } else {
        clearError(registerUsername);
        registerUsername.classList.add('success');
        return true;
    }
}

function validatePasswordR() {
    const password = registerPassword.value.trim();
    const passwordPattern = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    clearValidationErrors();
    if (password === '' || /\s/.test(password)) {
        showError(registerPassword, getTranslation('passwordEmpty'));
        registerPassword.classList.add('error');
        return false;
    } else if (!passwordPattern.test(password)) {
        showError(registerPassword, getTranslation('passwordRequirements'));
        return false;
    } else {
        clearError(registerPassword);
        registerPassword.classList.add('success');
        return true;
    }
}

function validatePasswordConfirmR() {
    const password = registerPassword.value.trim();
    const confirmPassword = registerPasswordConfirm.value.trim();
    clearValidationErrors();
    if (confirmPassword === '' || confirmPassword !== password) {
        showError(registerPasswordConfirm, getTranslation('passwordMismatch'));
        registerPasswordConfirm.classList.add('error');
        return false;
    } else {
        clearError(registerPasswordConfirm);
        registerPasswordConfirm.classList.add('success');
        return true;
    }
}

async function validatePasswordUser() {
    const inputPasswordUser = document.getElementById('inputPasswordUser');
    const inputPassword = inputPasswordUser.value.trim();

    clearValidationErrors();
    clearError(inputPasswordUser);

    if (!inputPassword) {
        showError(inputPasswordUser, getTranslation('Passwordisrequired'));
        return false;
    }

    if (currentUser && await verifyPasswordHash(inputPassword, currentUser.passwordHash)) {
        clearError(inputPasswordUser);
        return true;
    }

    showError(inputPasswordUser, getTranslation('incorrectPassword'));
    return false;
}

async function validateLogin() {
    clearValidationErrors();

    const usernameInput = document.getElementById('loginUserInput');
    const passwordInput = document.getElementById('loginPasswordInput');

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!username) {
        showError(usernameInput, getTranslation('Usernameisrequired'));
        return false;
    }

    if (!password) {
        showError(passwordInput, getTranslation('Passwordisrequired'));
        return false;
    }

    const user = userManager.users.find(u => u.username === username);
    if (!user) {
        showError(usernameInput, getTranslation('Userdoesnotexist'));
        return false;
    }

    const isValid = await verifyPasswordHash(password, user.passwordHash);
    if (!isValid) {
        showError(passwordInput, getTranslation('incorrectPassword'));
        return false;
    }

    clearError(usernameInput);
    clearError(passwordInput);
    return true;
}

function validateRegister() {
    const validations = [
        validateUsernameR(),
        validatePasswordR(),
        validatePasswordConfirmR(),
    ];
    return validations.every(valid => valid);
}

function validateUserListeners() {
    const registerUsername = document.getElementById('registerUsername');
    const registerPassword = document.getElementById('registerPassword');
    const passwordConfirmInput = document.getElementById('registerPasswordConfirm');

    registerUsername.addEventListener('input', () => validateUsernameR(registerUsername));
    registerPassword.addEventListener('input', () => validatePasswordR(registerPassword));
    passwordConfirmInput.addEventListener('input', () => validatePasswordConfirmR(registerPassword, passwordConfirmInput));
}

export { validateRegister, validateLogin, validatePasswordUser, validateUserListeners };