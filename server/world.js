import { TILES, WORLD_SIZE, ITEM_DEFS } from '../shared/constants.js';

function generateWorld() {
  const tiles = [];
  for (let y = 0; y < WORLD_SIZE; y++) {
    const row = [];
    for (let x = 0; x < WORLD_SIZE; x++) {
      if (x === 0 || x === WORLD_SIZE - 1 || y === 0 || y === WORLD_SIZE - 1) {
        row.push(TILES.WATER);
      } else if (Math.random() < 0.05) {
        row.push(TILES.STONE);
      } else if (Math.random() < 0.02) {
        row.push(TILES.WATER);
      } else if (Math.random() < 0.03) {
        row.push(TILES.SAND);
      } else {
        row.push(TILES.GRASS);
      }
    }
    tiles.push(row);
  }

  // Add some wall clusters
  for (let i = 0; i < 20; i++) {
    const wx = 5 + Math.floor(Math.random() * (WORLD_SIZE - 10));
    const wy = 5 + Math.floor(Math.random() * (WORLD_SIZE - 10));
    if (tiles[wy][wx] === TILES.GRASS) {
      tiles[wy][wx] = TILES.WALL;
    }
  }

  return tiles;
}

function spawnItems() {
  const items = [];
  const types = Object.keys(ITEM_DEFS);
  for (let i = 0; i < 40; i++) {
    const defId = types[Math.floor(Math.random() * types.length)];
    const x = 2 + Math.floor(Math.random() * (WORLD_SIZE - 4));
    const y = 2 + Math.floor(Math.random() * (WORLD_SIZE - 4));
    items.push({
      id: `item-${i}-${Date.now()}`,
      definitionId: defId,
      x,
      y
    });
  }
  return items;
}

export class World {
  constructor() {
    this.tiles = generateWorld();
    this.items = spawnItems();
    this.players = new Map();
  }

  isWalkable(x, y) {
    if (x < 0 || x >= WORLD_SIZE || y < 0 || y >= WORLD_SIZE) return false;
    const tile = this.tiles[y][x];
    return tile !== TILES.WATER && tile !== TILES.WALL;
  }

  getSnapshot() {
    return {
      tiles: this.tiles,
      items: this.items,
      players: Array.from(this.players.values())
    };
  }

  addPlayer(player) {
    let x, y;
    let attempts = 0;
    do {
      x = Math.floor(Math.random() * WORLD_SIZE);
      y = Math.floor(Math.random() * WORLD_SIZE);
      attempts++;
    } while (!this.isWalkable(x, y) && attempts < 200);

    player.x = x;
    player.y = y;
    player.inventory = [];
    this.players.set(player.id, player);
    return player;
  }

  removePlayer(id) {
    this.players.delete(id);
  }

  movePlayer(id, x, y) {
    const player = this.players.get(id);
    if (!player) return false;

    const dx = Math.abs(x - player.x);
    const dy = Math.abs(y - player.y);
    if (dx > 1 || dy > 1 || (x === player.x && y === player.y)) return false;

    if (!this.isWalkable(x, y)) return false;

    for (const [pid, other] of this.players) {
      if (pid !== id && other.x === x && other.y === y) return false;
    }

    player.x = x;
    player.y = y;
    return true;
  }

  pickUpItem(playerId, itemId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    const idx = this.items.findIndex(i => i.id === itemId);
    if (idx === -1) return null;

    const item = this.items[idx];
    if (item.x !== player.x || item.y !== player.y) return null;
    if (player.inventory.length >= 8) return null;

    this.items.splice(idx, 1);
    player.inventory.push(item);
    return item;
  }

  dropItem(playerId, itemId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    const idx = player.inventory.findIndex(i => i.id === itemId);
    if (idx === -1) return null;

    const item = player.inventory.splice(idx, 1)[0];
    item.x = player.x;
    item.y = player.y;
    this.items.push(item);
    return item;
  }

  useItem(playerId, itemId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    const item = player.inventory.find(i => i.id === itemId);
    if (!item) return null;

    const def = ITEM_DEFS[item.definitionId];
    if (!def) return null;

    // Placeholder use effect
    return { item, effect: 'used', message: `Used ${def.name}` };
  }
}
