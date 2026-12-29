export class Renderer {
  constructor(canvas, { width, height, backgroundColor }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.width = width;
    this.height = height;
    this.backgroundColor = backgroundColor;

    this.resize(width, height);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  clear() {
    this.ctx.fillStyle = this.backgroundColor;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  drawGrid(size, color) {
    const { ctx, width, height } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = size; x < width; x += size) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }

    for (let y = size; y < height; y += size) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }

    ctx.stroke();
  }

  drawOverlayText(title, subtitle = '') {
    const { ctx, width, height } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 12, 18, 0.65)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#e6ebf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 42px system-ui, sans-serif';
    ctx.fillText(title, width / 2, height / 2 - 14);

    if (subtitle) {
      ctx.fillStyle = '#9aa6c1';
      ctx.font = '400 16px system-ui, sans-serif';
      ctx.fillText(subtitle, width / 2, height / 2 + 24);
    }
    ctx.restore();
  }
}
