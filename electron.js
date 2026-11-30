const { BrowserWindow, app, ipcMain, session } = require("electron");
const path = require("path");

let mainWindow = null;

function createWindow() {

    console.log("Criando janela...");

    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        minWidth: 640,
        minHeight: 360,
        autoHideMenuBar: true,
        icon: path.join(__dirname, "assets", "icon.ico"),
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.setFullScreen(true);

    mainWindow.loadFile(path.join(__dirname, "html", "Pg_inicial.html"));

    mainWindow.webContents.on("did-finish-load", async () => {
        try {
            const raw = await mainWindow.webContents.executeJavaScript('localStorage.getItem("atf_settings")');
            let data = {};
            if (raw) {
                try { data = JSON.parse(raw) || {}; } catch (e) { data = {}; }
            }
            const querTelaCheia = data.fullscreen !== false;
            if (mainWindow.isFullScreen() !== querTelaCheia) {
                mainWindow.setFullScreen(querTelaCheia);
            }
        } catch (e) {}
    });

    mainWindow.webContents.on("did-fail-load", (event, code, desc) => {
        console.log("Erro ao carregar:", code, desc);
    });

    mainWindow.on("enter-full-screen", () => {
        mainWindow.webContents.send("fullscreen-change", true);
    });

    mainWindow.on("leave-full-screen", () => {
        mainWindow.webContents.send("fullscreen-change", false);
    });
}

ipcMain.on("toggle-fullscreen", () => {
    if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
});

ipcMain.on("set-fullscreen", (event, enabled) => {
    if (mainWindow) {
        mainWindow.setFullScreen(!!enabled);
    }
});

ipcMain.on("close-app", () => {
    if (mainWindow) {
        mainWindow.close();
    }
});

async function limparServiceWorkersLocais() {
    // O service worker é só da PWA. No file:// ele intercepta a navegação e
    // quebra o Electron com ERR_FAILED, então remove registros antigos.
    try {
        await session.defaultSession.clearStorageData({ storages: ["serviceworkers"] });
    } catch (e) {}
}

if (!app.requestSingleInstanceLock()) {
    app.quit();
} else {
    app.on("second-instance", () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
    });

    app.whenReady().then(async () => {
        console.log("Electron pronto");
        await limparServiceWorkersLocais();
        createWindow();
    });
}

app.on("window-all-closed", () => {
    app.quit();
});
