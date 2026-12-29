'use strict';

const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, screen, shell, clipboard, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const usage = require('./usage.cjs');
const hitTest = require('./hit-test.cjs');
const historyArchive = require('./history.cjs');
const hub = require('./hub.cjs');

const WIN_W = 560;
const WIN_H = 760;
const EDGE_MARGIN = 6;
const HIT_POLL_MS = 25;

let win = null;
let tray = null;
let isQuitting = false;
let boardOpen = false;
let dragOrigin = null;
let saveTimer = null;
let topKeepAliveTimer = null;
let blurTopTimer = null;
let lastIgnoreMouse = null;
let hitRegions = [];
let hitPollTimer = null;
let nativeDialogDepth = 0;

const DEFAULT_PRESET = (usage.readLocalConfig && usage.readLocalConfig().preset) || usage.DEFAULT_PRESET_ID || 'whale-general';
let settings = { muted: false, pinned: true, side: 'right', boardScale: 'normal', preset: DEFAULT_PRESET, customMascot: '', x: null, y: null };

function curSize() {
  return { w: WIN_W, h: WIN_H };
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

/* ------------------------------------------------------------------ */
/* 设置持久化（userData/settings.json）                                 */
/* ------------------------------------------------------------------ */

function settingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function loadSettings() {
  try {
    const parsed = JSON.parse(fs.readFileSync(settingsPath(), 'utf8'));
    if (parsed && typeof parsed === 'object') settings = { ...settings, ...parsed };
  } catch {}
  settings.muted = Boolean(settings.muted);
  settings.pinned = settings.pinned !== false;
  settings.side = settings.side === 'left' ? 'left' : 'right';
  settings.boardScale = settings.boardScale === 'large' ? 'large' : 'normal';
  if (typeof settings.preset !== 'string' || !settings.preset.trim()) settings.preset = DEFAULT_PRESET;
  if (typeof settings.customMascot !== 'string') settings.customMascot = '';
  if (!Number.isFinite(settings.x)) settings.x = null;
  if (!Number.isFinite(settings.y)) settings.y = null;
}

const MIME_BY_EXT = { '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
let mascotDataCache = { path: '', mtimeMs: 0, url: '' };

function resolveMascotSrc(localCfg, personas) {
  const raw = (settings.customMascot && settings.customMascot.trim())
    || (localCfg && typeof localCfg.mascot === 'string' && localCfg.mascot.trim())
    || (personas && typeof personas.mascot === 'string' && personas.mascot.trim())
    || 'assets/DSniang1.png';
  if (!path.isAbsolute(raw)) return raw;
  try {
    const st = fs.statSync(raw);
    if (!st.isFile() || st.size > 8 * 1024 * 1024) return 'assets/DSniang1.png';
    if (mascotDataCache.path === raw && mascotDataCache.mtimeMs === st.mtimeMs && mascotDataCache.url) {
      return mascotDataCache.url;
    }
    const ext = path.extname(raw).toLowerCase();
    const mime = MIME_BY_EXT[ext] || 'image/png';
    const b64 = fs.readFileSync(raw).toString('base64');
    const url = `data:${mime};base64,${b64}`;
    mascotDataCache = { path: raw, mtimeMs: st.mtimeMs, url };
    return url;
  } catch {
    return (personas && personas.mascot) || 'assets/DSniang1.png';
  }
}

function writeSettingsNow() {
  try {
    fs.mkdirSync(path.dirname(settingsPath()), { recursive: true });
    fs.writeFileSync(settingsPath(), JSON.stringify(settings, null, 2));
  } catch {}
}

function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeSettingsNow, 150);
}

function publicSettings() {
  return {
    muted: settings.muted,
    pinned: settings.pinned,
    side: settings.side,
    boardScale: settings.boardScale,
    preset: settings.preset,
  };
}

function pushSettings() {
  if (win && !win.isDestroyed()) win.webContents.send('settings:changed', publicSettings());
}

/* ------------------------------------------------------------------ */
/* 置顶与鼠标穿透统一控制                                             */
/* ------------------------------------------------------------------ */

function applyAlwaysOnTop(pinned, forceRaise = false) {
  if (!win || win.isDestroyed()) return;
  if (nativeDialogDepth > 0) {
    win.setAlwaysOnTop(false);
    return;
  }
  if (pinned) {
    win.setAlwaysOnTop(true, 'screen-saver', 1);
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    if (forceRaise && win.isVisible() && typeof win.moveTop === 'function') {
      win.moveTop();
    }
  } else {
    win.setAlwaysOnTop(false);
  }
}

