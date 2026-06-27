const { BrowserWindow, app, ipcMain } = require("electron");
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
        icon: path.join(__dirname, "assets", "icon.ico")
    });

    mainWindow.setFullScreen(true);

    mainWindow.loadFile(path.join(__dirname, "html", "Pg_inicial.html"));

    mainWindow.webContents.openDevTools();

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

app.whenReady().then(() => {
    console.log("Electron pronto");
    createWindow();
});

app.on("window-all-closed", () => {
    app.quit();
});
