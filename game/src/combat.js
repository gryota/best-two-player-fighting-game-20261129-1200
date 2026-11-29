// Ember Clash — combat.js
// Resolusi pertarungan: jarak serang, block + chip damage, knockback,
// hitstop, meter, proyektil, dan deteksi KO / habis waktu.

import { CFG } from './config.js';

// Satu pukulan jarak dekat: cek jangkauan + arah hadap, sekali per jurus.
export function resolveMelee(attacker, defender, game) {
  const atk = attacker.attack;
  if (!atk || atk.hasHit) return;
  if (attacker.attackPhase() !== 'active') return;
  const move = atk.move;
  if (move.projectile) return; // special ditangani lewat proyektil

  const gap = Math.abs(defender.x - attacker.x);
  const reach = move.range + defender.width / 2;
  const inFront = Math.sign(defender.x - attacker.x) === attacker.facing || gap < 10;
  if (gap > reach || !inFront) return;

  atk.hasHit = true;
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hit';
  const dir = Math.sign(defender.x - attacker.x) || attacker.facing;
  defender.takeHit(move, blocked, dir);
  attacker.addMeter(move.meterGain);
  defender.addMeter(CFG.METER_ON_TAKE_HIT);

  const hx = defender.x - dir * 30;
  const hy = defender.y - defender.height * 0.62;
  if (blocked) {
    game.addSpark(hx, hy, '#9be8ff', 8, 'block');
    game.shake(2);
    game.sfx('block');
  } else {
    game.addSpark(hx, hy, attacker.def.accent, 16, 'hit');
    game.addDamageNumber(hx, hy - 20, move.damage, blocked);
    game.hitstop = move.hitstop;
    game.shake(move.damage >= 12 ? CFG.SHAKE_HEAVY : 3);
    game.sfx('hit');
  }
}

// Proyektil: gerak, tabrak lawan, atau hilang di tepi layar.
export function updateProjectiles(game, dt) {
  for (const p of game.projectiles) {
    p.x += p.vx * dt;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 8) p.trail.shift();
    const target = p.owner === game.p1 ? game.p2 : game.p1;
    if (target.state !== 'ko' && Math.abs(target.x - p.x) < target.width / 2 + p.r
        && p.y > target.y - target.height && p.y < target.y + 10) {
      const blocked = target.blocking && target.onGround;
      const dir = Math.sign(p.vx) || 1;
      target.takeHit(p.move, blocked, dir);
      target.addMeter(CFG.METER_ON_TAKE_HIT);
      game.addSpark(p.x, p.y, p.color, 14, blocked ? 'block' : 'hit');
      if (!blocked) {
        game.addDamageNumber(p.x, p.y - 24, p.move.damage, false);
        game.hitstop = p.move.hitstop;
        game.shake(4);
      }
      game.sfx(blocked ? 'block' : 'hit');
      p.dead = true;
    }
    if (p.x < -40 || p.x > CFG.W + 40) p.dead = true;
  }
  game.projectiles = game.projectiles.filter((p) => !p.dead);
}

// Luncurkan proyektil saat frame active special tercapai.
export function maybeLaunchProjectile(attacker, game) {
  const atk = attacker.attack;
  if (!atk || atk.hasHit || !atk.move.projectile) return;
  if (attacker.attackPhase() !== 'active') return;
  atk.hasHit = true;
  const m = atk.move.projectile;
  game.projectiles.push({
    owner: attacker,
    move: atk.move,
    x: attacker.x + attacker.facing * 55,
    y: attacker.y - attacker.height * 0.6,
    vx: attacker.facing * m.speed,
    r: m.radius,
    color: m.color,
    trail: [],
    dead: false,
  });
  game.sfx('fire');
}

// Siapa pemenang ronde: null bila ronde masih jalan.
export function roundWinner(game) {
  if (game.p1.hp <= 0 && game.p2.hp <= 0) return 'draw';
  if (game.p1.hp <= 0) return game.p2;
  if (game.p2.hp <= 0) return game.p1;
  if (game.timer <= 0) {
    if (game.p1.hp === game.p2.hp) return 'draw';
    return game.p1.hp > game.p2.hp ? game.p1 : game.p2;
  }
  return null;
}
