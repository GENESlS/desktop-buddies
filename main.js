const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

let overlayWindow = null;
let tray = null;
let cursorTimer = null;
let winWatcher = null;
let lastWindowKey = '';

let currentState = {
  avatar: 'sprout',
  muted: false,
  roaming: true,
  chatter: true,
};

// Simple single-instance guard so users don't accidentally spawn 5 pets
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (overlayWindow) {
      overlayWindow.webContents.send('tray:action', { type: 'greet' });
    }
  });
}

function createTrayIcon() {
  // 16x16 cute green sprout dot with dark outline as an embedded SVG -> nativeImage
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <circle cx="16" cy="18" r="10" fill="#4cba75" stroke="#29243f" stroke-width="2.5"/>
    <ellipse cx="12" cy="8" rx="5" ry="3.2" transform="rotate(-25 12 8)" fill="#92db49" stroke="#29243f" stroke-width="1.8"/>
    <ellipse cx="20" cy="8" rx="5" ry="3.2" transform="rotate(25 20 8)" fill="#caff85" stroke="#29243f" stroke-width="1.8"/>
    <circle cx="12.5" cy="17.5" r="1.8" fill="#20222c"/>
    <circle cx="19.5" cy="17.5" r="1.8" fill="#20222c"/>
    <path d="M13 22 Q16 24.5 19 22" fill="none" stroke="#20222c" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return nativeImage.createFromDataURL(dataUrl).resize({ width: 16, height: 16 });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const send = (action) => () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.webContents.send('tray:action', action);
    }
  };

  const menu = Menu.buildFromTemplate([
    { label: 'Desktop Buddies', enabled: false },
    { type: 'separator' },
    {
      label: 'Avatar',
      submenu: [
        {
          label: 'Sprout (Potted Buddy)',
          type: 'radio',
          checked: currentState.avatar === 'sprout',
          click: send({ type: 'avatar', value: 'sprout' }),
        },
        {
          label: 'Wisp (Nightcap Spirit)',
          type: 'radio',
          checked: currentState.avatar === 'wisp',
          click: send({ type: 'avatar', value: 'wisp' }),
        },
      ],
    },
    {
      label: 'Play Animation',
      submenu: [
        { label: 'Idle', click: send({ type: 'anim', value: 'Idle' }) },
        { label: 'Wave', click: send({ type: 'anim', value: 'Wave' }) },
        { label: 'Dance', click: send({ type: 'anim', value: 'Dance' }) },
        {
          label: currentState.avatar === 'sprout' ? 'March' : 'Cheer',
          click: send({ type: 'anim', value: currentState.avatar === 'sprout' ? 'March' : 'Cheer' }),
        },
        { label: 'Talk', click: send({ type: 'anim', value: 'Talk' }) },
      ],
    },
    { label: 'Mini-Games...', click: send({ type: 'minigames' }) },
    { label: 'Tell a Fortune', click: send({ type: 'fortune' }) },
    { type: 'separator' },
    {
      label: 'Auto-Roaming',
      type: 'checkbox',
      checked: currentState.roaming,
      click: send({ type: 'toggleRoaming' }),
    },
    {
      label: 'Chat Bubbles',
      type: 'checkbox',
      checked: currentState.chatter,
      click: send({ type: 'toggleChatter' }),
    },
    {
      label: 'Sound Effects',
      type: 'checkbox',
      checked: !currentState.muted,
      click: send({ type: 'toggleMute' }),
    },
    { type: 'separator' },
    { label: 'Bring Buddy to Center', click: send({ type: 'resetPos' }) },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

function createOverlayWindow() {
  const display = screen.getPrimaryDisplay();
  const wa = display.workArea;

  overlayWindow = new BrowserWindow({
    x: wa.x,
    y: wa.y,
    width: wa.width,
    height: wa.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    focusable: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Stay above normal windows (classic desktop pet behavior)
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });

  overlayWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });

  // Track real global cursor position so the avatar reacts to mouse proximity
  cursorTimer = setInterval(() => {
    if (!overlayWindow || overlayWindow.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    const bounds = overlayWindow.getBounds();
    overlayWindow.webContents.send('desktop:cursor', {
      x: pt.x - bounds.x,
      y: pt.y - bounds.y,
      screenX: pt.x,
      screenY: pt.y,
    });
  }, 33);

  screen.on('display-metrics-changed', () => {
    if (!overlayWindow || overlayWindow.isDestroyed()) return;
    const newWa = screen.getPrimaryDisplay().workArea;
    overlayWindow.setBounds(newWa);
    overlayWindow.webContents.send('desktop:bounds', newWa);
  });
}

// Lightweight Windows foreground-window watcher (detects real window openings/switches)
function startWindowWatcher() {
  if (process.platform !== 'win32') return;

  const psScript = `
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class WinProbe {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
}
"@
$sb = New-Object System.Text.StringBuilder 512
while ($true) {
  $h = [WinProbe]::GetForegroundWindow()
  if ($h -ne [IntPtr]::Zero) {
    $len = [WinProbe]::GetWindowText($h, $sb, 512)
    $title = $sb.ToString()
    $rect = New-Object WinProbe+RECT
    [WinProbe]::GetWindowRect($h, [ref]$rect) | Out-Null
    $procId = 0
    [WinProbe]::GetWindowThreadProcessId($h, [ref]$procId) | Out-Null
    if ($title.Length -gt 0 -and $procId -ne $PID) {
      $obj = @{
        hwnd = $h.ToInt64()
        title = $title
        left = $rect.Left
        top = $rect.Top
        right = $rect.Right
        bottom = $rect.Bottom
      } | ConvertTo-Json -Compress
      Write-Output $obj
    }
  }
  Start-Sleep -Milliseconds 900
}
`.trim();

  try {
    winWatcher = spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psScript], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    });

    let buffer = '';
    winWatcher.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const info = JSON.parse(trimmed);
          const lower = (info.title || '').toLowerCase();
          // Ignore our own overlay / shell noise
          if (!info.title || lower === 'desktop buddies' || lower === 'program manager') continue;
          const key = `${info.hwnd}:${info.title}`;
          if (key === lastWindowKey) continue;
          lastWindowKey = key;

          if (overlayWindow && !overlayWindow.isDestroyed()) {
            const bounds = overlayWindow.getBounds();
            overlayWindow.webContents.send('desktop:window-opened', {
              hwnd: info.hwnd,
              title: info.title,
              left: info.left - bounds.x,
              top: info.top - bounds.y,
              right: info.right - bounds.x,
              bottom: info.bottom - bounds.y,
            });
          }
        } catch (_) {}
      }
    });

    winWatcher.on('error', () => {
      winWatcher = null;
    });
  } catch (_) {
    winWatcher = null;
  }
}

ipcMain.on('pet:ignore-mouse', (_, ignore) => {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  overlayWindow.setIgnoreMouseEvents(!!ignore, { forward: true });
});

ipcMain.on('pet:sync-state', (_, nextState) => {
  if (!nextState) return;
  currentState = { ...currentState, ...nextState };
  rebuildTrayMenu();
});

app.whenReady().then(() => {
  createOverlayWindow();
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Desktop Buddies (Right-click for menu)');
  tray.on('double-click', () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.webContents.send('tray:action', { type: 'minigames' });
    }
  });
  rebuildTrayMenu();
  startWindowWatcher();
});

app.on('before-quit', () => {
  if (cursorTimer) clearInterval(cursorTimer);
  if (winWatcher) {
    try { winWatcher.kill(); } catch (_) {}
    winWatcher = null;
  }
});

app.on('window-all-closed', () => {
  app.quit();
});
