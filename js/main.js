import { CONFIG } from './config.js';
import { Engine } from './core/Engine.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Could not find #game-canvas element.');
  }

  const hud = {
    fps: document.getElementById('hud-fps'),
    status: document.getElementById('hud-status'),
  };

  const engine = new Engine(canvas, CONFIG, hud);
  engine.start();

  // Expose for debugging in DevTools
  window.gameEngine = engine;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
