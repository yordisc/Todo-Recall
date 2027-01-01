// controller/password.js
import taskManager, { currentUser } from '../model/init.js';
import { showMenu } from '../view/showmenu.js';
import { displayTasks } from './display.js';
import { getTranslation } from './lang.js';
import { currentTaskId, currentAction, populateForm, displayTaskContent } from './crud/crudtask.js';
import { showError } from './validate/validatetask.js';
import { verifyPasswordHash } from '../model/storage/encrypt/encrypt.js';

// Clear previous validations from a specific field
function clearPasswordValidation(inputPasswordElement) {
    inputPasswordElement.classList.remove('error', 'success');
    const errorMessage = inputPasswordElement.parentElement.querySelector('.error-message');
    if (errorMessage) {
        errorMessage.remove();
    }
}

async function validatePasswordInput(passwordHashRecord, inputPasswordElement) {
    const inputPassword = inputPasswordElement.value.trim();

    clearPasswordValidation(inputPasswordElement);

    const isValid = await verifyPasswordHash(inputPassword, passwordHashRecord);
    if (isValid) {
        inputPasswordElement.classList.add('success');
        return true;
    }

    inputPasswordElement.classList.add('error');
    showError(inputPasswordElement, getTranslation('incorrectPassword'));
    return false;
}

async function confirmPasswordAction() {
    const task = taskManager.getTasks('tasks').find(t => t.id === currentTaskId) ||
        taskManager.getTasks('archived').find(t => t.id === currentTaskId) ||
        taskManager.getTasks('trash').find(t => t.id === currentTaskId);

    if (task && await validatePasswordInput(task.passwordHash, inputPassword)) {
        switch (currentAction) {
            case 'view':
                displayTaskContent(task);
                showMenu('viewTaskMenu');
                break;
            case 'edit':
                populateForm(task);
                showMenu('editMenu');
                break;
            case 'trash':
                await taskManager.trashTask(currentTaskId);
                displayTasks();
                showMenu('mainMenu');
                break;
            default:
                console.error('Invalid action:', currentAction);
                showMenu('mainMenu');
        }
    } else {
        showError(inputPassword, getTranslation('incorrectPassword'));
        inputPassword.classList.add('error');
    }
}

function passwordExport(callback) {
    showMenu('passwordMenu');

    const confirmPasswordBtn = document.getElementById('confirmPasswordBtn');
    const inputPassword = document.getElementById('inputPassword');

    if (!confirmPasswordBtn || !inputPassword) {
        console.error('Error: Necessary elements were not found in the DOM.');
        return;
    }

    const newHandler = async () => {
        if (currentUser && await validatePasswordInput(currentUser.passwordHash, inputPassword)) {
            callback();
            showMenu('optionsMenu');
        } else {
            alert('Incorrect password. Please try again.');
        }
    };

    confirmPasswordBtn.replaceWith(confirmPasswordBtn.cloneNode(true));
    const newConfirmPasswordBtn = document.getElementById('confirmPasswordBtn');

    newConfirmPasswordBtn.addEventListener('click', newHandler);
}

function passwordListener() {
    confirmPasswordBtn.addEventListener('click', () => confirmPasswordAction());
    togglePasswordBtn.addEventListener('click', () => {
        inputPassword.type = inputPassword.type === 'password' ? 'text' : 'password';
    });
}

export { validatePasswordInput, confirmPasswordAction, passwordExport, passwordListener };