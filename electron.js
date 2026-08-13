const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const waitOn = require("wait-on");

let mainWindow;
let serverProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
  });

  mainWindow.loadFile(
  path.join(__dirname, "placewise-frontend/dist/index.html")
);
  mainWindow.webContents.openDevTools();
}

app.whenReady().then(async () => {
  serverProcess = spawn("node", ["placewise-backend/server.js"], {
    shell: true
  });

   serverProcess.stdout.on("data", (data) => {
    console.log(`SERVER: ${data}`);
  });

  serverProcess.stderr.on("data", (data) => {
    console.error(`ERROR: ${data}`);
  });
  
  await waitOn({
  resources: ["http://localhost:5000"],
  timeout: 10000 // 10 seconds max
});
  createWindow();
});

app.on("window-all-closed", () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== "darwin") app.quit();
});