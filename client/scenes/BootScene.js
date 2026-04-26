import { TILES, TILE_COLORS, ITEM_DEFS, TILE_WIDTH, TILE_HEIGHT } from '../shared/constants.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    this.createTileTextures();
    this.createEntityTextures();
    this.scene.start('WorldScene');
  }

  createTileTextures() {
    const tw = TILE_WIDTH;
    const th = TILE_HEIGHT;
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });

    for (const [key, color] of Object.entries(TILE_COLORS)) {
      graphics.clear();
      graphics.fillStyle(color, 1);
      graphics.beginPath();
      graphics.moveTo(tw / 2, 0);
      graphics.lineTo(tw, th / 2);
      graphics.lineTo(tw / 2, th);
      graphics.lineTo(0, th / 2);
      graphics.closePath();
      graphics.fillPath();

      // Highlight top edge
      graphics.lineStyle(2, 0xffffff, 0.15);
      graphics.beginPath();
      graphics.moveTo(tw / 2, 0);
      graphics.lineTo(tw, th / 2);
      graphics.lineTo(tw / 2, th);
      graphics.lineTo(0, th / 2);
      graphics.closePath();
      graphics.strokePath();

      // Wall tiles get a raised face
      if (parseInt(key) === TILES.WALL) {
        graphics.fillStyle(0x424242, 1);
        graphics.beginPath();
        graphics.moveTo(0, th / 2);
        graphics.lineTo(tw / 2, th);
        graphics.lineTo(tw / 2, th + 16);
        graphics.lineTo(0, th / 2 + 16);
        graphics.closePath();
        graphics.fillPath();

        graphics.fillStyle(0x757575, 1);
        graphics.beginPath();
        graphics.moveTo(tw, th / 2);
        graphics.lineTo(tw / 2, th);
        graphics.lineTo(tw / 2, th + 16);
        graphics.lineTo(tw, th / 2 + 16);
        graphics.closePath();
        graphics.fillPath();
      }

      graphics.generateTexture(`tile_${key}`, tw, th + (parseInt(key) === TILES.WALL ? 16 : 0));
    }

    graphics.destroy();
  }

  createEntityTextures() {
    // Player texture
    const pg = this.make.graphics({ x: 0, y: 0, add: false });
    pg.fillStyle(0x2196f3, 1);
    pg.fillCircle(16, 16, 14);
    pg.lineStyle(2, 0xffffff, 0.6);
    pg.strokeCircle(16, 16, 14);
    pg.fillStyle(0x90caf9, 1);
    pg.fillCircle(16, 16, 6);
    pg.generateTexture('player', 32, 32);
    pg.destroy();

    // Other player texture
    const og = this.make.graphics({ x: 0, y: 0, add: false });
    og.fillStyle(0xf44336, 1);
    og.fillCircle(16, 16, 14);
    og.lineStyle(2, 0xffffff, 0.6);
    og.strokeCircle(16, 16, 14);
    og.fillStyle(0xffcdd2, 1);
    og.fillCircle(16, 16, 6);
    og.generateTexture('other_player', 32, 32);
    og.destroy();

    // Item textures
    for (const [key, def] of Object.entries(ITEM_DEFS)) {
      const ig = this.make.graphics({ x: 0, y: 0, add: false });
      ig.fillStyle(def.color, 1);
      ig.fillRoundedRect(4, 4, 24, 24, 6);
      ig.lineStyle(2, 0xffffff, 0.5);
      ig.strokeRoundedRect(4, 4, 24, 24, 6);
      ig.generateTexture(`item_${key}`, 32, 32);
      ig.destroy();
    }
  }
}
