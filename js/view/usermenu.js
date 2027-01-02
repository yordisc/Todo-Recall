// HTML menu users templates (view/usermenu.js)

const registerUserMenu = `
<div id="registerUserMenu" class="view default">
    <h1 class="menu-title" translate="registerTitle">Register</h1>
    <div>
        <label for="registerUsername" translate="username">Username:</label>
        <input type="text" id="registerUsername" placeholder="Username" translate="usernamePlaceholder">
    </div>
    <div>
        <label for="registerPassword" translate="password">Password:</label>
        <input type="password" id="registerPassword" placeholder="Password" translate="passwordPlaceholder">
    </div>
    <div>
        <label for="registerPasswordConfirm" translate="confirmPassword">Confirm Password:</label>
        <input type="password" id="registerPasswordConfirm" placeholder="Confirm Password" translate="confirmPasswordPlaceholder">
    </div>
    <div id="buttonsContainer">
        <button id="backRegisterBtn" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
        <button id="registerBtn" translate="registerBtn" translate-title="helpRegisterBtn" title="Create a local user profile.">Register</button>
    </div>
</div>
`;

const loginUserMenu = `
<div id="loginUserMenu" class="view default">
    <h1 class="menu-title" translate="login">Login</h1>
    <div>
        <label for="loginUser" translate="username">Username:</label>
        <input type="text" id="loginUserInput" placeholder="Username" translate="usernamePlaceholder">
    </div>
    <div>
        <label for="loginPassword" translate="password">Password:</label>
        <input type="password" id="loginPasswordInput" placeholder="Password" translate="passwordPlaceholder">
    </div>
    <div id="buttonsContainer">
        <button id="backLoginBtn" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
        <button id="loginBtn" translate="login" translate-title="helpLoginBtn" title="Sign in to your local user profile.">Login</button>
    </div>
</div>
`;

const profileUserMenu = `
<div id="profileUserMenu" class="view default">
    <h1 class="menu-title" translate="profileTitle">User Profile</h1>
    <div>
        <div id="createdTasksContainer"></div>
        <div id="tasksWithAlarmContainer"></div>
        <div id="lastActivatedAlarmContainer"></div>
        <div id="selfDestroyedTasksContainer"></div>

    <div id="currentTasksContainer">
        <label translate="currentTasks">Current Tasks:</label>
        <div id="currentTasksContainer"></div>
    </div>
        <div id="buttonsContainer">
            <div id="buttonsContainerUserSession"></div>
        </div>
        <div id="buttonsContainer">
            <button id="backProfileBtn" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
            <button id="resetDefaultBtn" translate="resetDefaultBtn" translate-title="helpResetDefaultBtn" title="Reset language and menu color to defaults.">Reset to Default</button>
        </div>
        <div class="text-center footer-links">
            <a id="profileDonateLink" class="donate-link" href="./donate.html" target="_blank" rel="noopener noreferrer" translate="donateLabel" translate-title="donateTitle" title="Support ToDo Recall with a voluntary donation via Binance Pay.">Donate (Binance)</a>
        </div>
    </div>
</div>
`;

const passwordUserMenu = `
    <div id="passwordUserMenu" class="view default">
        <h1 class="menu-title" translate="passwordProtectedTaskTitle">Password Protected Task</h1>
        <input type="password" id="inputPasswordUser" placeholder="Enter Password" translate="inputPassword">
        <div id="buttonsContainer">
            <button id="confirmPassworUserdBtn" translate="confirmPasswordBtn" translate-title="helpConfirmPasswordBtn" title="Verify password and continue.">Confirm</button>
        </div>
        <div id="buttonsContainer">
            <button id="backUserPassword" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
        </div>
    </div>
`;

const vaultSetupMenu = `
<div id="vaultSetupMenu" class="view default">
    <h1 class="menu-title" translate="vaultSetupTitle">Set Up Vault</h1>
    <p class="security-limits-note" translate="securityLimitsNote">
        If you forget your master password, your data cannot be recovered. Local encryption does not protect against malware while the extension is unlocked.
    </p>
    <div>
        <label for="vaultMasterPassword" translate="vaultMasterPasswordLabel">Master password:</label>
        <input type="password" id="vaultMasterPassword" translate="vaultMasterPasswordPlaceholder" placeholder="At least 8 characters">
    </div>
    <div>
        <label for="vaultMasterPasswordConfirm" translate="vaultMasterPasswordConfirmLabel">Confirm password:</label>
        <input type="password" id="vaultMasterPasswordConfirm" translate="vaultMasterPasswordConfirmPlaceholder" placeholder="Repeat password">
    </div>
    <p id="vaultSetupError" class="error-message" role="alert"></p>
    <div id="buttonsContainer">
        <button id="vaultSetupBtn" translate="vaultSetupBtn">Create Vault</button>
    </div>
    <div class="text-center footer-links">
        <a id="vaultSetupHelpLink" data-help-link class="help-link" href="https://github.com/yordisc/Todo-Recall/blob/main/help/en.md" target="_blank" rel="noopener noreferrer" translate="helpGuideLabel" translate-title="helpGuideTitle" title="Open the ToDo Recall help guide in your current language.">Help Guide</a>
        <a id="vaultSetupDonateLink" class="donate-link" href="./donate.html" target="_blank" rel="noopener noreferrer" translate="donateLabel" translate-title="donateTitle" title="Support ToDo Recall with a voluntary donation via Binance Pay.">Donate (Binance)</a>
    </div>
</div>
`;

const vaultUnlockMenu = `
<div id="vaultUnlockMenu" class="view default">
    <h1 class="menu-title" translate="vaultUnlockTitle">Unlock Vault</h1>
    <p class="security-limits-note" translate="vaultUnlockNote">
        Enter your master password. If you forget it, encrypted data cannot be recovered.
    </p>
    <div>
        <label for="vaultUnlockPassword" translate="vaultMasterPasswordLabel">Master password:</label>
        <input type="password" id="vaultUnlockPassword" translate="passwordPlaceholder" placeholder="Password">
    </div>
    <p id="vaultUnlockError" class="error-message" role="alert"></p>
    <div id="buttonsContainer">
        <button id="vaultUnlockBtn" translate="vaultUnlockBtn">Unlock</button>
    </div>
    <div class="text-center footer-links">
        <a id="vaultUnlockHelpLink" data-help-link class="help-link" href="https://github.com/yordisc/Todo-Recall/blob/main/help/en.md" target="_blank" rel="noopener noreferrer" translate="helpGuideLabel" translate-title="helpGuideTitle" title="Open the ToDo Recall help guide in your current language.">Help Guide</a>
        <a id="vaultUnlockDonateLink" class="donate-link" href="./donate.html" target="_blank" rel="noopener noreferrer" translate="donateLabel" translate-title="donateTitle" title="Support ToDo Recall with a voluntary donation via Binance Pay.">Donate (Binance)</a>
    </div>
</div>
`;

export { registerUserMenu, loginUserMenu, passwordUserMenu, profileUserMenu, vaultSetupMenu, vaultUnlockMenu };