async function runWithNativeDialog(fn) {
  nativeDialogDepth += 1;
  if (win && !win.isDestroyed()) win.setAlwaysOnTop(false);
  if (win && !win.isDestroyed()) win.webContents.send('dialog:active', true);
  try {
    return await fn();
  } finally {
    nativeDialogDepth = Math.max(0, nativeDialogDepth - 1);
    if (nativeDialogDepth === 0 && win && !win.isDestroyed()) {
      applyAlwaysOnTop(settings.pinned, true);
      win.webContents.send('dialog:active', false);
    }
  }
}

function startTopKeepAlive() {
  clearInterval(topKeepAliveTimer);
  topKeepAliveTimer = setInterval(() => {
    if (!win || win.isDestroyed() || !settings.pinned || !win.isVisible() || dragOrigin || nativeDialogDepth > 0) return;
    applyAlwaysOnTop(true, true);
  }, 3000);
}

function applyIgnoreMouse(ignore) {
  if (!win || win.isDestroyed()) return;
  const next = Boolean(ignore);
  if (lastIgnoreMouse === next) return;
  lastIgnoreMouse = next;
  if (next) win.setIgnoreMouseEvents(true, { forward: true });
  else win.setIgnoreMouseEvents(false);
}

function evaluateCursorHit() {
  if (!win || win.isDestroyed() || !win.isVisible() || nativeDialogDepth > 0) return;
  if (dragOrigin) {
    applyIgnoreMouse(false);
    return;
  }
  let hit = false;
  try {
    const cursor = screen.getCursorScreenPoint();
    const bounds = win.getContentBounds();
    hit = hitTest.isCursorOverInteractive(cursor, bounds, hitRegions, settings.side);
  } catch {
    hit = false;
  }
  applyIgnoreMouse(!hit);
  if (hit && settings.pinned && !win.isAlwaysOnTop()) {
    applyAlwaysOnTop(true);
  }
}

function startHitTestPoller() {
  if (hitPollTimer) {
    clearInterval(hitPollTimer);
    hitPollTimer = null;
  }
  hitPollTimer = setInterval(evaluateCursorHit, HIT_POLL_MS);
  evaluateCursorHit();
}

function stopHitTestPoller() {
  if (hitPollTimer) {
    clearInterval(hitPollTimer);
    hitPollTimer = null;
  }
}

/* ------------------------------------------------------------------ */
/* 窗口与自动贴边 / 左右朝向                                           */
/* ------------------------------------------------------------------ */

function bottomRightBounds() {
  return hitTest.computeBottomRightBounds(screen.getPrimaryDisplay().workArea, WIN_W, WIN_H, EDGE_MARGIN);
}

function isWhaleOnAnyDisplay(bounds, side) {
  try {
    const c = hitTest.computeWhaleCenter(bounds, side, WIN_W, WIN_H, EDGE_MARGIN);
    return screen.getAllDisplays().some(({ bounds: db }) => (
      c.x >= db.x - 70 &&
      c.x <= db.x + db.width + 70 &&
      c.y >= db.y - 70 &&
      c.y <= db.y + db.height + 70
    ));
  } catch {
    return true;
  }
}

function rescueIfOffScreen() {
  if (!win || win.isDestroyed()) return false;
  const b = win.getBounds();
  if (!isWhaleOnAnyDisplay(b, settings.side)) {
    resetToBottomRight();
    return true;
  }
  return false;
}

function initialBounds() {
  const sz = curSize();
  if (Number.isFinite(settings.x) && Number.isFinite(settings.y)) {
    const candidate = { x: Math.round(settings.x), y: Math.round(settings.y), width: sz.w, height: sz.h };
    if (isWhaleOnAnyDisplay(candidate, settings.side)) {
      return candidate;
    }
  }
  settings.side = 'right';
  return bottomRightBounds();
}

function resetToBottomRight() {
  const next = bottomRightBounds();
  settings.side = 'right';
  settings.x = next.x;
  settings.y = next.y;
  if (win && !win.isDestroyed()) {
    win.setBounds(next);
    if (!win.isVisible()) win.show();
    applyAlwaysOnTop(settings.pinned);
  }
  clearTimeout(saveTimer);
  writeSettingsNow();
  pushSettings();
  updateTrayMenu();
  evaluateCursorHit();
}

