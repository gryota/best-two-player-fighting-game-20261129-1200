// Ember Clash — fighter.js
// Fighter: posisi, fisika sederhana, state machine
// (idle / walk / jump / attack / block / hit / ko), HP, meter, ronde menang.

import { CFG } from './config.js';
import { MOVES } from './moves.js';

export class Fighter {
  constructor(def, slot) {
    this.def = def;
    this.slot = slot; // 0 = P1 (kiri), 1 = P2 (kanan)
    this.reset(0);
  }

  reset(roundStartX) {
    this.x = roundStartX;
    this.y = CFG.GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.slot === 0 ? 1 : -1;
    this.hp = CFG.MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null; // { move, t, hasHit }
    this.blocking = false;
    this.flash = 0; // frame flash putih saat kena hit
    this.onGround = true;
    this.koPose = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko';
  }

  // Mulai jurus; false bila tidak bisa (sibuk / meter kurang / di udara untuk special).
  startAttack(kind) {
    if (this.busy || this.state === 'jump') return false;
    const move = MOVES[this.def.id][kind];
    if (!move) return false;
    if (move.meterCost && this.meter < move.meterCost) return false;
    if (move.meterCost) this.meter -= move.meterCost;
    this.attack = { move, t: 0, hasHit: false };
    this.state = 'attack';
    this.stateT = 0;
    return true;
  }

  takeHit(move, blocked, dir) {
    if (this.state === 'ko') return;
    if (blocked) {
      this.hp = Math.max(0, this.hp - CFG.CHIP_DAMAGE);
      this.vx = dir * 2;
      this.state = 'block';
      this.stateT = 0;
    } else {
      this.hp = Math.max(0, this.hp - move.damage);
      this.vx = dir * move.knockback;
      this.state = 'hit';
      this.stateT = 0;
      this.flash = 6;
      this.attack = null;
    }
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.koPose = 1;
      this.vx = dir * 3;
    }
  }

  addMeter(n) {
    this.meter = Math.max(0, Math.min(CFG.MAX_METER, this.meter + n));
  }

  update(dt) {
    this.stateT += dt;
    if (this.flash > 0) this.flash -= dt;

    // Timer jurus: startup -> active -> recovery -> idle.
    if (this.state === 'attack' && this.attack) {
      this.attack.t += dt;
      const m = this.attack.move;
      if (this.attack.t >= m.startup + m.active + m.recovery) {
        this.attack = null;
        this.state = 'idle';
        this.stateT = 0;
      }
    } else if (this.state === 'hit' && this.stateT >= 12) {
      this.state = 'idle';
      this.stateT = 0;
    } else if (this.state === 'block' && this.stateT >= 8) {
      this.state = 'idle';
      this.stateT = 0;
    }

    // Fisika: gravitasi + gesekan lantai.
    this.vy += CFG.GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= CFG.GROUND_Y) {
      this.y = CFG.GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
    } else {
      this.onGround = false;
    }
    if (this.onGround) this.vx *= 0.82;
    // Tetap di dalam arena.
    this.x = Math.max(50, Math.min(CFG.W - 50, this.x));
  }

  // Frame jurus saat ini: 'startup' | 'active' | 'recovery' | null.
  attackPhase() {
    if (this.state !== 'attack' || !this.attack) return null;
    const m = this.attack.move;
    const t = this.attack.t;
    if (t < m.startup) return 'startup';
    if (t < m.startup + m.active) return 'active';
    return 'recovery';
  }

  // Jangkauan serang yang sedang aktif (tepi depan senjata).
  attackReach() {
    if (this.attackPhase() !== 'active') return 0;
    return this.attack.move.range;
  }
}
