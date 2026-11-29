// Ember Clash — render.js
// Semua gambar prosedural di canvas: stage "Candi Senja" (langit senja,
// siluet candi + gapura, lentera, lantai batu), fighter vektor
// (jubah, kepala, senjata), HUD (health/meter/timer/pips), partikel,
// banner ronde, dan layar judul/akhir.

import { CFG, STAGE } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t) {
  // Langit senja.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.GROUND_Y + 4);

  // Matahari terbenam + halo.
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(640, 400, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.18)';
  ctx.beginPath();
  ctx.arc(640, 400, 120, 0, Math.PI * 2);
  ctx.fill();

  // Siluet candi jauh (kiri) dan gapura (kanan).
  ctx.fillStyle = STAGE.templeFar;
  drawTemple(ctx, 120, 430, 0.8);
  ctx.fillStyle = STAGE.temple;
  drawTemple(ctx, 980, 400, 1.15);
  drawGate(ctx, 640, 470);

  // Lantai batu + garis perspektif.
  const floor = ctx.createLinearGradient(0, CFG.GROUND_Y, 0, CFG.H);
  floor.addColorStop(0, STAGE.floor);
  floor.addColorStop(1, '#2c1e33');
  ctx.fillStyle = floor;
  ctx.fillRect(0, CFG.GROUND_Y, CFG.W, CFG.H - CFG.GROUND_Y);
  ctx.strokeStyle = STAGE.floorLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = i * 160 + ((t * 0.05) % 160) * 0;
    ctx.beginPath();
    ctx.moveTo(x, CFG.GROUND_Y);
    ctx.lineTo(x - 120, CFG.H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, CFG.GROUND_Y + 52);
  ctx.lineTo(CFG.W, CFG.GROUND_Y + 52);
  ctx.stroke();

  // Lentera menyala di tepi arena.
  drawLantern(ctx, 90, CFG.GROUND_Y - 6, t);
  drawLantern(ctx, CFG.W - 90, CFG.GROUND_Y - 6, t + 40);
}

function drawTemple(ctx, x, baseY, s) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillRect(-70, -150, 140, 150); // badan
  ctx.beginPath(); // atap limas
  ctx.moveTo(-95, -150); ctx.lineTo(0, -215); ctx.lineTo(95, -150); ctx.closePath();
  ctx.fill();
  ctx.fillRect(-46, -265, 92, 52); // tingkat atas
  ctx.beginPath();
  ctx.moveTo(-62, -265); ctx.lineTo(0, -305); ctx.lineTo(62, -265); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 207, 92, 0.85)'; // jendela
  ctx.fillRect(-12, -120, 24, 60);
  ctx.restore();
}

function drawGate(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillRect(-90, -120, 18, 120);
  ctx.fillRect(72, -120, 18, 120);
  ctx.fillRect(-110, -132, 220, 16);
  ctx.fillRect(-95, -160, 190, 12);
  ctx.restore();
}

