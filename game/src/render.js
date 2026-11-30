// All canvas drawing: the twilight torii stage, the two fighters (vector
// art, distinct silhouettes), hit sparks, and the HUD.
import { VIEW, ARENA } from './config.js';
import { FIGHTER_WIDTH, FIGHTER_HEIGHT } from './fighter.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  drawStage(ctx, frame) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
    sky.addColorStop(0, '#241a4d');
    sky.addColorStop(0.45, '#7a2d5e');
    sky.addColorStop(0.75, '#e2603f');
    sky.addColorStop(1, '#f7a44a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, ARENA.groundY + 4);
    // Low sun.
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(640, 470, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 160, 0.25)';
    ctx.beginPath();
    ctx.arc(640, 470, 110, 0, Math.PI * 2);
    ctx.fill();
    // Mountain ridges.
    ctx.fillStyle = '#3a2350';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(180, 380);
    ctx.lineTo(360, 500);
    ctx.lineTo(560, 400);
    ctx.lineTo(760, 510);
    ctx.lineTo(960, 390);
    ctx.lineTo(1130, 500);
    ctx.lineTo(1280, 430);
    ctx.lineTo(1280, 600);
    ctx.lineTo(0, 600);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a183c';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(240, 470);
    ctx.lineTo(480, 550);
    ctx.lineTo(720, 480);
    ctx.lineTo(980, 555);
    ctx.lineTo(1280, 490);
    ctx.lineTo(1280, 600);
    ctx.lineTo(0, 600);
    ctx.closePath();
    ctx.fill();
    // Torii gate, centre-back.
    ctx.fillStyle = '#1d102e';
    ctx.fillRect(596, 300, 88, 16);
    ctx.fillRect(572, 322, 136, 12);
    ctx.fillRect(612, 334, 14, 190);
    ctx.fillRect(654, 334, 14, 190);
    ctx.fillRect(600, 470, 80, 10);
    // Paper lanterns, gently swaying.
    this.drawLantern(ctx, 250, 430 + Math.sin(frame * 0.02) * 4, '#ffb347');
    this.drawLantern(ctx, 1030, 430 + Math.cos(frame * 0.017) * 4, '#9fd8ff');
    // Stone floor.
    const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, VIEW.height);
    floor.addColorStop(0, '#4a3a5e');
    floor.addColorStop(1, '#241a33');
    ctx.fillStyle = floor;
    ctx.fillRect(0, ARENA.groundY, VIEW.width, VIEW.height - ARENA.groundY);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(0, ARENA.groundY + 24 + i * 22);
      ctx.lineTo(VIEW.width, ARENA.groundY + 24 + i * 22);
      ctx.stroke();
    }
    // Centre emblem on the floor.
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 662, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 662, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawLantern(ctx, x, y, glow) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 1, y - 46, 2, 14);
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c33';
    ctx.fillRect(x - 16, y - 22, 32, 5);
    ctx.fillRect(x - 16, y + 17, 32, 5);
  }

  // A fighter drawn from its state: walk cycle, crouch, block, jump,
  // attack poses (arm out for a jab, leg out for a kick, lunge for the
  // special), hit recoil and the KO fall.
  drawFighter(ctx, f) {
    const dir = f.facing;
    const bob = f.state === 'walk' ? Math.sin(f.walkCycle) * 3 : 0;
    const crouch = f.state === 'block' || f.state === 'crouch' ? 18 : 0;
    const koTilt = f.state === 'ko' ? f.koFall * 1.35 * dir : 0;
    const baseY = f.y + bob * 0 - crouch;
    ctx.save();
    ctx.translate(f.x, baseY);
    ctx.rotate(koTilt * 0.4);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, ARENA.groundY - baseY + 6, 44, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const d = f.def;
    const flash = f.state === 'hit' && f.stateTime < 4;
    const body = flash ? '#ffffff' : d.body;
    const dark = flash ? '#dddddd' : d.dark;
    const light = flash ? '#ffffff' : d.light;

    // Attack pose offsets.
    let armReach = 0;
    let legReach = 0;
    let lungeLean = 0;
    if (f.attack) {
      const a = f.attack;
      const p = Math.min(1, a.phaseTime / Math.max(1, a.move.startup));
      const active = a.phase === 'active' || a.phase === 'recovery';
      const ext = active ? 1 : p;
      if (a.kind === 'jab') armReach = 46 * ext;
      if (a.kind === 'kick') legReach = 58 * ext;
      if (a.kind === 'special') { armReach = 40 * ext; lungeLean = 0.25 * ext; }
    }
    const blockArm = f.state === 'block' ? 1 : 0;

    ctx.scale(dir, 1);
    ctx.rotate(lungeLean);
    // Back leg.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 6;
    ctx.beginPath();
    ctx.moveTo(-4, -62);
    ctx.lineTo(-16 - step, 0);
    ctx.stroke();
    // Front leg (kick extends it).
    ctx.beginPath();
    ctx.moveTo(4, -62);
    if (legReach > 0) ctx.lineTo(14 + legReach, -52);
    else ctx.lineTo(16 + step, 0);
    ctx.stroke();
    // Torso.
    ctx.fillStyle = body;
    roundRect(ctx, -24, -108, 48, 52, 12);
    ctx.fill();
    // Belt / trim.
    ctx.fillStyle = d.trim;
    ctx.fillRect(-24, -64, 48, 7);
    // Scarf or cape, flowing behind.
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-22, -100);
    ctx.quadraticCurveTo(-52 - Math.sin(f.walkCycle * 0.5) * 6, -92, -58, -70);
    ctx.quadraticCurveTo(-40, -78, -22, -82);
    ctx.closePath();
    ctx.fill();
    // Blocking arm (raised guard) or punching arm.
    ctx.strokeStyle = body;
    ctx.lineWidth = 10;
    if (blockArm) {
      ctx.beginPath();
      ctx.moveTo(10, -96);
      ctx.lineTo(30, -118);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -84);
      ctx.lineTo(32, -100);
      ctx.stroke();
      // Guard shield glint.
      ctx.strokeStyle = light;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(30, -122);
      ctx.lineTo(34, -96);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(8, -96);
      ctx.lineTo(18 + armReach, -96);
      ctx.stroke();
      // Fist.
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(20 + armReach, -96, 8, 0, Math.PI * 2);
      ctx.fill();
      // Rear arm.
      ctx.strokeStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-8, -94);
      ctx.lineTo(-20, -76);
      ctx.stroke();
    }
    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(6, -126, 17, 0, Math.PI * 2);
    ctx.fill();
    // Mask / helm band.
    ctx.fillStyle = d.body;
    ctx.fillRect(-11, -138, 34, 9);
    if (f.def.id === 'ash') {
      // Fox ears.
      ctx.fillStyle = d.body;
      ctx.beginPath();
      ctx.moveTo(-6, -138);
      ctx.lineTo(-12, -156);
      ctx.lineTo(2, -142);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -140);
      ctx.lineTo(16, -158);
      ctx.lineTo(24, -141);
      ctx.closePath();
      ctx.fill();
    } else {
      // Frost horns.
      ctx.strokeStyle = d.light;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-8, -138);
      ctx.quadraticCurveTo(-18, -152, -12, -162);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -140);
      ctx.quadraticCurveTo(26, -154, 20, -164);
      ctx.stroke();
    }
    // Eye.
    ctx.fillStyle = '#1d102e';
    ctx.beginPath();
    ctx.arc(14, -126, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSparks(ctx, combat) {
    for (const s of combat.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      // Star spikes.
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - s.size * 2.2, s.y);
      ctx.lineTo(s.x + s.size * 2.2, s.y);
      ctx.moveTo(s.x, s.y - s.size * 2.2);
      ctx.lineTo(s.x, s.y + s.size * 2.2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const f of combat.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / 45);
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, game) {
    const { p1, p2, timer, round } = game;
    this.healthBar(ctx, 60, 36, 460, 26, p1, false);
    this.healthBar(ctx, 760, 36, 460, 26, p2, true);
    // Names.
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(p1.def.name, 60, 96);
    ctx.fillText(p1.def.title, 150, 96);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.name, 1220, 96);
    ctx.fillText(p2.def.title, 1130, 96);
    ctx.textAlign = 'center';
    // Timer.
    ctx.fillStyle = '#241a33';
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(Math.max(0, Math.ceil(timer / 60))), 640, 64);
    // Round pips.
    for (let i = 0; i < ARENA.roundsToWin; i++) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(560 - i * 26, 100, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(720 + i * 26, 100, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`ROUND ${round}`, 640, 104);
    // Meter bars.
    this.meterBar(ctx, 60, 108, 200, 10, p1);
    this.meterBar(ctx, 1020, 108, 200, 10, p2);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText(p1.meter >= 50 ? 'SPECIAL READY — press H' : 'SPECIAL — H (needs 50 meter)', 60, 136);
    ctx.textAlign = 'right';
    ctx.fillText(p2.meter >= 50 ? 'SPECIAL READY — press /' : 'SPECIAL — / (needs 50 meter)', 1220, 136);
  }

  healthBar(ctx, x, y, w, h, fighter, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 8);
    ctx.fill();
    const ratio = Math.max(0, fighter.health / ARENA.maxHealth);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#ff5a3c');
    grad.addColorStop(0.55, '#ffd23e');
    grad.addColorStop(1, '#7ee081');
    ctx.fillStyle = grad;
    const bw = w * ratio;
    if (flip) {
      roundRect(ctx, x + w - bw, y, bw, h, 6);
    } else {
      roundRect(ctx, x, y, bw, h, 6);
    }
    ctx.fill();
    // Ghost of lost health.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    if (flip) roundRect(ctx, x, y, w - bw, h, 6);
    else roundRect(ctx, x + bw, y, w - bw, h, 6);
    ctx.fill();
  }

  meterBar(ctx, x, y, w, h, fighter) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
    ctx.fill();
    const ratio = fighter.meter / ARENA.maxMeter;
    ctx.fillStyle = ratio >= 0.5 ? fighter.def.specialColor : 'rgba(255,255,255,0.45)';
    roundRect(ctx, x, y, w * ratio, h, 4);
    ctx.fill();
  }

  centerText(ctx, text, y, size, color, sub) {
    ctx.textAlign = 'center';
    ctx.font = `bold ${size}px sans-serif`;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 8;
    ctx.strokeText(text, 640, y);
    ctx.fillStyle = color;
    ctx.fillText(text, 640, y);
    if (sub) {
      ctx.font = '20px sans-serif';
      ctx.strokeText(sub, 640, y + 36);
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(sub, 640, y + 36);
    }
  }
}
