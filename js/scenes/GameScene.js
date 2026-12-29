import { Player } from '../entities/Player.js';

export class GameScene {
  constructor(config) {
    this.config = config;
    this.player = null;
  }

  init() {
    const startX = (this.config.canvas.width - this.config.player.width) / 2;
    const startY = (this.config.canvas.height - this.config.player.height) / 2;

    this.player = new Player({
      x: startX,
      y: startY,
      config: this.config,
    });
  }

  update(dt, input) {
    this.player.update(dt, input);
  }

  render(renderer) {
    renderer.drawGrid(this.config.grid.size, this.config.grid.color);
    this.player.render(renderer);
  }
}
