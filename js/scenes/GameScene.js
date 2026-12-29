import { Player } from '../entities/Player.js';
import { FacilityMap } from '../world/FacilityMap.js';

export class GameScene {
  constructor(config) {
    this.config = config;
    this.map = null;
    this.player = null;
  }

  init() {
    this.map = new FacilityMap(this.config.canvas.width, this.config.canvas.height);

    // Spawn player in the public lobby
    this.player = new Player({
      x: 138,
      y: 420,
      config: this.config,
    });
  }

  update(dt, input) {
    this.map.update(dt, this.player);
    this.player.update(dt, input, this.map.getSolidRects());
  }

  render(renderer) {
    this.map.render(renderer);
    this.player.render(renderer);
  }
}
