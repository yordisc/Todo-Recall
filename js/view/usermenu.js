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
        <button id="backRegisterBtn" translate="backBtn">Back</button>
        <button id="registerBtn" translate="registerBtn">Register</button>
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
        <button id="backLoginBtn" translate="backBtn">Back</button>
        <button id="loginBtn" translate="login">Login</button>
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
            <button id="backProfileBtn" translate="backBtn">Back</button>
            <button id="resetDefaultBtn" translate="resetDefaultBtn">Reset to Default</button>
    </div>
</div>
`;

const passwordUserMenu = `
    <div id="passwordUserMenu" class="view default">
        <h1 class="menu-title" translate="passwordProtectedTaskTitle">Password Protected Task</h1>
        <input type="password" id="inputPasswordUser" placeholder="Enter Password" translate="inputPassword">
        <div id="buttonsContainer">
            <button id="confirmPassworUserdBtn" translate="confirmPasswordBtn">Confirm</button>
        </div>
        <div id="buttonsContainer">
            <button id="backUserPassword" translate="backBtn">Back</button>
        </div>
    </div>
`;

const vaultSetupMenu = `
<div id="vaultSetupMenu" class="view default">
    <h1 class="menu-title">Configurar bóveda</h1>
    <p class="security-limits-note">
        Crea una contraseña maestra para cifrar tus tareas localmente.
        Si la olvidas, tus datos no se pueden recuperar. El cifrado no protege frente a un equipo con malware mientras la extensión está desbloqueada.
    </p>
    <div>
        <label for="vaultMasterPassword">Contraseña maestra:</label>
        <input type="password" id="vaultMasterPassword" placeholder="Mínimo 8 caracteres">
    </div>
    <div>
        <label for="vaultMasterPasswordConfirm">Confirmar contraseña:</label>
        <input type="password" id="vaultMasterPasswordConfirm" placeholder="Repite la contraseña">
    </div>
    <p id="vaultSetupError" class="error-message" role="alert"></p>
    <div id="buttonsContainer">
        <button id="vaultSetupBtn">Crear bóveda</button>
    </div>
</div>
`;

const vaultUnlockMenu = `
<div id="vaultUnlockMenu" class="view default">
    <h1 class="menu-title">Desbloquear bóveda</h1>
    <p class="security-limits-note">
        Introduce tu contraseña maestra. Si la olvidas, los datos cifrados no se pueden recuperar.
    </p>
    <div>
        <label for="vaultUnlockPassword">Contraseña maestra:</label>
        <input type="password" id="vaultUnlockPassword" placeholder="Contraseña maestra">
    </div>
    <p id="vaultUnlockError" class="error-message" role="alert"></p>
    <div id="buttonsContainer">
        <button id="vaultUnlockBtn">Desbloquear</button>
    </div>
</div>
`;

export { registerUserMenu, loginUserMenu, passwordUserMenu, profileUserMenu, vaultSetupMenu, vaultUnlockMenu };