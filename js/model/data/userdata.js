// model/data/userdata.js
import { addTaskStatsUser, destroyTaskStatsUser, storageResetStatsUser, updateStatsUser } from '../init.js';

export default class UserData {
    constructor({
        id,
        active = false,
        username,
        passwordHash = null,
        lastAlarm = null,
        stats = {
            createdTasks: 0,
            tasksWithAlarms: 0,
            destroyedTasks: 0,
            currentTasks: { active: 0, trash: 0, archived: 0 },
            tasks: []
        },
        settings = { color: '', language: '' }
    }) {
        this.id = id;
        this.active = active;
        this.username = username;
        // Plaintext passwords are never stored on UserData instances
        this.passwordHash = passwordHash;
        this.lastAlarm = lastAlarm;
        this.stats = stats;
        this.settings = settings;
    }

    setLastAlarm(timestamp = new Date().toISOString()) {
        this.lastAlarm = timestamp;
    }

    addTaskStats() {
        addTaskStatsUser();
        this.updateStats();
    }

    destroyTaskStats() {
        destroyTaskStatsUser();
        this.updateStats();
    }

    storageResetStats() {
        storageResetStatsUser();
    }

    updateStats() {
        updateStatsUser();
    }

    updateSettings(newSettings) {
        Object.assign(this.settings, newSettings);
    }

    toJSON() {
        return {
            id: this.id,
            active: this.active,
            username: this.username,
            passwordHash: this.passwordHash,
            lastAlarm: this.lastAlarm,
            stats: { ...this.stats },
            settings: { ...this.settings }
        };
    }
}