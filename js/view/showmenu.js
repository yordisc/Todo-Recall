// view/showmenu.js
import { mainMenu, editMenu, optionsMenu, archiveMenu, trashMenu, viewTaskMenu, passwordMenu } from "./taskmenu.js";
import { registerUserMenu, loginUserMenu, profileUserMenu, passwordUserMenu, vaultSetupMenu, vaultUnlockMenu } from "./usermenu.js";
import { buttonUserProfile } from '../controller/userprofile.js';

const app = document.getElementById('app');
app.innerHTML = `
${vaultSetupMenu}
${vaultUnlockMenu}
${mainMenu}
${editMenu}
${optionsMenu}
${archiveMenu}
${trashMenu}
${viewTaskMenu}
${passwordMenu}
${passwordUserMenu}
${registerUserMenu}
${loginUserMenu}
${profileUserMenu}
`;

const PUBLIC_MENUS = ['vaultSetupMenu', 'vaultUnlockMenu', 'registerUserMenu', 'loginUserMenu'];

// Show menu by ID
function showMenu(menuId) {
    if (!PUBLIC_MENUS.includes(menuId)) {
        buttonUserProfile();
    }

    document.querySelectorAll('.view').forEach(menu => menu.classList.remove('active'));

    const menuToShow = document.getElementById(menuId);
    if (menuToShow) {
        menuToShow.classList.add('active');
    } else {
        console.error('Menu not found:', menuId);
    }
}

export { showMenu };
