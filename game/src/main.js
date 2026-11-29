// Ember Clash — main.js
// Game loop + state machine: title -> intro -> fight -> round_end ->
// match_end. Mengikat input, fighter, combat, render, audio, dan shots.

import { CFG, FIGHTER_DEFS } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { Fighter } from './fighter.js';
import { resolveMelee, updateProjectiles, maybeLaunchProjectile, roundWinner } from './combat.js';
import { AudioEngine } from './audio.js';
import {
  drawStage, drawFighter, drawProjectiles, drawParticles, drawDamageNumbers,
  drawHUD, drawBanner, drawTitle, drawMatchEnd, drawPaused,
} from './render.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class Game {
  constructor() {
    this.input = new Input(canvas);
    this.audio = new AudioEngine();
    this.p1 = new Fighter(FIGHTER_DEFS.raka, 0);
    this.p2 = new Fighter(FIGHTER_DEFS.laras, 1);
    this.state = 'title'; // title | intro | fight | round_end | match_end
    this.round = 1;
    this.timer = CFG.ROUND_TIME;
    this.timerAcc = 0;
    this.introT = 0;
    this.roundEndT = 0;
    this.matchWinner = null;
    this.projectiles = [];
    this.particles = [];
    this.damageNums = [];
    this.hitstop = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.paused = false;
    this.koBanner = false;
    this.frame = 0;
    this.frozen = false; // mode ?shot=: simulasi dibekukan
    this.shot = null;
    this.ui = { startBtn: null, rematchBtn: null };
    this.slowmo = 0;
    this.resetPositions();
  }

  resetPositions() {
    this.p1.reset(430);
    this.p2.reset(850);
    this.p1.facing = 1;
    this.p2.facing = -1;
    this.projectiles = [];
    this.particles = [];
    this.damageNums = [];
    this.timer = CFG.ROUND_TIME;
    this.timerAcc = 0;
  }

  startMatch() {
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.round = 1;
    this.matchWinner = null;
    this.startRound();
  }

  startRound() {
    this.resetPositions();
    this.state = 'intro';
    this.introT = 0;
    this.koBanner = false;
    this.audio.play('round');
  }

  sfx(name) { this.audio.play(name); }

  shake(mag) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = 10;
  }

  addSpark(x, y, color, n, shape) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14 + Math.random() * 10, maxLife: 24,
        size: shape === 'star' ? 9 + Math.random() * 6 : 3 + Math.random() * 4,
        color, shape: shape === 'star' ? 'star' : 'dot',
        rot: Math.random() * Math.PI,
      });
    }
  }

  addDamageNumber(x, y, value) {
    this.damageNums.push({ x, y, value, life: 28, maxLife: 28 });
  }

  inRect(x, y, r) {
    return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  handleFighterInput(f, map) {
    if (f.busy || f.state === 'ko') return;
    const axis = this.input.axis(map);
    if (axis !== 0) {
      f.vx = axis * f.def.speed;
      if (f.onGround && f.state === 'idle') { f.state = 'walk'; f.stateT = 0; }
    } else if (f.onGround && f.state === 'walk') {
      f.state = 'idle'; f.stateT = 0;
    }
    f.blocking = this.input.isHeld(map.block) && f.onGround;
    if (f.blocking && f.state === 'idle') { f.state = 'block'; f.stateT = 0; }
    if (!f.blocking && f.state === 'block') { f.state = 'idle'; f.stateT = 0; }

    if (this.input.wasPressed(map.jump) && f.onGround) {
      f.vy = f.def.jumpV;
      f.state = 'jump';
      f.stateT = 0;
      this.audio.play('jump');
    }
    if (this.input.wasPressed(map.light)) f.startAttack('light');
    else if (this.input.wasPressed(map.heavy)) { if (f.startAttack('heavy')) this.audio.play('heavy'); }
    else if (this.input.wasPressed(map.special)) f.startAttack('special');
  }

  update(dt) {
    this.frame += dt;
    if (this.paused) return;

    // Hitstop membekukan simulasi sesaat (feel pukulan).
    if (this.hitstop > 0) { this.hitstop -= dt; return; }

    const slow = this.slowmo > 0 ? 0.35 : 1;
    if (this.slowmo > 0) this.slowmo -= dt;
    const sdt = Math.max(1, Math.round(dt * slow));

    if (this.state === 'intro') {
      this.introT += dt;
      if (this.introT > 100) { this.state = 'fight'; }
    } else if (this.state === 'fight') {
      // Timer ronde (1 detik = 60 frame).
      this.timerAcc += sdt;
      if (this.timerAcc >= 60) { this.timerAcc -= 60; this.timer -= 1; }

      // Arah hadap mengikuti lawan.
      this.p1.facing = this.p2.x >= this.p1.x ? 1 : -1;
      this.p2.facing = this.p1.x >= this.p2.x ? 1 : -1;

      this.handleFighterInput(this.p1, P1_KEYS);
      this.handleFighterInput(this.p2, P2_KEYS);

      this.p1.update(sdt);
      this.p2.update(sdt);
      maybeLaunchProjectile(this.p1, this);
      maybeLaunchProjectile(this.p2, this);
      resolveMelee(this.p1, this.p2, this);
      resolveMelee(this.p2, this.p1, this);
      updateProjectiles(this, sdt);

      const winner = roundWinner(this);
      if (winner) this.endRound(winner);
    } else if (this.state === 'round_end') {
      this.roundEndT += dt;
      this.p1.update(sdt);
      this.p2.update(sdt);
      updateProjectiles(this, sdt);
      if (this.roundEndT > 150) {
        if (this.matchWinner) {
          this.state = 'match_end';
        } else {
          this.round += 1;
          this.startRound();
        }
      }
    }

    // Partikel & damage number jalan terus.
    for (const pt of this.particles) {
      pt.x += pt.vx * sdt;
      pt.y += pt.vy * sdt;
      pt.vy += 0.12 * sdt;
      pt.life -= sdt;
      pt.rot += 0.1 * sdt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const n of this.damageNums) { n.y -= 0.8 * sdt; n.life -= sdt; }
    this.damageNums = this.damageNums.filter((n) => n.life > 0);

    if (this.shakeT > 0) this.shakeT -= dt;
    else this.shakeMag = 0;
  }

  endRound(winner) {
    this.state = 'round_end';
    this.roundEndT = 0;
    this.koBanner = true;
    this.slowmo = 40;
    this.shake(CFG.SHAKE_KO);
    this.audio.play('ko');
    if (winner === 'draw') {
      this.koBanner = false;
      return;
    }
    winner.wins += 1;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateT = 0;
    loser.koPose = 1;
    if (winner.wins >= CFG.ROUNDS_TO_WIN) this.matchWinner = winner;
  }

  updateMenus() {
    const inp = this.input;
    if (inp.wasPressed('Enter') || inp.wasPressed('NumpadEnter')) {
      if (this.state === 'title') { this.audio.ensure(); this.audio.startMusic(); this.startMatch(); }
      else if (this.state === 'match_end') this.startMatch();
    }
    if (inp.wasPressed('KeyR') && (this.state === 'match_end' || this.state === 'round_end')) {
      this.startMatch();
    }
    if ((inp.wasPressed('KeyP') || inp.wasPressed('Escape')) && this.state === 'fight') {
      this.paused = !this.paused;
    }
    if (inp.clicked) {
      if (this.state === 'title' && this.inRect(inp.mouseX, inp.mouseY, this.ui.startBtn)) {
        this.audio.ensure(); this.audio.startMusic(); this.startMatch();
      } else if (this.state === 'match_end' && this.inRect(inp.mouseX, inp.mouseY, this.ui.rematchBtn)) {
        this.startMatch();
      } else if (this.state === 'fight') {
        this.paused = !this.paused;
      }
    }
  }

  render() {
    ctx.save();
    if (this.shakeMag > 0) {
      ctx.translate((Math.random() - 0.5) * this.shakeMag * 2, (Math.random() - 0.5) * this.shakeMag * 2);
    }
    drawStage(ctx, this.frame);

    if (this.state === 'title') {
      // Fighter berpose di belakang panel judul (kecuali mode shot start
      // yang tetap menampilkan mereka lewat state title juga).
      drawFighter(ctx, this.p1, this.frame);
      drawFighter(ctx, this.p2, this.frame);
      drawTitle(ctx, this, this.frame);
    } else {
      drawFighter(ctx, this.p2, this.frame); // P2 dulu agar P1 di depan saat overlap
      drawFighter(ctx, this.p1, this.frame);
      drawProjectiles(ctx, this.projectiles);
      drawParticles(ctx, this.particles);
      drawDamageNumbers(ctx, this.damageNums);
      drawHUD(ctx, this);
      if (this.state === 'intro') {
        const txt = this.introT < 55 ? `ROUND ${this.round}` : 'FIGHT!';
        drawBanner(ctx, txt, this.introT < 55 ? 'Siap…' : '', '#ffd23e');
      }
      if (this.state === 'round_end' && this.koBanner) {
        drawBanner(ctx, 'K.O.', this.matchWinner ? `${this.matchWinner.def.name} menang ronde ini!` : '', '#ff5340');
      }
      if (this.state === 'match_end') drawMatchEnd(ctx, this, this.frame);
      if (this.paused) drawPaused(ctx);
    }
    ctx.restore();
  }

  loop() {
    if (!this.frozen) {
      this.update(1);
      this.updateMenus();
    }
    this.render();
    this.input.endFrame();
    requestAnimationFrame(() => this.loop());
  }
}

const game = new Game();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) setupShot(game, shot);
game.loop();
