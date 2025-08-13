const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const net = require('net');
const fs = require('fs');

// Keep a global reference of the window object
let mainWindow;
let serverProcess;
let serverPort;

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // Someone tried to run a second instance, focus our window instead
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// Find available port in range
function findAvailablePort(startPort = 5123, endPort = 5199) {
  return new Promise((resolve, reject) => {
    const tryPort = (port) => {
      if (port > endPort) {
        reject(new Error('No available ports in range'));
        return;
      }

      const server = net.createServer();
      server.listen(port, '127.0.0.1', () => {
        server.once('close', () => resolve(port));
        server.close();
      });
      
      server.on('error', () => tryPort(port + 1));
    };

    tryPort(startPort);
  });
}

// Start Next.js server
async function startServer() {
  try {
    serverPort = await findAvailablePort();
    
    const serverPath = path.join(__dirname, '../.next/standalone/server.js');
    const publicPath = path.join(__dirname, '../public');
    const staticPath = path.join(__dirname, '../.next/static');
    
    // Check if server file exists
    if (!fs.existsSync(serverPath)) {
      throw new Error('Server file not found. Please run "npm run build" first.');
    }

    serverProcess = spawn('node', [serverPath], {
      env: {
        ...process.env,
        PORT: serverPort.toString(),
        HOSTNAME: '127.0.0.1',
        NODE_ENV: 'production'
      },
      stdio: 'pipe'
    });

    serverProcess.stdout.on('data', (data) => {
      console.log(`Server: ${data}`);
    });

    serverProcess.stderr.on('data', (data) => {
      console.error(`Server Error: ${data}`);
    });

    serverProcess.on('close', (code) => {
      console.log(`Server process exited with code ${code}`);
    });

    // Wait for server to start
    await new Promise((resolve, reject) => {
      const checkServer = () => {
        const client = net.createConnection(serverPort, '127.0.0.1');
        client.on('connect', () => {
          client.end();
          resolve();
        });
        client.on('error', () => {
          setTimeout(() => checkServer(), 100);
        });
      };
      
      setTimeout(checkServer, 1000);
      setTimeout(() => reject(new Error('Server start timeout')), 10000);
    });

    console.log(`Server started on port ${serverPort}`);
    return `http://127.0.0.1:${serverPort}`;
  } catch (error) {
    console.error('Failed to start server:', error);
    throw error;
  }
}

// Create main window
async function createWindow() {
  try {
    const serverUrl = await startServer();

    // Create the browser window
    mainWindow = new BrowserWindow({
      width: 1600,
      height: 900,
      minWidth: 1200,
      minHeight: 700,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
        sandbox: true
      },
      icon: path.join(__dirname, '../public/icon.png'),
      show: false,
      titleBarStyle: 'default'
    });

    // Load the app
    await mainWindow.loadURL(serverUrl);

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://127.0.0.1:' + serverPort)) {
        return { action: 'allow' };
      } else {
        shell.openExternal(url);
        return { action: 'deny' };
      }
    });

    // Prevent navigation away from localhost
    mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
      const parsedUrl = new URL(navigationUrl);
      if (parsedUrl.hostname !== '127.0.0.1' || parsedUrl.port !== serverPort.toString()) {
        event.preventDefault();
        shell.openExternal(navigationUrl);
      }
    });

    // Handle window closed
    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    // Save window state
    mainWindow.on('close', () => {
      // Save window bounds for next startup
      const bounds = mainWindow.getBounds();
      // TODO: Save to user data
    });

  } catch (error) {
    console.error('Failed to create window:', error);
    app.quit();
  }
}

// App event handlers
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});