function drawLantern(ctx, x, y, t) {
  const flick = 0.75 + Math.sin(t * 0.08) * 0.12;
  ctx.save();
  ctx.globalAlpha = flick;
  ctx.fillStyle = STAGE.lantern;
  ctx.beginPath();
  ctx.ellipse(x, y - 34, 16, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a12';
  ctx.fillRect(x - 18, y - 62, 36, 6);
  ctx.fillRect(x - 3, y - 6, 6, 8);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.16 * flick;
  ctx.fillStyle = STAGE.lantern;
  ctx.beginPath();
  ctx.arc(x, y - 34, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- Fighter (vektor) ----
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.state === 'ko') {
    // Terbaring di lantai: badan diputar ~85 derajat dari posisi berdiri.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(dir * 55, 2, 70, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(dir * 1.45);
    ctx.translate(0, -16);
    drawBody(ctx, d, f, t, true);
    ctx.restore();
    return;
  }

  const bob = f.state === 'idle' ? Math.sin(t * 0.06 + f.slot * 2) * 2 : 0;
  const lean = f.state === 'hit' ? -dir * 10 : (f.state === 'attack' ? dir * 4 : 0);
  ctx.translate(lean, bob);
  if (f.state === 'jump') ctx.translate(0, -6);

  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(-lean, -bob + (f.state === 'jump' ? 6 : 0), 44, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  drawBody(ctx, d, f, t, false);
  ctx.restore();
}

function drawBody(ctx, d, f, t, lying) {
  const flash = f.flash > 0;
  const robe = flash ? '#ffffff' : d.robe;
  const dark = flash ? '#ffe9e9' : d.robeDark;
  const dir = f.facing;
  const h = d.height;

  // Jubah (trapesium) + ikat pinggang.
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-26, -h * 0.42);
  ctx.lineTo(26, -h * 0.42);
  ctx.lineTo(38, 0);
  ctx.lineTo(-38, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-27, -h * 0.22, 54, 8);
  // Trim emas di tepi jubah.
  ctx.strokeStyle = d.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -h * 0.42); ctx.lineTo(-38, 0);
  ctx.moveTo(26, -h * 0.42); ctx.lineTo(38, 0);
  ctx.stroke();

  // Kepala + rambut + ikat kepala.
  const hy = -h * 0.42 - 26;
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath();
  ctx.arc(0, hy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.hair;
  ctx.beginPath();
  ctx.arc(0, hy - 4, 20, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-20, hy - 12, 40, 5);
  // Mata (arah hadap).
  ctx.fillStyle = '#1c1026';
  ctx.beginPath();
  ctx.arc(dir * 8, hy - 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Lengan + senjata, tergantung state.
  const armY = -h * 0.42 + 26;
  ctx.strokeStyle = flash ? '#ffffff' : d.skin;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const phase = f.attackPhase();
  if (f.state === 'block') {
    // Tangan terangkat, perisai busur di depan.
    ctx.beginPath();
    ctx.moveTo(0, armY); ctx.lineTo(dir * 30, armY - 8);
    ctx.stroke();
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(dir * 40, armY - 6, 26, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  } else if (phase === 'active' || phase === 'startup') {
    const ext = phase === 'active' ? 1 : 0.45;
    const reach = 34 + ext * 46;
    ctx.beginPath();
    ctx.moveTo(0, armY); ctx.lineTo(dir * reach, armY - 14);
    ctx.stroke();
    drawWeapon(ctx, d, dir * reach, armY - 14, dir, f, ext);
  } else {
    // Lengan santai.
    ctx.beginPath();
    ctx.moveTo(0, armY); ctx.lineTo(dir * 16, armY + 22);
    ctx.stroke();
    drawWeapon(ctx, d, dir * 16, armY + 22, dir, f, 0);
  }
}

function drawWeapon(ctx, d, x, y, dir, f, ext) {
  ctx.save();
  ctx.translate(x, y);
  if (d.id === 'raka') {
    // Pedang api pendek.
    ctx.rotate(dir * (0.5 - ext * 0.9));
    ctx.strokeStyle = '#dfe6ee';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-7, -42); ctx.lineTo(0, -62 - ext * 10); ctx.lineTo(7, -42);
    ctx.closePath(); ctx.fill();
  } else {
    // Kipas badai setengah lingkaran.
    ctx.rotate(dir * (0.3 - ext * 0.5));
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 34, -Math.PI / 2 - 0.7, -Math.PI / 2 + 0.7);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(i * 0.28) * 32, -Math.cos(i * 0.28) * 32);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- Proyektil & partikel ----
export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    for (let i = 0; i < p.trail.length; i++) {
      const tr = p.trail[i];
      ctx.globalAlpha = (i / p.trail.length) * 0.4;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, p.r * (0.4 + 0.6 * (i / p.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    if (pt.shape === 'star') {
      drawStar(ctx, pt.x, pt.y, pt.size, pt.rot);
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawDamageNumbers(ctx, nums) {
  ctx.textAlign = 'center';
  for (const n of nums) {
    ctx.globalAlpha = Math.max(0, n.life / n.maxLife);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(String(n.value), n.x, n.y);
    ctx.fillText(String(n.value), n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----
export function drawHUD(ctx, game) {
  const { p1, p2 } = game;
  ctx.textAlign = 'left';
  // Nama + health bar P1 (kiri).
  drawBar(ctx, 40, 34, 480, 26, p1.hp / CFG.MAX_HP, '#ff5340', false);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 40, 26);
  drawMeter(ctx, 40, 66, 480, 10, p1.meter / CFG.MAX_METER, p1.def.accent);
  drawPips(ctx, 40, 88, p1.wins, p1.def.accent);

  // P2 (kanan, cermin).
  drawBar(ctx, CFG.W - 520, 34, 480, 26, p2.hp / CFG.MAX_HP, '#7f7dff', true);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p2.def.name} — ${p2.def.title}`, CFG.W - 40, 26);
  ctx.textAlign = 'left';
  drawMeter(ctx, CFG.W - 520, 66, 480, 10, p2.meter / CFG.MAX_METER, p2.def.accent);
  drawPips(ctx, CFG.W - 520, 88, p2.wins, p2.def.accent, true);

  // Timer tengah.
  ctx.fillStyle = 'rgba(20,10,30,0.75)';
  rr(ctx, CFG.W / 2 - 52, 22, 104, 56, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd9a0';
  ctx.lineWidth = 2;
  rr(ctx, CFG.W / 2 - 52, 22, 104, 56, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), CFG.W / 2, 62);
  ctx.textAlign = 'left';

  // Ronde.
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${game.round}`, CFG.W / 2, 96);
  ctx.textAlign = 'left';
}

function drawBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) {
    rr(ctx, x + w - fw, y, fw, h, 6);
  } else {
    rr(ctx, x, y, fw, h, 6);
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 6);
  ctx.stroke();
}

function drawMeter(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x, y, Math.max(0, w * frac), h, 5);
  ctx.fill();
}

function drawPips(ctx, x, y, wins, color, rightAlign) {
  for (let i = 0; i < CFG.ROUNDS_TO_WIN; i++) {
    const px = rightAlign ? x + 460 - i * 26 : x + i * 26;
    ctx.beginPath();
    ctx.arc(px + 8, y + 8, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// ---- Banner & layar ----
export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,8,30,0.45)';
  ctx.fillRect(0, 250, CFG.W, 150);
  ctx.font = 'bold 92px sans-serif';
  ctx.fillStyle = color || '#ffd23e';
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 8;
  ctx.strokeText(text, CFG.W / 2, 330);
  ctx.fillText(text, CFG.W / 2, 330);
  if (sub) {
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, CFG.W / 2, 378);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(16,8,28,0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 96px sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 10;
  ctx.strokeText('EMBER CLASH', CFG.W / 2, 190);
  ctx.fillText('EMBER CLASH', CFG.W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Duel di Candi Senja  —  Best of 3', CFG.W / 2, 238);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('P1  A/D gerak · W lompat · S block · F/G/H jurus', CFG.W / 2, 300);
  ctx.fillText('P2  ←/→ gerak · ↑ lompat · ↓ block · J/K/L jurus', CFG.W / 2, 330);

  // Tombol Start (juga area klik).
  const pulse = 0.85 + Math.sin(t * 0.08) * 0.15;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e2481f';
  rr(ctx, CFG.W / 2 - 150, 420, 300, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  rr(ctx, CFG.W / 2 - 150, 420, 300, 64, 12);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('▶  START  (Enter)', CFG.W / 2, 462);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cbb8d6';
  ctx.fillText('Klik tombol atau tekan Enter — P pause · R rematch', CFG.W / 2, 520);
  ctx.textAlign = 'left';
  game.ui.startBtn = { x: CFG.W / 2 - 150, y: 420, w: 300, h: 64 };
}

export function drawMatchEnd(ctx, game, t) {
  const winner = game.matchWinner;
  ctx.fillStyle = 'rgba(16,8,28,0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 8;
  const title = winner ? `${winner.def.name} MENANG!` : 'SERI!';
  ctx.strokeText(title, CFG.W / 2, 250);
  ctx.fillText(title, CFG.W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(
    winner ? `${winner.def.name} — ${winner.def.title}  ·  ${game.p1.wins} : ${game.p2.wins}` : 'Tidak ada pemenang',
    CFG.W / 2, 300,
  );
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Tekan R atau klik Rematch untuk duel ulang', CFG.W / 2, 340);

  const pulse = 0.85 + Math.sin(t * 0.08) * 0.15;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e2481f';
  rr(ctx, CFG.W / 2 - 150, 420, 300, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  rr(ctx, CFG.W / 2 - 150, 420, 300, 64, 12);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('↻  REMATCH  (R)', CFG.W / 2, 462);
  ctx.textAlign = 'left';
  game.ui.rematchBtn = { x: CFG.W / 2 - 150, y: 420, w: 300, h: 64 };
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,6,18,0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('PAUSED', CFG.W / 2, 350);
  ctx.font = '22px sans-serif';
  ctx.fillText('Tekan P / Esc untuk lanjut', CFG.W / 2, 395);
  ctx.textAlign = 'left';
}
