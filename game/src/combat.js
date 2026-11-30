// Combat resolution: reach checks, blocked hits, hit-stop, sparks and
// floating damage numbers. Called once per frame while a round runs.
import { FIGHTER_WIDTH } from './fighter.js';

export class Combat {
  constructor() {
    this.hitStop = 0; // frames the whole fight freezes after a clean hit
    this.shake = 0; // screen-shake strength, decays per frame
    this.sparks = []; // {x, y, vx, vy, life, color, size}
    this.floaters = []; // {x, y, text, life, color}
    this.events = []; // one-frame sound cues consumed by main.js
  }

  // The reach of an attack: from the attacker's chest, in facing direction.
  attackReach(attacker) {
    const a = attacker.attack;
    if (!a) return null;
    const front = attacker.x + (FIGHTER_WIDTH / 2) * attacker.facing;
    const reach = front + a.move.range * attacker.facing;
    return {
      from: Math.min(front, reach),
      to: Math.max(front, reach),
      yTop: attacker.y - 132,
      yBottom: attacker.y - 20,
    };
  }

  inRange(attacker, defender) {
    const box = this.attackReach(attacker);
    if (!box) return false;
    const overlap =
      defender.hurtRight >= box.from &&
      defender.hurtLeft <= box.to;
    const vertical =
      defender.y - 132 <= box.yBottom && defender.y >= box.yTop - 40;
    return overlap && vertical;
  }

  resolve(attacker, defender) {
    const a = attacker.attack;
    if (!a || a.hasHit || a.phase !== 'active') return;
    if (!this.inRange(attacker, defender)) return;
    a.hasHit = true;
    const blocked = defender.blocking && defender.onGround && defender.state !== 'ko';
    defender.takeHit(a.move, blocked);
    attacker.meter = Math.min(100, attacker.meter + a.move.meterGain);
    const hitX = defender.x - defender.facing * 20;
    const hitY = defender.y - 95;
    if (blocked) {
      this.events.push('block');
      this.spawnSparks(hitX, hitY, '#bfe9ff', 8, 3);
      this.floaters.push({ x: hitX, y: hitY - 30, text: 'BLOCK', life: 40, color: '#bfe9ff' });
      this.hitStop = 3;
    } else {
      this.events.push(a.kind === 'kick' || a.kind === 'special' ? 'heavyHit' : 'hit');
      this.spawnSparks(hitX, hitY, attacker.def.accent, a.kind === 'jab' ? 12 : 20, a.kind === 'jab' ? 4 : 6);
      this.floaters.push({
        x: hitX,
        y: hitY - 30,
        text: `-${a.move.damage}`,
        life: 45,
        color: '#ffffff',
      });
      this.hitStop = a.kind === 'jab' ? 4 : 7;
      this.shake = a.kind === 'special' ? 9 : 5;
      if (defender.health <= 0) this.events.push('ko');
    }
  }

  spawnSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random() * 0.6) * speed;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 1,
        life: 18 + Math.random() * 10,
        maxLife: 28,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  update() {
    if (this.hitStop > 0) this.hitStop--;
    if (this.shake > 0) this.shake *= 0.88;
    for (const s of this.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.25;
      s.life--;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const f of this.floaters) {
      f.y -= 1.1;
      f.life--;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  get frozen() { return this.hitStop > 0; }
}
