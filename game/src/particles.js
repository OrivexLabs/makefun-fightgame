// Ambient stage particles: embers drifting up on Ash's side of the arena
// and snowflakes falling on Rime's side. Purely decorative.
export class Ambient {
  constructor(width, height, groundY) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.motes = [];
    for (let i = 0; i < 46; i++) {
      const ember = i % 2 === 0;
      this.motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        ember,
        size: ember ? 1.5 + Math.random() * 2.5 : 1 + Math.random() * 2,
        drift: (Math.random() - 0.5) * 0.5,
        fall: ember ? -(0.3 + Math.random() * 0.7) : 0.4 + Math.random() * 0.8,
        sway: Math.random() * Math.PI * 2,
      });
    }
  }

  update() {
    for (const m of this.motes) {
      m.sway += 0.02;
      m.x += m.drift + Math.sin(m.sway) * 0.3;
      m.y += m.fall;
      if (m.y < -10) { m.y = this.height + 10; m.x = Math.random() * this.width; }
      if (m.y > this.height + 10) { m.y = -10; m.x = Math.random() * this.width; }
      if (m.x < -10) m.x = this.width + 10;
      if (m.x > this.width + 10) m.x = -10;
    }
  }

  draw(ctx) {
    for (const m of this.motes) {
      ctx.globalAlpha = m.ember ? 0.75 : 0.6;
      ctx.fillStyle = m.ember ? '#ffb347' : '#d8f2ff';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
