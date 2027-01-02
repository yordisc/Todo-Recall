// HTML menu templates (view/taskmenu.js)
const mainMenu = `
<div id="mainMenu" class="view active default">
    <h1 id="mainMenuTitle" class="menu-title" translate="mainMenuTitle">Main Menu</h1>
    <div id="buttonsContainer">
        <button id="searchBtn" translate="searchBtn" translate-title="helpSearchBtn" title="Filter tasks by title or description (Ctrl+Space).">🔍</button>
        <button id="quickTabTaskBtn" translate-title="helpQuickTabTaskBtn" title="Create a task pre-filled from the active tab (Ctrl+Shift+Y).">📎</button>
        <button id="archiveBtn" translate="archiveBtn" translate-title="helpArchiveBtn" title="View your archived tasks (Ctrl+A).">📂</button>
        <button id="trashBtn" translate="trashBtn" translate-title="helpTrashBtn" title="View tasks moved to trash (Ctrl+R).">🗑️</button>
        <button id="settingsBtn" translate="settingsBtn" translate-title="helpSettingsBtn" title="Open color, language, dark mode, auto-lock, and CSV options (Ctrl+S).">⚙️</button>
    </div>
    <input type="text" id="searchBar" class="hidden" translate="searchBar" placeholder="Search tasks...">
    <div id="Container">
        <div id="taskListContainer">
            <ul id="taskList"></ul>
        </div>
    </div>
    <div id="addTaskContainer">
        <button id="addTaskBtn" translate="addTaskBtn" translate-title="helpAddTaskBtn" title="Create a new task (Ctrl+N).">+</button>
    </div>
    <div class="text-center footer-links">
        <a id="mainDonateLink" class="donate-link" href="./donate.html" target="_blank" rel="noopener noreferrer" translate="donateLabel" translate-title="donateTitle" title="Support ToDo Recall with a voluntary donation via Binance Pay.">Donate (Binance)</a>
    </div>
</div>
`;

