'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, payload) => {
    try {
      callback(payload);
    } catch {}
  };
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('whale', {
  getSnapshot: () => ipcRenderer.invoke('usage:get'),
  getWorkstation: () => ipcRenderer.invoke('workstation:get'),
  getBoard: (opts) => ipcRenderer.invoke('board:get', opts),
  openHistoryDetail: (day) => ipcRenderer.invoke('brief:open-history', day),
  getPhoneCard: () => ipcRenderer.invoke('hub:phone-card'),
  getRelayCard: (session) => ipcRenderer.invoke('hub:relay-card', session),
  getCustomizeGuide: () => ipcRenderer.invoke('hub:customize-guide'),
  addWorkspace: () => ipcRenderer.invoke('hub:add-workspace'),
  openLocalPath: (targetPath) => ipcRenderer.invoke('hub:open-path', targetPath),
  setBoardMode: (open) => ipcRenderer.invoke('board:mode', Boolean(open)),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSetting: (key, value) => ipcRenderer.invoke('settings:set', key, value),
  setIgnoreMouse: (ignore) => ipcRenderer.send('win:ignore-mouse', Boolean(ignore)),
  setHitRegions: (regions) => ipcRenderer.send('win:hit-regions', regions),
  showMenu: () => ipcRenderer.send('win:context-menu'),
  dragStart: () => ipcRenderer.invoke('drag:start'),
  dragMove: () => ipcRenderer.invoke('drag:move'),
  dragEnd: (opts) => ipcRenderer.invoke('drag:end', opts),
  loadSfxBuffers: () => ipcRenderer.invoke('sfx:load'),
  hide: () => ipcRenderer.invoke('win:hide'),
  quit: () => ipcRenderer.invoke('win:quit'),
  onSnapshot: (callback) => subscribe('usage:snapshot', callback),
  onSettings: (callback) => subscribe('settings:changed', callback),
  onBoardToggle: (callback) => subscribe('board:toggle', callback),
  onStationToast: (callback) => subscribe('station:toast', callback),
  onOpenCustomize: (callback) => subscribe('customize:open', callback),
});
