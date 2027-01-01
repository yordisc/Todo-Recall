// model/storage/storageuser.js
import UserData from '../data/userdata.js';
import { generateUserId } from '../extension/idgen.js';
import { hashPassword, verifyPasswordHash, isPasswordHashRecord } from './encrypt/encrypt.js';
import { lockVault } from './encrypt/session.js';

export default class StorageUser {
    constructor(storageWrapper) {
        this.storageWrapper = storageWrapper;
        this.currentUser = null;
        this.users = [];
    }

    async createUser(username, password) {
        const trimmedUsername = typeof username === 'string' ? username.trim() : '';
        if (!trimmedUsername) {
            throw new Error('Username is required.');
        }
        if (trimmedUsername.toLowerCase() === 'default') {
            throw new Error('The username "default" is not allowed.');
        }
        if (this.users.some(u => u.username === trimmedUsername)) {
            throw new Error('Username already exists.');
        }
        if (typeof password !== 'string' || password.length === 0) {
            throw new Error('Password is required.');
        }

        const passwordHash = await hashPassword(password);

        // Deactivate existing users before activating the new profile
        this.users.forEach(u => { u.active = false; });

        const userId = generateUserId();
        const newUser = new UserData({
            id: userId,
            username: trimmedUsername,
            passwordHash,
            active: true,
        });

        this.users.push(newUser);
        this.currentUser = newUser;
        await this.saveUsers();

        return userId;
    }

    async saveUsers() {
        await this.storageWrapper.setItem('users', this.users);
    }

    async assignCurrentUser() {
        const activeUsers = this.users.filter(user => user.active);

        if (activeUsers.length > 1) {
            console.warn('Multiple active users found, keeping only the first.');
            activeUsers.slice(1).forEach(user => { user.active = false; });
        }

        this.currentUser = activeUsers[0] || this.users[0] || null;
        if (this.currentUser) {
            this.currentUser.active = true;
            await this.saveUsers();
        }
    }

    async loadUsersFromStorage() {
        const users = await this.storageWrapper.getItem('users');

        if (!users || !Array.isArray(users)) {
            this.users = [];
            this.currentUser = null;
            return;
        }

        this.users = users
            .filter(user =>
                user &&
                user.id &&
                user.username &&
                user.id !== 'user-0000' &&
                String(user.username).toLowerCase() !== 'default'
            )
            .map(user => new UserData({
                ...user,
                // Drop any legacy plaintext password from memory/serialization
                passwordHash: isPasswordHashRecord(user.passwordHash) ? user.passwordHash : null,
            }));

        await this.assignCurrentUser();
    }

    async loadUsers() {
        try {
            await this.loadUsersFromStorage();
        } catch (error) {
            this.users = [];
            this.currentUser = null;
            throw error;
        }
    }

    async login(username, password) {
        await this.loadUsersFromStorage();

        const user = this.users.find(u => u.username === username);
        if (!user || !user.passwordHash) {
            throw new Error('Invalid username or password.');
        }

        const isValid = await verifyPasswordHash(password, user.passwordHash);
        if (!isValid) {
            throw new Error('Invalid username or password.');
        }

        this.users.forEach(u => { u.active = false; });
        user.active = true;
        this.currentUser = user;
        await this.saveUsers();
        return user.id;
    }

    async updateCurrentUserCredentials(newUsername, newPassword) {
        if (!this.currentUser) {
            throw new Error('There is no active user.');
        }

        const trimmedUsername = typeof newUsername === 'string' ? newUsername.trim() : '';
        if (!trimmedUsername || trimmedUsername.toLowerCase() === 'default') {
            throw new Error('Invalid username.');
        }

        this.currentUser.username = trimmedUsername;
        if (typeof newPassword === 'string' && newPassword.length > 0) {
            this.currentUser.passwordHash = await hashPassword(newPassword);
        }

        await this.saveUsers();
        return this.currentUser.id;
    }

    async logout() {
        if (this.currentUser) {
            this.currentUser.active = false;
            await this.saveUsers();
        }
        this.currentUser = null;
        await lockVault();
    }

    async getCurrentUser() {
        return this.currentUser;
    }

    async deleteCurrentUser() {
        if (!this.currentUser) {
            throw new Error('There is no active user.');
        }

        this.users = this.users.filter(user => user.id !== this.currentUser.id);
        this.currentUser = this.users[0] || null;
        if (this.currentUser) {
            this.currentUser.active = true;
        }

        await this.saveUsers();
    }

    async deleteAllUsers() {
        this.users = [];
        this.currentUser = null;
        await this.saveUsers();
    }

    async updateMenuColor(color) {
        if (!this.currentUser) throw new Error('There is no active user.');

        this.currentUser.updateSettings({ color });
        await this.saveUsers();
    }

    async updateUserLanguage(language) {
        if (!this.currentUser) throw new Error('There is no active user.');

        this.currentUser.updateSettings({ language });
        await this.saveUsers();
    }
}
