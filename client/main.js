import { BootScene } from './scenes/BootScene.js';
import { WorldScene } from './scenes/WorldScene.js';
import { UIScene } from './scenes/UIScene.js';
import * as net from './net/socket.js';
import { EVENTS, ITEM_DEFS } from './shared/constants.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#111111',
  scene: [BootScene, WorldScene, UIScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  render: {
    pixelArt: false,
    antialias: true
  }
});

const nameDialog = document.getElementById('name-dialog');
const nameInput = document.getElementById('name-input');
const joinBtn = document.getElementById('join-btn');
const uiOverlay = document.getElementById('ui-overlay');
const chatLog = document.getElementById('chat-log');
const chatInput = document.getElementById('chat-input');
const inventoryBar = document.getElementById('inventory-bar');
const invSlots = Array.from(inventoryBar.querySelectorAll('.inv-slot'));

let inventory = [];
let chatFocused = false;

function startGame(name) {
  const socket = net.getSocket();
  if (!socket.connected) {
    socket.once('connect', () => doJoin(name));
  } else {
    doJoin(name);
  }
}

function doJoin(name) {
  const worldScene = game.scene.getScene('WorldScene');
  worldScene.setLocalPlayerId(net.getSocket().id);
  net.join(name);

  nameDialog.style.display = 'none';
  uiOverlay.style.display = 'block';
  addChatMessage(null, `Welcome, ${name}! Use WASD or arrows to move. Press E or Space to pick up items. Click items to pick them up.`);
}

joinBtn.addEventListener('click', () => {
  const name = nameInput.value.trim() || 'Traveler';
  startGame(name);
});

nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const name = nameInput.value.trim() || 'Traveler';
    startGame(name);
  }
});

nameInput.focus();

// Chat handling
chatInput.addEventListener('focus', () => { chatFocused = true; });
chatInput.addEventListener('blur', () => { chatFocused = false; });

chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const msg = chatInput.value.trim();
    if (msg) {
      net.sendChat(msg);
      chatInput.value = '';
    }
    chatInput.blur();
    game.canvas.focus();
  }
  if (e.key === 'Escape') {
    chatInput.blur();
    game.canvas.focus();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !chatFocused && document.activeElement !== nameInput) {
    chatInput.focus();
    e.preventDefault();
  }
});

window.addEventListener('game-chat', (e) => {
  addChatMessage(e.detail.name, e.detail.message);
});

function addChatMessage(name, message) {
  const div = document.createElement('div');
  div.className = 'chat-msg';
  if (name) {
    div.innerHTML = `<span class="chat-name">${escapeHtml(name)}:</span> ${escapeHtml(message)}`;
  } else {
    div.innerHTML = `<span class="chat-system">${escapeHtml(message)}</span>`;
  }
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Inventory handling
function updateInventoryDisplay() {
  for (let i = 0; i < 8; i++) {
    const slot = invSlots[i];
    const item = inventory[i];
    if (item) {
      const def = ITEM_DEFS[item.definitionId];
      const colorHex = def ? def.color.toString(16).padStart(6, '0') : 'ffffff';
      slot.innerHTML = `
        <div class="item-dot" style="background:#${colorHex}"></div>
        <span class="item-tooltip">${def ? def.name : 'Unknown'}<br><small>L-click=use, R-click=drop</small></span>
      `;
      slot.dataset.itemId = item.id;
    } else {
      slot.innerHTML = '<span class="item-tooltip">Empty</span>';
      slot.dataset.itemId = '';
    }
  }
}

invSlots.forEach((slot) => {
  slot.addEventListener('click', () => {
    const itemId = slot.dataset.itemId;
    if (itemId) net.useItem(itemId);
  });

  slot.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const itemId = slot.dataset.itemId;
    if (itemId) net.dropItem(itemId);
  });
});

net.on(EVENTS.INVENTORY_UPDATE, ({ inventory: inv }) => {
  inventory = inv;
  updateInventoryDisplay();
});

net.on(EVENTS.ITEM_USED, ({ result }) => {
  if (result && result.message) {
    addChatMessage(null, result.message);
  }
});
