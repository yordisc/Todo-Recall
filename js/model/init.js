// model/init.js
import StorageWrapper from './storage/storagewrapper.js';
import StorageUser from './storage/storageuser.js';
import StorageTask from './storage/storagetask.js';
import { isVaultUnlocked } from './storage/encrypt/encrypt.js';
import { addTaskStatsVainilla, destroyTaskStatsVainilla, storageResetStatsVainilla, updateStatsUserTask } from './data/datasync.js';

let storageTodoRecall = new StorageWrapper();
let userManager = new StorageUser(storageTodoRecall);
let taskManager = new StorageTask(userManager, storageTodoRecall);

let currentUser = null;

async function initialize() {
    try {
        await storageTodoRecall.ensureInitializedEncryption();

        if (!isVaultUnlocked()) {
            currentUser = null;
            return { unlocked: false, userManager };
        }

        await userManager.loadUsers();
        currentUser = await userManager.getCurrentUser();
        await taskManager.loadTasks();

        return { unlocked: true, userManager };
    } catch (error) {
        console.error('Initialization failed:', error.message);
        throw error;
    }
}

export function addTaskStatsUser() {
    addTaskStatsVainilla(userManager);
}

export function destroyTaskStatsUser() {
    destroyTaskStatsVainilla(userManager);
}

export function storageResetStatsUser() {
    storageResetStatsVainilla(userManager);
}

export function updateStatsUser() {
    updateStatsUserTask(userManager, taskManager);
}

export default taskManager;

export { initialize, storageTodoRecall, userManager, currentUser };