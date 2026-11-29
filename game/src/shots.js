// Ember Clash — shots.js
// Mode demo screenshot: ?shot=start|fight|special|ko
// State diatur scripted & deterministik (posisi/HP/pose), tanpa input pemain.
// Render tetap 100% dari kode game yang sama — hanya state awal yang diatur.
// Dipanggil sekali saat load; game lalu dibekukan (frozen) agar tiap
// screenshot stabil dan dapat diulang.

import { CFG } from './config.js';

export function setupShot(game, name) {
  game.shot = name;
  game.frozen = true;

  if (name === 'start') {
    // Title screen: dua fighter berpose di arena, HP penuh.
    game.state = 'title';
    game.p1.x = 380; game.p1.y = CFG.GROUND_Y; game.p1.facing = 1;
    game.p1.state = 'idle'; game.p1.stateT = 0;
    game.p2.x = 900; game.p2.y = CFG.GROUND_Y; game.p2.facing = -1;
    game.p2.state = 'idle'; game.p2.stateT = 0;
    game.p1.hp = CFG.MAX_HP; game.p2.hp = CFG.MAX_HP;
    game.p1.meter = 0; game.p2.meter = 0;
    return;
  }

  if (name === 'fight') {
    // Mid-fight: Raka light aktif + hit spark di Laras, HP berkurang.
    game.state = 'fight';
    game.p1.x = 560; game.p1.y = CFG.GROUND_Y; game.p1.facing = 1;
    game.p2.x = 700; game.p2.y = CFG.GROUND_Y; game.p2.facing = -1;
    game.p1.hp = 72; game.p2.hp = 58;
    game.p1.meter = 34; game.p2.meter = 61;
    game.p1.startAttack('light');
    game.p1.attack.t = 7; // frame active
    game.p2.state = 'hit'; game.p2.stateT = 4; game.p2.flash = 6;
    game.p2.vx = 2;
    game.addSpark(668, CFG.GROUND_Y - 92, '#ff7a1a', 16, 'hit');
    game.addSpark(676, CFG.GROUND_Y - 78, '#ffd23e', 8, 'star');
    game.addDamageNumber(676, CFG.GROUND_Y - 128, 6, false);
    game.timer = 41;
    return;
  }

  if (name === 'special') {
    // Proyektil api Raka meluncur, Laras block, meter Raka terisi.
    game.state = 'fight';
    game.p1.x = 420; game.p1.y = CFG.GROUND_Y; game.p1.facing = 1;
    game.p2.x = 860; game.p2.y = CFG.GROUND_Y; game.p2.facing = -1;
    game.p1.hp = 88; game.p2.hp = 64;
    game.p1.meter = 62; game.p2.meter = 50; // 62 agar biaya special 50 lolos, sisa 12
    game.p1.startAttack('special');
    if (game.p1.attack) game.p1.attack.t = 15; // frame active -> proyektil sudah meluncur
    game.projectiles.push({
      owner: game.p1,
      move: { damage: 10, hitstop: 80 },
      x: 640, y: CFG.GROUND_Y - 92,
      vx: 9, r: 16, color: '#ff7a1a',
      trail: [
        { x: 560, y: CFG.GROUND_Y - 92 }, { x: 580, y: CFG.GROUND_Y - 92 },
        { x: 600, y: CFG.GROUND_Y - 92 }, { x: 620, y: CFG.GROUND_Y - 92 },
      ],
      dead: false,
    });
    game.p2.state = 'block'; game.p2.stateT = 3; game.p2.blocking = true;
    game.timer = 33;
    return;
  }

  if (name === 'ko') {
    // Banner K.O. + pemenang: Raka menang ronde, Laras KO terbaring.
    game.state = 'round_end';
    game.roundEndT = 40;
    game.koBanner = true;
    game.p1.x = 540; game.p1.y = CFG.GROUND_Y; game.p1.facing = 1;
    game.p2.x = 760; game.p2.y = CFG.GROUND_Y; game.p2.facing = -1;
    game.p1.hp = 45; game.p2.hp = 0;
    game.p1.meter = 78; game.p2.meter = 20;
    game.p1.wins = 1; game.p2.wins = 0;
    game.p1.state = 'idle'; game.p1.stateT = 0;
    game.p2.state = 'ko'; game.p2.stateT = 30; game.p2.koPose = 1;
    game.matchWinner = null;
    game.timer = 18;
    return;
  }

  // Nama shot tak dikenal: kembali ke title normal.
  game.frozen = false;
  game.state = 'title';
}
