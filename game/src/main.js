// Ember & Rime — game loop and match flow: title, round intros, the
// fight, round ends and the match result. Fixed 60 Hz simulation.
import { VIEW, ARENA, FIGHTERS } from './config.js';
import { Fighter } from './fighter.js';
import { Combat } from './combat.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Ambient } from './particles.js';
import { Renderer } from './render.js';

const STEP_MS = 1000 / 60;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.sound = new SoundBank();
    this.combat = new Combat();
    this.ambient = new Ambient(VIEW.width, VIEW.height, ARENA.groundY);
    this.p1 = new Fighter(FIGHTERS.ash, 420, 1);
    this.p2 = new Fighter(FIGHTERS.rime, 860, -1);
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.round = 1;
    this.timer = ARENA.roundTimeSeconds * 60;
    this.announcement = '';
    this.announcementSub = '';
    this.winner = null;
    this.roundWinner = null;
    this.paused = false;
    this.frame = 0;
    this.last = 0;
    this.acc = 0;
    this.input.onFirstGesture = () => this.sound.unlock();
    // Read-only handle for play-testing and screenshots.
    window.__fightGame = this;
  }

  start() {
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (!this.last) this.last = now;
      this.acc += Math.min(100, now - this.last);
      this.last = now;
      while (this.acc >= STEP_MS) {
        this.acc -= STEP_MS;
        this.step();
      }
      this.draw();
    };
    requestAnimationFrame(loop);
  }

  setPhase(phase, announcement = '', sub = '') {
    this.phase = phase;
    this.phaseTime = 0;
    this.announcement = announcement;
    this.announcementSub = sub;
  }

  beginRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.timer = ARENA.roundTimeSeconds * 60;
    this.roundWinner = null;
    this.setPhase('intro', `ROUND ${this.round}`, 'First to take 2 rounds wins the match');
    this.sound.round();
  }

  beginMatch() {
    this.round = 1;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.beginRound();
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    winner.roundsWon++;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateTime = 0;
    this.setPhase('roundEnd', reason === 'ko' ? 'K.O.!' : 'TIME UP!', `${winner.def.name} takes round ${this.round}`);
    this.sound.ko();
  }

  endMatch() {
    this.winner = this.roundWinner;
    this.setPhase('matchEnd', `${this.winner.def.name} WINS THE MATCH`, 'Press R or click REMATCH to fight again');
  }

  step() {
    this.frame++;
    this.phaseTime++;
    this.input.tick();
    this.ambient.update();
    if (this.input.consume('KeyP') && this.phase === 'fight') this.paused = !this.paused;
    if (this.input.consume('KeyM')) this.sound.toggleMute();
    if (this.paused) return;

    if (this.phase === 'title') {
      // Pose the fighters wide so the controls text stays readable.
      this.p1.x = 300;
      this.p2.x = 980;
      this.idlePose();
      if (this.input.consume('Enter') || this.input.consume('Space') || this.input.consumeClick()) {
        this.sound.select();
        this.beginMatch();
      }
      return;
    }

    if (this.phase === 'intro') {
      this.idlePose();
      if (this.phaseTime > 75) {
        this.setPhase('fight', 'FIGHT!', '');
        this.sound.round();
      }
      return;
    }

    if (this.phase === 'fight') {
      if (this.combat.frozen) {
        this.combat.update();
        return;
      }
      this.timer--;
      this.sound.musicTick();
      const s1 = this.input.playerState('p1');
      const s2 = this.input.playerState('p2');
      this.p1.update(s1, this.p2);
      this.p2.update(s2, this.p1);
      this.separate();
      this.combat.resolve(this.p1, this.p2);
      this.combat.resolve(this.p2, this.p1);
      this.combat.update();
      for (const e of this.combat.drainEvents()) {
        if (e === 'hit') this.sound.hit();
        else if (e === 'heavyHit') this.sound.heavyHit();
        else if (e === 'block') this.sound.block();
        else if (e === 'ko') this.sound.ko();
      }
      if (this.p1.health <= 0) this.endRound(this.p2, 'ko');
      else if (this.p2.health <= 0) this.endRound(this.p1, 'ko');
      else if (this.timer <= 0) {
        const winner = this.p1.health === this.p2.health
          ? (this.p1.meter >= this.p2.meter ? this.p1 : this.p2)
          : (this.p1.health > this.p2.health ? this.p1 : this.p2);
        this.endRound(winner, 'time');
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      this.combat.update();
      if (this.phaseTime > 130) {
        if (this.roundWinner.roundsWon >= ARENA.roundsToWin) this.endMatch();
        else {
          this.round++;
          this.beginRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      if (this.input.consume('KeyR') || this.input.consumeClick()) {
        this.sound.select();
        this.beginMatch();
      }
    }
  }

  // Fighters cannot walk through each other.
  separate() {
    const minGap = 58;
    const dx = this.p2.x - this.p1.x;
    if (Math.abs(dx) < minGap) {
      const push = (minGap - Math.abs(dx)) / 2;
      const sign = dx >= 0 ? 1 : -1;
      this.p1.x = Math.max(ARENA.left, this.p1.x - push * sign);
      this.p2.x = Math.min(ARENA.right, this.p2.x + push * sign);
    }
  }

  idlePose() {
    this.p1.state = 'idle';
    this.p2.state = 'idle';
    this.p1.facing = 1;
    this.p2.facing = -1;
    this.p1.walkCycle = 0;
    this.p2.walkCycle = 0;
  }

  draw() {
    const ctx = this.renderer.ctx;
    ctx.save();
    if (this.combat.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.combat.shake, (Math.random() - 0.5) * this.combat.shake);
    }
    this.renderer.drawStage(ctx, this.frame);
    this.ambient.draw(ctx);
    this.renderer.drawFighter(ctx, this.p1);
    this.renderer.drawFighter(ctx, this.p2);
    this.renderer.drawSparks(ctx, this.combat);
    ctx.restore();

    if (this.phase === 'title') {
      this.drawTitle(ctx);
      return;
    }
    this.renderer.drawHud(ctx, this);
    if (this.phase === 'intro' && this.phaseTime > 10) {
      const pop = Math.min(1, this.phaseTime / 12);
      ctx.save();
      ctx.translate(640, 300);
      ctx.scale(pop, pop);
      ctx.translate(-640, -300);
      this.renderer.centerText(ctx, this.announcement, 300, 84, '#ffd23e', this.announcementSub);
      ctx.restore();
    }
    if (this.phase === 'fight' && this.phaseTime < 45) {
      this.renderer.centerText(ctx, 'FIGHT!', 300, 84, '#ffd23e', '');
    }
    if (this.phase === 'roundEnd') {
      this.renderer.centerText(ctx, this.announcement, 280, 92, '#ff5a3c', this.announcementSub);
    }
    if (this.phase === 'matchEnd') {
      ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
      ctx.fillRect(0, 180, VIEW.width, 220);
      this.renderer.centerText(ctx, this.announcement, 280, 72, '#ffd23e', this.announcementSub);
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      const label = 'REMATCH — click or press R';
      ctx.fillText(label, 640, 360);
      if (this.paused) this.renderer.centerText(ctx, 'PAUSED', 360, 48, '#ffffff', 'Press P to resume');
    }
    if (this.paused && this.phase === 'fight') {
      this.renderer.centerText(ctx, 'PAUSED', 360, 48, '#ffffff', 'Press P to resume · M to mute');
    }
  }

  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(20, 10, 40, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 10;
    ctx.strokeText('EMBER & RIME', 640, 190);
    const grad = ctx.createLinearGradient(300, 120, 980, 190);
    grad.addColorStop(0, '#ff7a1a');
    grad.addColorStop(0.5, '#ffd23e');
    grad.addColorStop(1, '#7fd4ff');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER & RIME', 640, 190);
    ctx.font = '28px sans-serif';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('A two-player fighting game — one screen, one winner', 640, 240);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = this.frame % 60 < 40 ? '#ffd23e' : '#ffffff';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 330);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#eaf7ff';
    ctx.fillText('P1 — A / D move · W jump · S block · F jab · G kick · H special', 640, 470);
    ctx.fillText('P2 — ← / → move · ↑ jump · ↓ block · , jab · . kick · / special', 640, 502);
    ctx.fillText('Best of 3 rounds · 60 seconds a round · P pause · M mute', 640, 534);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('An original game — all art, names and sounds made for this bounty', 640, 690);
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
game.start();