const editMenu = `
<div id="editMenu" class="view default">
    <h1 class="menu-title" translate="editTaskTitle">Edit Task</h1>
    <div>
        <div>
            <input type="text" id="taskTitle" placeholder="Title" translate="titlePlaceholder">
        </div>
        <div>
            <textarea id="taskDesc" placeholder="Description" translate="description"></textarea>
        </div>
        <div>
            <label translate="tabAselectAction" for="tabAction">Select Action:</label>
            <select id="tabAction" translate="selectAction" translate-title="helpTabAction" title="Choose whether the alarm only notifies, opens a link, or closes matching tabs.">
                <option value="none" translate="noneAction">Select Action</option>
                <option value="openLink" translate="openLink">Open Link</option>
                <option value="closeTab" translate="closeTab">Close Tab</option>
            </select>
            <small class="help-hint" translate="helpTabAction">Choose whether the alarm only notifies, opens a link, or closes matching tabs.</small>
        </div>
    </div>
    <div class="column1">
        <label translate-title="helpAddUrl" title="Attach a web address to open or close when the reminder fires.">
            <input type="checkbox" id="addUrlCheckbox">
            <span translate="addUrl">Add URL</span>
        </label>
        <small class="help-hint" translate="helpAddUrl">Attach a web address to open or close when the reminder fires.</small>
        <input type="text" id="taskUrl" class="hidden" placeholder="URL" translate="urlPlaceholder">
        <div id="bookmarkSuggestions" class="suggestions-dropdown"></div>
        <div id="buttonsHorizon">
            <button id="getUrlBtn" class="hidden" translate="getUrlBtn" translate-title="helpGetUrlBtn" title="Copy the URL from the currently active browser tab.">Get URL from Active Tab</button>
            <button id="clearUrlBtn" class="hidden" translate="trashBtn" translate-title="helpClearUrlBtn" title="Clear the URL field and hide bookmark suggestions.">🗑️</button>
        </div>
        <label translate-title="helpAddTimer" title="Schedule a reminder notification for this task.">
            <input type="checkbox" id="addTimer">
            <span translate="addTimer">Add Timer</span>
        </label>
        <small class="help-hint" translate="helpAddTimer">Schedule a reminder notification for this task.</small>
        <div id="timerOptions" class="hidden">
            <div class="column1">
                <label translate-title="helpSingleTimer" title="Triggers once at the selected date and time.">
                    <input type="checkbox" id="singleTimer" translate="singleTimer">
                    <span translate="singleTimer">Single Timer</span>
                </label>
                <small class="help-hint" translate="helpSingleTimer">Triggers once at the selected date and time.</small>
                <label translate-title="helpDailyTimer" title="Repeats every day at the selected time.">
                    <input type="checkbox" id="dailyTimer" translate="dailyTimer">
                    <span translate="dailyTimer">Constant Timer - Daily</span>
                </label>
                <small class="help-hint" translate="helpDailyTimer">Repeats every day at the selected time.</small>
            </div>
            <div>
                <input type="text" translate="timerPlaceholder" id="timerInput" class="hidden" placeholder="Timer">
            </div>
            <div>
                <div id="destruction" class="hidden">
                    <label translate-title="helpSelfDestruction" title="Automatically deletes the task after the alarm runs.">
                        <input type="checkbox" id="selfDestruction">
                        <span translate="selfDestruction">Self destruction</span>
                    </label>
                    <small class="help-hint" translate="helpSelfDestruction">Automatically deletes the task after the alarm runs.</small>
                </div>
                <div id="pomodoro" class="hidden">
                    <label translate-title="helpPomodoro" title="Repeats every set number of minutes as a focus timer.">
                        <input type="checkbox" id="pomodorocheck" translate="pomodoro">
                        <span translate="pomodoro">Pomodoro</span>
                    </label>
                    <small class="help-hint" translate="helpPomodoro">Repeats every set number of minutes as a focus timer.</small>
                </div>
            </div>
        </div>
        <div>
            <label translate-title="helpAddPassword" title="Require an extra password to view, edit, or trash this task.">
                <input type="checkbox" id="addPasswordCheckbox">
                <span translate="addPassword">Add Password</span>
            </label>
            <small class="help-hint" translate="helpAddPassword">Require an extra password to view, edit, or trash this task.</small>
            <input type="password" id="taskPassword" class="hidden" placeholder="Password" translate="taskPassword">
        </div>
    </div>
    <div>
        <label for="taskColor" translate="taskColorLabel">Task Color:</label>
        <select id="taskColor" translate="taskColor" translate-title="helpTaskColor" title="Highlight this task with a color tag in the list.">
        </select>
        <small class="help-hint" translate="helpTaskColor">Highlight this task with a color tag in the list.</small>
    </div>
    <div id="buttonsContainer">
        <button id="backedit" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
        <button id="saveBtn" translate="saveBtn" translate-title="helpSaveBtn" title="Save the task and update its alarm.">Save</button>
    </div>
</div>
`;

