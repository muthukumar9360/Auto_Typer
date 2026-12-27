const { app, BrowserWindow, ipcMain, globalShortcut } = require('electron');
const path = require('path');
const { exec } = require('child_process');
const isDev = !app.isPackaged;

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 720,
    height: 560,
    minWidth: 520,
    minHeight: 420,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    title: 'Ultimate Auto Typer',
    autoHideMenuBar: true
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Register single global hotkey: F9
  const regF9 = globalShortcut.register('F9', () => {
    console.log('Main: Global Hotkey F9 triggered');
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('hotkey-start');
    }
  });
  console.log(`Main: F9 Registration status: ${regF9 ? 'SUCCESS' : 'FAILED'}`);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// Auto Typer Logic
let activeProcess = null;
let shouldStop = false;

async function sleepCancellable(ms) {
  if (ms <= 0) return;
  const chunk = 100;
  let elapsed = 0;
  while (elapsed < ms) {
    if (shouldStop) {
      throw new Error('Cancelled');
    }
    await new Promise(resolve => setTimeout(resolve, Math.min(chunk, ms - elapsed)));
    elapsed += chunk;
  }
}

/**
 * Escapes a single character for Windows Forms SendKeys.
 * @param {string} char
 * @returns {string}
 */
function escapeSendKeysChar(char) {
  if ('+^%~()[]{}'.includes(char)) {
    return `{${char}}`;
  }
  return char;
}

/**
 * Converts code text into a sequence of SendKeys tokens.
 * After each {ENTER}, clears any editor auto-indentation deterministically
 * (using 0 + Shift+Home + Shift+Home + Backspace) and types the exact
 * leading indentation from the source line. This prevents misalignment in
 * Python (e.g. after return True / return False) and bracketed languages.
 * @param {string} text
 * @returns {string[]}
 */
function getTokens(text) {
  const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalizedText.split('\n');
  const tokens = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (i > 0) {
      tokens.push('{ENTER}');
      // Deterministically clear any auto-indent inserted by the target editor:
      // Typing '0' guarantees non-empty content before cursor; pressing Shift+Home
      // twice handles both plain editors and smart-home IDEs (VS Code/Monaco/CodeMirror).
      tokens.push('0');
      tokens.push('+{HOME}');
      tokens.push('+{HOME}');
      tokens.push('{BACKSPACE}');
    }

    if (line.trim() === '') {
      continue;
    }

    // Measure leading indentation (convert tabs to 4 spaces so {TAB} never triggers autocomplete/focus change)
    let textStart = 0;
    let indentSpaces = 0;
    while (textStart < line.length && (line[textStart] === ' ' || line[textStart] === '\t')) {
      indentSpaces += line[textStart] === '\t' ? 4 : 1;
      textStart++;
    }

    for (let s = 0; s < indentSpaces; s++) {
      tokens.push(' ');
    }

    const lineText = line.substring(textStart);
    for (const char of lineText) {
      if (char === '\t') {
        tokens.push(' ', ' ', ' ', ' ');
      } else {
        tokens.push(escapeSendKeysChar(char));
      }
    }
  }

  return tokens;
}

function typeStringPS(text) {
  return new Promise((resolve, reject) => {
    const tokens = getTokens(text);
    if (tokens.length === 0) {
      resolve();
      return;
    }

    const joinedTokens = tokens.join('\n');
    const psCommand = `
      Add-Type -AssemblyName System.Windows.Forms;
      $tokens = $env:TYPER_TOKENS -split '\\r?\\n';
      foreach ($token in $tokens) {
        if ($token -ne '') {
          if ($token -eq '{ENTER}') {
            [System.Windows.Forms.SendKeys]::SendWait('{ENTER}');
            Start-Sleep -Milliseconds 60;
          } elseif ($token -eq '+{HOME}' -or $token -eq '{BACKSPACE}') {
            [System.Windows.Forms.SendKeys]::SendWait($token);
            Start-Sleep -Milliseconds 15;
          } else {
            [System.Windows.Forms.SendKeys]::SendWait($token);
            Start-Sleep -Milliseconds 10;
          }
        }
      }
    `.replace(/\s+/g, ' ').trim();

    activeProcess = exec(`powershell -NoProfile -Command "${psCommand}"`, {
      env: {
        ...process.env,
        TYPER_TOKENS: joinedTokens
      }
    }, (error) => {
      activeProcess = null;
      if (error) reject(error);
      else resolve();
    });
  });
}

ipcMain.handle('start-typing', async (event, text, delaySecs = 0) => {
  if (activeProcess) {
    return { success: false, error: 'Already typing' };
  }
  shouldStop = false;
  try {
    if (delaySecs > 0) {
      await sleepCancellable(delaySecs * 1000);
    }
    if (!shouldStop) {
      await typeStringPS(text);
    }
    return { success: !shouldStop, cancelled: shouldStop };
  } catch (error) {
    if (error.message === 'Cancelled' || shouldStop) {
      return { success: false, cancelled: true };
    }
    console.error('Typing error:', error);
    return { success: false, error: error.message };
  } finally {
    activeProcess = null;
  }
});

ipcMain.handle('stop-typing', async () => {
  shouldStop = true;
  if (activeProcess) {
    try {
      exec(`taskkill /pid ${activeProcess.pid} /T /F`, (err) => {
        if (err) console.error('taskkill error:', err);
      });
    } catch (e) {
      console.error('Stop error:', e);
    }
    activeProcess = null;
  }
  return { success: true };
});
