export const TILES = {
  VOID: 0,
  GRASS: 1,
  STONE: 2,
  WATER: 3,
  SAND: 4,
  WALL: 5
};

export const TILE_COLORS = {
  [TILES.VOID]: 0x1a1a1a,
  [TILES.GRASS]: 0x4caf50,
  [TILES.STONE]: 0x9e9e9e,
  [TILES.WATER]: 0x2196f3,
  [TILES.SAND]: 0xffc107,
  [TILES.WALL]: 0x616161
};

export const WORLD_SIZE = 64;
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export const EVENTS = {
  JOIN: 'JOIN',
  MOVE: 'MOVE',
  PICKUP: 'PICKUP',
  USE_ITEM: 'USE_ITEM',
  DROP_ITEM: 'DROP_ITEM',
  CHAT: 'CHAT',
  WORLD_SNAPSHOT: 'WORLD_SNAPSHOT',
  PLAYER_JOINED: 'PLAYER_JOINED',
  PLAYER_LEFT: 'PLAYER_LEFT',
  PLAYER_MOVED: 'PLAYER_MOVED',
  ITEM_SPAWNED: 'ITEM_SPAWNED',
  ITEM_REMOVED: 'ITEM_REMOVED',
  INVENTORY_UPDATE: 'INVENTORY_UPDATE',
  ITEM_USED: 'ITEM_USED'
};

export const ITEM_DEFS = {
  lantern: { name: 'Lantern', color: 0xff9800 },
  key: { name: 'Key', color: 0xffeb3b },
  note: { name: 'Note', color: 0xffffff },
  potion: { name: 'Potion', color: 0xe91e63 }
};

export const ITEM_COLORS = {
  lantern: 0xff9800,
  key: 0xffeb3b,
  note: 0xffffff,
  potion: 0xe91e63
};
