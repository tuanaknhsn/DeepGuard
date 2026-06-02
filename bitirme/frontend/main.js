const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn, exec } = require('child_process');
const fs = require('fs');

let mainWindow = null;
let backendProcess = null;

// Detect whether we're running in a packaged (production) build or dev mode
const isPacked = app.isPackaged;

function startBackend() {
  let cmd, args, cwd;

  if (isPacked) {
    // ── PRODUCTION MODE ──────────────────────────────────────────────────────
    // electron-builder copies our PyInstaller dist folder into extraResources.
    // process.resourcesPath  →  e.g. C:\...\DeepGuard\resources
    const backendExe = path.join(
      process.resourcesPath,
      'deepguard_backend',
      'deepguard_backend.exe'
    );

    if (!fs.existsSync(backendExe)) {
      console.error(`[Backend] .exe not found at: ${backendExe}`);
      return;
    }

    // The PyInstaller bundle's working directory (where uploads/ and the DB live)
    cwd = path.join(process.resourcesPath, 'deepguard_backend');
    cmd = backendExe;
    args = [];          // The .exe already embeds uvicorn startup logic
  } else {
    // ── DEVELOPMENT MODE ─────────────────────────────────────────────────────
    const backendDir = path.join(__dirname, '..', 'backend');
    const venvPython = path.join(backendDir, 'venv', 'Scripts', 'python.exe');

    cwd = backendDir;
    cmd = fs.existsSync(venvPython) ? venvPython : 'python';
    args = ['-m', 'uvicorn', 'main:app', '--port', '8000'];
  }

  console.log(`[Backend] Starting: ${cmd} ${args.join(' ')}`);
  console.log(`[Backend] CWD: ${cwd}`);

  backendProcess = spawn(cmd, args, {
    cwd,
    // Don't use shell:true in production – the exe is self-contained
    shell: !isPacked,
    // Keep stderr/stdout piped so we can log them
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  backendProcess.stdout.on('data', (d) => console.log(`[Backend]: ${d}`));
  backendProcess.stderr.on('data', (d) => console.error(`[Backend Error]: ${d}`));

  backendProcess.on('close', (code) => {
    console.log(`[Backend] exited with code ${code}`);
    backendProcess = null;
  });
}

function killBackend() {
  if (!backendProcess) return;
  console.log('[Backend] Terminating…');
  if (process.platform === 'win32') {
    exec(`taskkill /pid ${backendProcess.pid} /T /F`, (err) => {
      if (err) console.error('[Backend] taskkill failed:', err.message);
    });
  } else {
    backendProcess.kill('SIGTERM');
  }
  backendProcess = null;
}

function createWindow() {
  const iconPath = isPacked
    ? path.join(process.resourcesPath, 'icon.ico')
    : path.join(__dirname, 'public', 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    title: 'DeepGuard',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  // Hide the native menu bar for a modern look
  mainWindow.setMenu(null);

  if (isPacked) {
    // In production, load the built React bundle (index.html)
    mainWindow.loadFile(path.join(__dirname, 'build', 'index.html'));
  } else {
    // In development, load the React dev-server
    mainWindow.loadURL('http://localhost:3000');
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ── App lifecycle ─────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => killBackend());
process.on('exit',  () => killBackend());
process.on('SIGINT', () => { killBackend(); process.exit(0); });