function createWindow() {
  win = new BrowserWindow({
    ...initialBounds(),
    transparent: true,
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    alwaysOnTop: settings.pinned,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    title: '小鲸鱼工作台 · AI 协作助手',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      spellcheck: false,
    },
  });

  applyAlwaysOnTop(settings.pinned, false);
  win.loadFile(path.join(__dirname, 'renderer.html'));

  win.once('ready-to-show', () => {
    if (!win || win.isDestroyed()) return;
    win.webContents.setAudioMuted(Boolean(settings.muted));
    win.show();
    applyAlwaysOnTop(settings.pinned, true);
    startTopKeepAlive();
    updateTrayMenu();
    startHitTestPoller();
  });

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
      updateTrayMenu();
    }
  });
  win.on('moved', () => {
    if (win && !win.isDestroyed() && !dragOrigin) {
      const nb = win.getBounds();
      settings.x = nb.x;
      settings.y = nb.y;
      saveSettings();
    }
    evaluateCursorHit();
  });
  win.on('blur', () => {
    if (!settings.pinned) return;
    clearTimeout(blurTopTimer);
    blurTopTimer = setTimeout(() => {
      if (settings.pinned && win && !win.isDestroyed() && win.isVisible()) {
        applyAlwaysOnTop(true, true);
        evaluateCursorHit();
      }
    }, 80);
  });
  win.on('show', () => {
    applyAlwaysOnTop(settings.pinned, true);
    updateTrayMenu();
    startHitTestPoller();
  });
  win.on('hide', () => {
    updateTrayMenu();
    stopHitTestPoller();
  });
  win.on('closed', () => {
    clearTimeout(blurTopTimer);
    clearInterval(topKeepAliveTimer);
    stopHitTestPoller();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

function applyBoardScale(scale) {
  // 恒定 560x760 透明穿透画布，放大/标准纯 CSS 平滑过渡，绝不调 setBounds 改窗口大小，彻底消灭 DWM 闪烁
  const next = scale === 'large' ? 'large' : 'normal';
  if (settings.boardScale === next) return publicSettings();
  settings.boardScale = next;
  writeSettingsNow();
  pushSettings();
  updateTrayMenu();
  return publicSettings();
}

function setBoardMode(open) {
  // 恒定 420x610 透明穿透画布，完全不调用 setBounds 变更窗口大小，彻底消灭 Windows DWM 闪烁
  boardOpen = Boolean(open);
  updateTrayMenu();
  return boardOpen;
}

/* ------------------------------------------------------------------ */
/* 托盘 & 简洁右键菜单                                                 */
/* ------------------------------------------------------------------ */

function buildMenu() {
  const visible = Boolean(win && !win.isDestroyed() && win.isVisible());
  const presets = usage.listPresets ? usage.listPresets() : [];
  const presetSubmenu = presets.length
    ? [{
        label: '角色预设',
        submenu: presets.map((p) => ({
          label: p.label,
          type: 'radio',
          checked: settings.preset === p.id,
          click: () => {
            if (settings.preset === p.id) return;
            settings.preset = p.id;
            writeSettingsNow();
            pushSettings();
            updateTrayMenu();
            refreshAndPush();
          },
        })),
      }]
    : [];

  return Menu.buildFromTemplate([
    {
      label: boardOpen ? '收起工作台' : '打开工作台',
      click: () => {
        if (!win || win.isDestroyed()) return;
        if (!win.isVisible()) win.show();
        applyAlwaysOnTop(settings.pinned, true);
        win.focus();
        win.webContents.send('board:toggle');
      },
    },
    { type: 'separator' },
    {
      label: visible ? '隐藏小鲸鱼' : '显示小鲸鱼',
      click: toggleWindow,
    },
    {
      label: '立即刷新',
      click: () => { refreshAndPush(); },
    },
    {
      label: '归位到右下角',
      click: () => { resetToBottomRight(); },
    },
    { type: 'separator' },
    {
      label: '接入新会话（复制接入指令）',
      click: () => {
        try {
          const text = hub.buildPhoneCardPrompt({ preset: settings.preset });
          clipboard.writeText(text);
          if (win && !win.isDestroyed()) {
            if (!win.isVisible()) win.show();
            applyAlwaysOnTop(settings.pinned, true);
            win.webContents.send('station:toast', {
              tag: '✓ 已复制新会话接入指令',
              text: '直接粘给任意 AI 窗口，它的开工/卡住/完工进度就会自动汇总到总台~',
              sub: '支持 Antigravity / DSH / Cursor / Claude Code 等任意本地工具',
            });
          }
        } catch {}
      },
    },
    {
      label: '添加工作区目录…',
      click: () => { pickAndAddWorkspace(); },
    },
    {
      label: '用 AI 彻底定制团队…',
      click: () => {
        if (!win || win.isDestroyed()) return;
        if (!win.isVisible()) win.show();
        applyAlwaysOnTop(settings.pinned, true);
        win.focus();
        win.webContents.send('customize:open');
      },
    },
    ...presetSubmenu,
    {
      label: '桌宠主形象贴图',
      submenu: [
        {
          label: '选择本地图片替换（PNG / WebP / GIF）…',
          click: async () => {
            try {
              const res = await runWithNativeDialog(() => dialog.showOpenDialog(win || undefined, {
                title: '选择主控卡通形象贴图',
                properties: ['openFile'],
                filters: [{ name: '图片', extensions: ['png', 'webp', 'gif', 'jpg', 'jpeg'] }],
              }));
              if (!res || res.canceled || !res.filePaths || !res.filePaths[0]) return;
              settings.customMascot = res.filePaths[0];
              writeSettingsNow();
              updateTrayMenu();
              refreshAndPush();
            } catch {}
          },
        },
        {
          label: '恢复当前预设默认形象',
          enabled: Boolean(settings.customMascot),
          click: () => {
            settings.customMascot = '';
            writeSettingsNow();
            updateTrayMenu();
            refreshAndPush();
          },
        },
      ],
    },
    {
      label: '打开本机配置',
      click: () => {
        const cfgPath = path.join(__dirname, 'whale-config.json');
        const exPath = path.join(__dirname, 'whale-config.example.json');
        try {
          if (!fs.existsSync(cfgPath) && fs.existsSync(exPath)) {
            fs.copyFileSync(exPath, cfgPath);
          }
          shell.openPath(cfgPath);
        } catch {}
      },
    },
    {
      label: '打开预设目录',
      click: () => {
        try {
          shell.openPath(usage.PRESETS_DIR || path.join(__dirname, 'presets'));
        } catch {}
      },
    },
    { type: 'separator' },
    {
      label: '放大版工作台',
      type: 'checkbox',
      checked: settings.boardScale === 'large',
      click: (item) => {
        applyBoardScale(item.checked ? 'large' : 'normal');
      },
    },
    {
      label: '置顶显示',
      type: 'checkbox',
      checked: settings.pinned,
      click: (item) => {
        settings.pinned = Boolean(item.checked);
        applyAlwaysOnTop(settings.pinned, true);
        saveSettings();
        pushSettings();
        updateTrayMenu();
      },
    },
    {
      label: '静音',
      type: 'checkbox',
      checked: settings.muted,
      click: (item) => {
        settings.muted = Boolean(item.checked);
        if (win && !win.isDestroyed()) win.webContents.setAudioMuted(Boolean(settings.muted));
        saveSettings();
        pushSettings();
        updateTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: quitApp,
    },
  ]);
}

function createTray() {
  let img = nativeImage.createFromPath(path.join(__dirname, 'icon.png'));
  if (!img.isEmpty()) img = img.resize({ width: 16, height: 16, quality: 'best' });
  tray = new Tray(img);
  tray.setToolTip('小鲸鱼工作台 · AI 协作助手');
  tray.on('click', toggleWindow);
  tray.on('double-click', toggleWindow);
  updateTrayMenu();
}

function toggleWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isVisible()) {
    win.hide();
    updateTrayMenu();
  } else {
    win.show();
    applyAlwaysOnTop(settings.pinned, true);
    win.focus();
    updateTrayMenu();
    setTimeout(refreshAndPush, 120);
  }
}

function updateTrayMenu() {
  if (!tray || tray.isDestroyed()) return;
  tray.setContextMenu(buildMenu());
}

async function pickAndAddWorkspace() {
  try {
    const res = await runWithNativeDialog(() => dialog.showOpenDialog(win || undefined, {
      title: '选择要加入总台的项目工作区目录',
      properties: ['openDirectory'],
    }));
    if (!res || res.canceled || !res.filePaths || !res.filePaths[0]) return { ok: false, canceled: true };
    const added = hub.addWorkspaceToConfig(res.filePaths[0]);
    if (added && added.ok) {
      refreshAndPush();
    }
    return added;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function refreshAndPush() {
  try {
    const snap = await usage.getSnapshot({ preset: settings.preset });
    const hubSummary = hub.readHubSummary({ preset: settings.preset });
    const workstation = hub.readMultiWorkstationState();
    const latestEvent = hub.readMultiLatestEvent();
    const localCfg = usage.readLocalConfig();
    const personas = usage.readPersonas(undefined, { preset: settings.preset });
    const payload = snap
      ? {
          ...snap,
          workstation,
          latestEvent,
          riskAlerts: hubSummary.riskAlerts,
          stationSessions: hubSummary.stationSessions,
          workspaces: hubSummary.workspaces,
          mascot: resolveMascotSrc(localCfg, personas),
          personas,
          runtimeConfig: usage.getRuntimeConfig(),
        }
      : null;
    if (payload && win && !win.isDestroyed()) win.webContents.send('usage:snapshot', payload);
    return payload;
  } catch {
    return null;
  }
}

function quitApp() {
  isQuitting = true;
  clearTimeout(saveTimer);
  clearTimeout(blurTopTimer);
  clearInterval(topKeepAliveTimer);
  writeSettingsNow();
  app.quit();
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

ipcMain.handle('sfx:load', () => {
  const files = {
    sfxBubbleOpen: path.join(__dirname, 'assets', 'D1.mp3'),
    sfxBubbleFlip: path.join(__dirname, 'assets', 'D2.mp3'),
    sfxOrb: path.join(__dirname, 'assets', 'minecraft-exp-orb.wav'),
  };
  const out = { sfxBubbleOpen: null, sfxBubbleFlip: null, sfxOrb: null };
  for (const key of Object.keys(files)) {
    try {
      out[key] = new Uint8Array(fs.readFileSync(files[key]));
    } catch {
      out[key] = null;
    }
  }
  return out;
});

ipcMain.handle('usage:get', async () => {
  try {
    const snap = await usage.getSnapshot({ preset: settings.preset });
    const hubSummary = hub.readHubSummary({ preset: settings.preset });
    const workstation = hub.readMultiWorkstationState();
    const latestEvent = hub.readMultiLatestEvent();
    const localCfg = usage.readLocalConfig();
    const personas = usage.readPersonas(undefined, { preset: settings.preset });
    return snap
      ? {
          ...snap,
          workstation,
          latestEvent,
          riskAlerts: hubSummary.riskAlerts,
          stationSessions: hubSummary.stationSessions,
          workspaces: hubSummary.workspaces,
          mascot: resolveMascotSrc(localCfg, personas),
          personas,
          runtimeConfig: usage.getRuntimeConfig(),
        }
      : null;
  } catch {
    return null;
  }
});

ipcMain.handle('workstation:get', () => {
  try {
    const hubSummary = hub.readHubSummary({ preset: settings.preset });
    return {
      workstation: hub.readMultiWorkstationState(),
      latestEvent: hub.readMultiLatestEvent(),
      riskAlerts: hubSummary.riskAlerts,
      stationSessions: hubSummary.stationSessions,
      workspaces: hubSummary.workspaces,
    };
  } catch {
    return null;
  }
});

ipcMain.handle('board:get', async (_event, opts) => {
  try {
    const force = Boolean(opts && opts.force);
    const workspaceId = (opts && typeof opts.workspaceId === 'string') ? opts.workspaceId : 'all';
    const allWs = hub.listWorkspaces();
    const targetWs = (workspaceId !== 'all' ? allWs.find((w) => w.id === workspaceId) : null) || allWs[0] || {};
    const targetProjectDir = targetWs.projectDir || undefined;
    const targetReleasePath = targetWs.worktreeRoot ? path.join(targetWs.worktreeRoot, '_release-manifest.json') : undefined;

    const [snap, sessionsBySlot, dailyBrief] = await Promise.all([
      usage.getSnapshot({ preset: settings.preset }),
      usage.readWorkerSessions(targetProjectDir, { force }),
      usage.readDailyBrief(targetProjectDir, { force }),
    ]);
    const hubSummary = hub.readHubSummary({ preset: settings.preset, force });
    const workstation = hub.readMultiWorkstationState({ workspaceId });
    const latestEvent = hub.readMultiLatestEvent();
    const localCfg = usage.readLocalConfig();
    const workbench = {
      decisions: hubSummary.decisions,
      tasks: hubSummary.tasks,
    };
    const fullStats = hub.readMultiWorkerStatsFull({ workspaceId });
    const personas = usage.readPersonas(undefined, { preset: settings.preset });
    const releaseManifest = usage.readReleaseManifest(targetReleasePath);
    const runtimeConfig = usage.getRuntimeConfig();
    return {
      ...snap,
      workstation,
      latestEvent,
      riskAlerts: hubSummary.riskAlerts,
      workspaces: hubSummary.workspaces,
      stationSessions: hubSummary.stationSessions,
      mascot: resolveMascotSrc(localCfg, personas),
      workbench,
      sessionsBySlot,
      workerStats: fullStats.workers,
      leadStats: fullStats.lead,
      personas,
      releaseManifest,
      dailyBrief,
      runtimeConfig,
    };
  } catch {
    return null;
  }
});

ipcMain.handle('hub:phone-card', (_event, opts) => {
  try {
    const workspaceId = opts && typeof opts.workspaceId === 'string' ? opts.workspaceId : 'all';
    const text = hub.buildPhoneCardPrompt({ preset: settings.preset, workspaceId });
    clipboard.writeText(text);
    return { ok: true, text, inboxDir: hub.getInboxDir() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('hub:relay-card', (_event, session) => {
  try {
    const text = hub.buildRelayCardPrompt(session || {});
    clipboard.writeText(text);
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('hub:review-card', (_event, session) => {
  try {
    const text = hub.buildReviewCardPrompt(session || {});
    clipboard.writeText(text);
    return { ok: true, text };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('hub:customize-guide', () => {
  try {
    return {
      ok: true,
      dimensions: hub.CUSTOMIZE_DIMENSIONS,
      prompt: hub.buildCustomizePrompt({ appDir: __dirname }),
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('hub:add-workspace', () => pickAndAddWorkspace());

ipcMain.handle('hub:dismiss-session', (_event, target) => {
  const res = hub.dismissStationSessions(target || {});
  if (res && res.ok) refreshAndPush();
  return res;
});

ipcMain.handle('hub:workspace-menu', (_event, wsInfo) => {
  if (!win || win.isDestroyed() || !wsInfo || typeof wsInfo !== 'object') return false;
  const allWs = hub.listWorkspaces();
  const target = allWs.find((w) => w.id === wsInfo.id) || allWs[0];
  if (!target) return false;
  const canRemove = allWs.length > 1 && wsInfo.id !== 'all';
  const menu = Menu.buildFromTemplate([
    {
      label: `打开「${target.name}」工作区目录`,
      click: () => {
        try {
          if (fs.existsSync(target.projectDir)) shell.openPath(target.projectDir);
          else if (fs.existsSync(target.worktreeRoot)) shell.openPath(target.worktreeRoot);
        } catch {}
      },
    },
    {
      label: `复制「${target.name}」新会话接入指令`,
      click: () => {
        try {
          const text = hub.buildPhoneCardPrompt({
            preset: settings.preset,
            workspaceId: target.id,
            workspaceName: target.name,
            projectDir: target.projectDir,
          });
          clipboard.writeText(text);
        } catch {}
      },
    },
    { type: 'separator' },
    {
      label: '从总台移除该工作区（不删本地文件）',
      enabled: canRemove,
      click: () => {
        const res = hub.removeWorkspaceFromConfig(target.id);
        if (res && res.ok) {
          refreshAndPush();
          if (win && !win.isDestroyed()) win.webContents.send('workspace:removed', target.id);
        }
      },
    },
  ]);
  menu.popup({ window: win });
  return true;
});

ipcMain.handle('hub:open-path', async (_event, targetPath) => {
  try {
    if (!targetPath || typeof targetPath !== 'string') return { ok: false };
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) return { ok: false };
    const st = fs.statSync(resolved);
    if (st.isDirectory()) {
      await shell.openPath(resolved);
    } else {
      // 安全护栏：对任何文件仅在资源管理器中定位高亮，绝不直接调用 openPath 执行可执行脚本/程序
      shell.showItemInFolder(resolved);
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
});

ipcMain.handle('brief:open-history', async (_event, day, workspaceId) => {
  try {
    const filePath = await historyArchive.generateHistoryHtml(day, { preset: settings.preset, workspaceId });
    await shell.openPath(filePath);
    return { ok: true, path: filePath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('board:mode', (_event, open) => setBoardMode(open));

ipcMain.handle('settings:get', () => publicSettings());

ipcMain.handle('settings:set', (_event, key, value) => {
  if (key === 'muted') {
    settings.muted = Boolean(value);
    if (win && !win.isDestroyed()) win.webContents.setAudioMuted(Boolean(settings.muted));
  } else if (key === 'pinned') {
    settings.pinned = Boolean(value);
    applyAlwaysOnTop(settings.pinned, true);
  } else if (key === 'side') {
    settings.side = value === 'left' ? 'left' : 'right';
  } else if (key === 'preset' && typeof value === 'string' && value.trim()) {
    settings.preset = value.trim();
    refreshAndPush();
  } else if (key === 'boardScale') {
    return applyBoardScale(value);
  }
  saveSettings();
  pushSettings();
  updateTrayMenu();
  return publicSettings();
});

ipcMain.on('win:ignore-mouse', (_event, _ignore) => {
  if (!win || win.isDestroyed()) return;
  if (dragOrigin) {
    applyIgnoreMouse(false);
    return;
  }
  evaluateCursorHit();
});

ipcMain.on('win:hit-regions', (_event, regions) => {
  hitRegions = hitTest.sanitizeHitRegions(regions);
  evaluateCursorHit();
});

ipcMain.on('win:context-menu', () => {
  if (!win || win.isDestroyed()) return;
  buildMenu().popup({ window: win });
});

ipcMain.handle('win:hide', () => {
  if (win && !win.isDestroyed()) win.hide();
  updateTrayMenu();
});

ipcMain.handle('win:quit', () => quitApp());

ipcMain.handle('drag:start', () => {
  if (!win || win.isDestroyed()) return false;
  const bounds = win.getBounds();
  const cursor = screen.getCursorScreenPoint();
  dragOrigin = {
    winX: bounds.x,
    winY: bounds.y,
    cursorX: cursor.x,
    cursorY: cursor.y,
  };
  applyIgnoreMouse(false);
  return true;
});

ipcMain.handle('drag:move', () => {
  if (!win || win.isDestroyed() || !dragOrigin) return;
  const sz = curSize();
  const cur = screen.getCursorScreenPoint();
  const x = Math.round(dragOrigin.winX + (cur.x - dragOrigin.cursorX));
  const y = Math.round(dragOrigin.winY + (cur.y - dragOrigin.cursorY));
  win.setBounds({ x, y, width: sz.w, height: sz.h });
});

ipcMain.handle('drag:end', (_event, opts) => {
  if (!dragOrigin) return;
  dragOrigin = null;
  if (win && !win.isDestroyed() && (opts === undefined || opts.moved !== false)) {
    const b = win.getBounds();
    const center = hitTest.computeWhaleCenter(b, settings.side, WIN_W, WIN_H, EDGE_MARGIN);
    const wa = screen.getDisplayNearestPoint({ x: Math.round(center.x), y: Math.round(center.y) }).workArea;
    const allowSideFlip = !boardOpen && !(opts && opts.source === 'board');
    const drop = hitTest.computeFreeDropBounds(b, settings.side, wa, WIN_W, WIN_H, EDGE_MARGIN, { allowSideFlip });
    if (drop.sideChanged) {
      settings.side = drop.side;
      win.setBounds({ x: drop.x, y: drop.y, width: drop.width, height: drop.height });
      pushSettings();
    }
    settings.x = drop.x;
    settings.y = drop.y;
    clearTimeout(saveTimer);
    writeSettingsNow();
  }
  evaluateCursorHit();
});

/* ------------------------------------------------------------------ */
/* 生命周期                                                            */
/* ------------------------------------------------------------------ */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      win.show();
      applyAlwaysOnTop(settings.pinned, true);
      win.focus();
      updateTrayMenu();
    }
  });

  app.whenReady().then(() => {
    loadSettings();
    hub.ensureStationInbox();
    createWindow();
    createTray();
    screen.on('display-metrics-changed', () => { rescueIfOffScreen(); evaluateCursorHit(); });
    screen.on('display-removed', () => { rescueIfOffScreen(); evaluateCursorHit(); });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    stopHitTestPoller();
  });

  app.on('window-all-closed', () => {
    // 常驻托盘，不退出
  });

  app.on('activate', () => {
    if (win && !win.isDestroyed()) win.show();
  });
}
