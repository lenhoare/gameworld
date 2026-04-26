import { TILES, WORLD_SIZE, TILE_WIDTH, TILE_HEIGHT, EVENTS } from '../shared/constants.js';
import * as net from '../net/socket.js';

export class WorldScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WorldScene' });
  }

  init() {
    this.localPlayerId = null;
    this.players = new Map();
    this.items = new Map();
    this.tileSprites = [];
    this.lastMoveTime = 0;
    this.moveCooldown = 120;
    this.worldReady = false;
    this.keys = null;
  }

  create() {
    this.createWorldTiles();
    this.setupSocketListeners();
    this.setupInput();
    this.cameras.main.setBounds(-3000, -1000, 6000, 4000);
  }

  createWorldTiles() {
    for (let y = 0; y < WORLD_SIZE; y++) {
      for (let x = 0; x < WORLD_SIZE; x++) {
        const sx = (x - y) * TILE_WIDTH / 2;
        const sy = (x + y) * TILE_HEIGHT / 2;
        const sprite = this.add.image(sx, sy, 'tile_1').setOrigin(0.5, 0.5);
        sprite.setDepth(x + y);
        this.tileSprites.push({ sprite, x, y });
      }
    }
  }

  updateTiles(tiles) {
    for (const { sprite, x, y } of this.tileSprites) {
      const tileId = tiles[y][x];
      sprite.setTexture(`tile_${tileId}`);
      if (tileId === TILES.WALL) {
        sprite.setOrigin(0.5, 0.35);
      } else {
        sprite.setOrigin(0.5, 0.5);
      }
    }
  }

  setupSocketListeners() {
    net.on(EVENTS.WORLD_SNAPSHOT, (data) => {
      this.updateTiles(data.tiles);

      for (const [id, p] of this.players) {
        p.sprite.destroy();
        p.nameText.destroy();
      }
      for (const [id, item] of this.items) {
        item.sprite.destroy();
      }
      this.players.clear();
      this.items.clear();
      this.localPlayer = null;

      for (const player of data.players) {
        this.addPlayer(player, player.id === this.localPlayerId);
      }
      for (const item of data.items) {
        this.addItem(item);
      }

      this.worldReady = true;
      if (this.localPlayer) {
        this.cameras.main.startFollow(this.localPlayer.sprite, true, 0.08, 0.08);
      }
    });

    net.on(EVENTS.PLAYER_JOINED, ({ player }) => {
      this.addPlayer(player, false);
      this.emitChat(null, `${player.name} joined.`);
    });

    net.on(EVENTS.PLAYER_LEFT, ({ id }) => {
      const p = this.players.get(id);
      if (p) {
        this.emitChat(null, `${p.name} left.`);
        p.sprite.destroy();
        p.nameText.destroy();
        this.players.delete(id);
      }
    });

    net.on(EVENTS.PLAYER_MOVED, ({ id, x, y }) => {
      const p = this.players.get(id);
      if (p) {
        p.targetX = x;
        p.targetY = y;
        const sx = (x - y) * TILE_WIDTH / 2;
        const sy = (x + y) * TILE_HEIGHT / 2;
        this.tweens.add({
          targets: [p.sprite, p.nameText],
          x: sx,
          y: sy - 16,
          duration: 100,
          ease: 'Linear'
        });
      }
    });

    net.on(EVENTS.ITEM_SPAWNED, ({ item }) => {
      this.addItem(item);
    });

    net.on(EVENTS.ITEM_REMOVED, ({ itemId }) => {
      const item = this.items.get(itemId);
      if (item) {
        item.sprite.destroy();
        this.items.delete(itemId);
      }
    });

    net.on(EVENTS.CHAT, ({ name, message }) => {
      this.emitChat(name, message);
    });
  }

  setupInput() {
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    });

    this.input.keyboard.on('keydown-E', () => this.tryPickUp());
    this.input.keyboard.on('keydown-SPACE', () => this.tryPickUp());
  }

  update() {
    if (!this.worldReady || !this.localPlayer) return;

    const now = Date.now();
    if (now - this.lastMoveTime < this.moveCooldown) return;

    let dx = 0;
    let dy = 0;

    if (this.keys.up.isDown || this.keys.w.isDown) {
      if (this.keys.right.isDown || this.keys.d.isDown) {
        dx = 0; dy = -1;
      } else if (this.keys.left.isDown || this.keys.a.isDown) {
        dx = -1; dy = 0;
      } else {
        dx = -1; dy = -1;
      }
    } else if (this.keys.down.isDown || this.keys.s.isDown) {
      if (this.keys.left.isDown || this.keys.a.isDown) {
        dx = 0; dy = 1;
      } else if (this.keys.right.isDown || this.keys.d.isDown) {
        dx = 1; dy = 0;
      } else {
        dx = 1; dy = 1;
      }
    } else if (this.keys.left.isDown || this.keys.a.isDown) {
      dx = -1; dy = 1;
    } else if (this.keys.right.isDown || this.keys.d.isDown) {
      dx = 1; dy = -1;
    }

    if (dx !== 0 || dy !== 0) {
      const tx = this.localPlayer.targetX + dx;
      const ty = this.localPlayer.targetY + dy;
      net.move(tx, ty);
      this.lastMoveTime = now;
    }
  }

  setLocalPlayerId(id) {
    this.localPlayerId = id;
  }

  addPlayer(player, isLocal) {
    const sx = (player.x - player.y) * TILE_WIDTH / 2;
    const sy = (player.x + player.y) * TILE_HEIGHT / 2;

    const texture = isLocal ? 'player' : 'other_player';
    const sprite = this.add.image(sx, sy - 16, texture).setOrigin(0.5, 1);
    sprite.setDepth(player.x + player.y + 0.5);

    const nameText = this.add.text(sx, sy - 46, player.name, {
      fontSize: '12px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5, 1);
    nameText.setDepth(player.x + player.y + 0.6);

    const p = {
      sprite,
      nameText,
      name: player.name,
      targetX: player.x,
      targetY: player.y
    };

    this.players.set(player.id, p);

    if (isLocal) {
      this.localPlayer = p;
      this.cameras.main.startFollow(sprite, true, 0.08, 0.08);
    }
  }

  addItem(item) {
    const sx = (item.x - item.y) * TILE_WIDTH / 2;
    const sy = (item.x + item.y) * TILE_HEIGHT / 2;

    const sprite = this.add.image(sx, sy - 8, `item_${item.definitionId}`).setOrigin(0.5, 1);
    sprite.setDepth(item.x + item.y + 0.4);
    sprite.setInteractive({ useHandCursor: true });

    sprite.on('pointerdown', () => {
      net.pickUp(item.id);
    });

    this.tweens.add({
      targets: sprite,
      y: sy - 14,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.items.set(item.id, { sprite, itemData: item });
  }

  tryPickUp() {
    if (!this.localPlayer) return;
    const lx = this.localPlayer.targetX;
    const ly = this.localPlayer.targetY;

    for (const [id, item] of this.items) {
      if (item.itemData.x === lx && item.itemData.y === ly) {
        net.pickUp(id);
        break;
      }
    }
  }

  emitChat(name, message) {
    window.dispatchEvent(new CustomEvent('game-chat', { detail: { name, message } }));
  }
}
