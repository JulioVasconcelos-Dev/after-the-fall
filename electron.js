const { BrowserWindow, app } = require("electron");
const path = require("path");

function createWindow() {

    console.log("Criando janela...");

    const win = new BrowserWindow({
        width: 1280,
        height: 720,
        autoHideMenuBar: true,
        icon: path.join(__dirname, "assets", "icon.ico")
    });

    win.loadFile(path.join(__dirname, "html", "Pg_inicial.html"));

    win.webContents.openDevTools();

    win.webContents.on("did-fail-load", (event, code, desc) => {
        console.log("Erro ao carregar:", code, desc);
    });
}

app.whenReady().then(() => {
    console.log("Electron pronto");
    createWindow();
});

app.on("window-all-closed", () => {
    app.quit();
});