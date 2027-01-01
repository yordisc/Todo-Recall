// model/data/taskdata.js
import { generateTaskId } from '../extension/idgen.js';
import { isPasswordHashRecord } from '../storage/encrypt/encrypt.js';

export default class TaskData {
    constructor({
        iduser = '',
        id = generateTaskId(),
        title = '',
        description = '',
        url = '',
        action = 'none',
        timer = '',
        pomodoro = false,
        color = 'default',
        passwordHash = null,
        archived = false,
        trashed = false,
        destroy = false
    } = {}) {
        Object.assign(this, {
            id,
            iduser,
            title,
            description,
            url,
            action,
            timer,
            pomodoro,
            color,
            // Never store plaintext task passwords on TaskData instances
            passwordHash: isPasswordHashRecord(passwordHash) ? passwordHash : null,
            archived,
            trashed,
            destroy,
        });
    }

    updateDetails(details) {
        const sanitized = { ...details };
        delete sanitized.password;
        if ('passwordHash' in sanitized) {
            sanitized.passwordHash = isPasswordHashRecord(sanitized.passwordHash) ? sanitized.passwordHash : null;
        }
        Object.assign(this, sanitized);
    }

    toJSON() {
        return { ...this };
    }
}
