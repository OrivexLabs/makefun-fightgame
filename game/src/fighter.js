// One fighter: position, physics, state machine and the move data of the
// attack currently in flight. Combat resolution lives in combat.js.
import { ARENA, MOVES } from './config.js';

export const FIGHTER_WIDTH = 64;
export const FIGHTER_HEIGHT = 132;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | crouch | attack | block | hit | ko
    this.stateTime = 0;
    this.attack = null; // { kind, move, hasHit, phase }
    this.walkCycle = 0;
    this.blocking = false;
    this.onGround = true;
    this.koFall = 0;
  }

  get centerX() { return this.x; }
  get hurtLeft() { return this.x - FIGHTER_WIDTH / 2; }
  get hurtRight() { return this.x + FIGHTER_WIDTH / 2; }

  reset(x, facing) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this.attack = null;
    this.blocking = false;
    this.onGround = true;
    this.koFall = 0;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko';
  }

  startAttack(kind) {
    const move = MOVES[kind];
    if (kind === 'special' && this.meter < move.meterCost) return false;
    if (kind === 'special') this.meter -= move.meterCost;
    this.attack = { kind, move, hasHit: false, phase: 'startup', phaseTime: 0 };
    this.state = 'attack';
    this.stateTime = 0;
    if (kind === 'special') this.vx = move.lunge * this.facing;
    return true;
  }

  // Advance the attack clock; returns the current phase name.
  advanceAttack() {
    const a = this.attack;
    if (!a) return null;
    a.phaseTime++;
    const total = a.move.startup + a.move.active + a.move.recovery;
    if (a.phaseTime <= a.move.startup) a.phase = 'startup';
    else if (a.phaseTime <= a.move.startup + a.move.active) a.phase = 'active';
    else a.phase = 'recovery';
    if (a.phaseTime >= total) {
      this.attack = null;
      if (this.state === 'attack') {
        this.state = 'idle';
        this.stateTime = 0;
      }
      return 'done';
    }
    return a.phase;
  }

  takeHit(move, blocked) {
    if (this.state === 'ko') return;
    if (blocked) {
      this.health = Math.max(0, this.health - move.chip);
      this.state = 'hit';
      this.stateTime = 0;
      this.hitstunLeft = move.blockstun;
      this.blocking = true;
    } else {
      this.health = Math.max(0, this.health - move.damage);
      this.state = 'hit';
      this.stateTime = 0;
      this.hitstunLeft = move.hitstun;
      this.blocking = false;
    }
    // Pushed away from the attacker: facing points at the attacker.
    this.vx = -move.knockback * this.facing;
    this.attack = null;
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateTime = 0;
      this.koFall = 0;
    }
  }

  update(input, opponent) {
    this.stateTime++;
    // Face the opponent while free to act.
    if (!this.busy) this.facing = opponent.x >= this.x ? 1 : -1;

    if (this.state === 'ko') {
      this.koFall = Math.min(1, this.koFall + 0.06);
      this.vx *= 0.9;
      this.x += this.vx;
      this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
      return;
    }

    if (this.state === 'hit') {
      this.hitstunLeft--;
      this.x += this.vx;
      this.vx *= 0.86;
      this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
      if (this.hitstunLeft <= 0 && this.state === 'hit') {
        this.state = 'idle';
        this.stateTime = 0;
        this.blocking = false;
      }
      return;
    }

    if (this.state === 'attack') {
      this.advanceAttack();
      this.x += this.vx;
      if (this.attack && this.attack.kind === 'special') this.vx *= 0.88;
      else this.vx = 0;
      this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
      return;
    }

    // Free to act.
    const toward = input.right ? 1 : input.left ? -1 : 0;
    const wantBlock = input.block && this.onGround;
    // Blocking means holding away from the opponent (or the block key).
    const holdingAway = (this.facing === 1 && input.left) || (this.facing === -1 && input.right);
    this.blocking = (wantBlock || holdingAway) && this.onGround;

    if (!this.onGround) {
      this.state = 'jump';
    } else if (this.blocking) {
      this.state = 'block';
    } else if (toward !== 0) {
      this.state = 'walk';
      this.walkCycle += 0.22;
    } else {
      this.state = 'idle';
    }

    if (input.jump && this.onGround && !this.blocking) {
      this.vy = ARENA.jumpVelocity;
      this.onGround = false;
      this.state = 'jump';
    }

    if (this.onGround) {
      this.vx = toward * ARENA.walkSpeed * this.def.speed;
      if (this.blocking) this.vx = 0;
    }

    // Attacks only start on the ground, or a jab in the air.
    if (input.special) this.startAttack('special');
    else if (input.kick && this.onGround) this.startAttack('kick');
    else if (input.jab) this.startAttack('jab');

    // Gravity and floor.
    this.vy += ARENA.gravity;
    this.y += this.vy;
    this.x += this.vx;
    if (this.y >= ARENA.groundY) {
      this.y = ARENA.groundY;
      this.vy = 0;
      this.onGround = true;
    }
    this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
  }
}
