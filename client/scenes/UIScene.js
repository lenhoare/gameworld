export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene', active: true });
  }

  create() {
    // Minimal UI scene — most UI is HTML overlay managed in main.js
    // This scene stays active for any Phaser-native HUD elements later
  }
}