const optionsMenu = `
<div id="optionsMenu" class="view default">
    <h1 class="menu-title" translate="optionsTitle">Options</h1>
    <label for="menuColor" translate="menuColorLabel">Menu Color:</label>
    <select id="menuColor" translate="menuColor" translate-title="helpMenuColor" title="Change the background color theme of menus.">
    </select>
    <label for="languageSelect" translate="languageSelect">Select Language:</label>
    <select id="languageSelect" translate="languageSelect" translate-title="helpLanguageSelect" title="Change the extension interface language.">
    </select>
    <label for="darkModeToggle" translate-title="helpDarkMode" title="Switch between light and dark appearance.">
        <input type="checkbox" id="darkModeToggle">
        <span translate="darkModeLabel">Dark mode</span>
    </label>
    <small class="help-hint" translate="helpDarkMode">Switch between light and dark appearance.</small>
    <label for="autoLockMinutesInput" translate="autoLockLabel">Auto-lock (minutes):</label>
    <input type="number" id="autoLockMinutesInput" min="1" max="1440" step="1" value="15" translate-title="helpAutoLock" title="Minutes of inactivity before the vault locks automatically (1–1440).">
    <small class="help-hint" translate="helpAutoLock">Minutes of inactivity before the vault locks automatically (1–1440).</small>
    <div id="buttonsContainer">
        <button id="profileUserBtn" translate="profileUser" translate-title="helpProfileUserBtn" title="Manage your local profile and view task statistics.">profile</button>
        <button id="lockVaultBtn" translate="lockVaultBtn" translate-title="helpLockVaultBtn" title="Lock the vault now and clear the key from session memory.">Lock</button>
    </div>
    <div id="buttonsContainer">
        <button id="importCsvBtn" translate="importCsvBtn" translate-title="helpImportCsvBtn" title="Import tasks from a validated CSV file.">Import CSV</button>
        <button id="exportCsvBtn" translate="exportCsvBtn" translate-title="helpExportCsvBtn" title="Export tasks to an unencrypted CSV file.">Export CSV</button>
    </div>
    <p class="security-limits-note" translate="securityLimitsNote">
        If you forget your master password, your data cannot be recovered. Local encryption does not protect against malware while the extension is unlocked.
    </p>
    <div id="buttonsContainer">
        <button id="backoption" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
    </div>
    <div class="text-center footer-links">
        <a id="helpLink" data-help-link class="help-link" href="https://github.com/yordisc/Todo-Recall/blob/main/help/en.md" target="_blank" rel="noopener noreferrer" translate="helpGuideLabel" translate-title="helpGuideTitle" title="Open the ToDo Recall help guide in your current language.">Help Guide</a>
        <a id="optionsDonateLink" class="donate-link" href="./donate.html" target="_blank" rel="noopener noreferrer" translate="donateLabel" translate-title="donateTitle" title="Support ToDo Recall with a voluntary donation via Binance Pay.">Donate (Binance)</a>
    </div>
    <div class="text-center">
        <a href="https://www.linkedin.com/in/yordiscujar/" target="_blank" rel="noopener noreferrer"><strong><em>Yordis E. Cujar M.</em></strong></a>
    </div>
</div>
`;

const archiveMenu = `
    <div id="archiveMenu" class="view default">
        <h1 class="menu-title" translate="archiveTitle">Archived Tasks</h1>
        <div id="Container">
            <div id="archivedTasksContainer">
                <ul id="archivedTasks"></ul>
            </div>
        </div>
        <div id="buttonsContainer">
            <button id="backarchive" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
        </div>
    </div>
`;

const trashMenu = `
    <div id="trashMenu" class="view default">
        <h1 class="menu-title" translate="trashTitle">Trash</h1>
        <div id="trashTasksContainer">
            <ul id="trashTasks"></ul>
        </div>
        <div id="buttonsContainer">
            <button id="restoreAllBtn" translate="restoreAllBtn" translate-title="helpRestoreAllBtn" title="Restore all tasks from trash to the main list.">Restore All</button>
            <button id="deleteAllBtn" translate="deleteAllBtn" translate-title="helpDeleteAllBtn" title="Permanently delete all tasks in trash.">Delete All</button>
        </div>
        <div id="Container">
            <div id="buttonsContainer">
                <button translate="backBtn" id="backtrash" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
            </div>
        </div>
    </div>
`;

const viewTaskMenu = `
    <div id="viewTaskMenu" class="view default">
        <h1 class="menu-title" translate="viewTaskTitle">View Task</h1>
        <div id="viewTaskContent"></div>
        <button id="backview" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
    </div>
`;

const passwordMenu = `
    <div id="passwordMenu" class="view default">
        <h1 class="menu-title" translate="passwordProtectedTaskTitle">Password Protected Task</h1>
        <input type="password" id="inputPassword" placeholder="Enter Password" translate="inputPassword">
        <div>
            <button id="togglePasswordBtn" translate="togglePasswordBtn" translate-title="helpTogglePasswordBtn" title="Show or hide the entered password.">Show/Hide Password</button>
            <button id="confirmPasswordBtn" translate="confirmPasswordBtn" translate-title="helpConfirmPasswordBtn" title="Verify password and continue.">Confirm</button>
        </div>
        <div>
            <button id="backpassword" translate="backBtn" translate-title="helpBackBtn" title="Go back without saving changes.">Back</button>
        </div>
    </div>
`;

export { mainMenu, editMenu, optionsMenu, archiveMenu, trashMenu, viewTaskMenu, passwordMenu };