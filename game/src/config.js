// Ember Clash — config.js
// Tuning pusat: kecepatan, damage, range, timing, warna.
// Semua angka di sini dipakai moves.js / fighter.js / combat.js / render.js.

export const CFG = {
  W: 1280,
  H: 720,
  GROUND_Y: 560,
  GRAVITY: 0.9,
  WALK_SPEED: 4.4,
  JUMP_V: -15.5,
  ROUND_TIME: 60,
  MAX_HP: 100,
  MAX_METER: 100,
  ROUNDS_TO_WIN: 2,
  HITSTOP_LIGHT: 60,
  HITSTOP_HEAVY: 90,
  HITSTOP_KO: 320,
  SHAKE_HEAVY: 7,
  SHAKE_KO: 12,
  CHIP_DAMAGE: 1,
  METER_ON_HIT: 8,
  METER_ON_TAKE_HIT: 6,
  PROJECTILE_SPEED: 9,
};

// Identitas tiap fighter: warna, jangkauan, dan rasa geraknya.
export const FIGHTER_DEFS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Pendekar Bara',
    robe: '#e2481f',
    robeDark: '#8f2410',
    trim: '#ffb347',
    skin: '#f2c89b',
    hair: '#2b1608',
    accent: '#ff7a1a',
    speed: 4.6,
    jumpV: -15.5,
    height: 148,
    width: 64,
  },
  laras: {
    id: 'laras',
    name: 'LARAS',
    title: 'Penari Badai',
    robe: '#5b4bd6',
    robeDark: '#2e2378',
    trim: '#9be8ff',
    skin: '#f6d3a8',
    hair: '#120d2e',
    accent: '#7fe3ff',
    speed: 4.0,
    jumpV: -16.5,
    height: 152,
    width: 62,
  },
};

// Warna stage "Candi Senja".
export const STAGE = {
  skyTop: '#2b1a4e',
  skyMid: '#b34a6e',
  skyLow: '#ff8c42',
  sun: '#ffd9a0',
  temple: '#241533',
  templeFar: '#3a2350',
  floor: '#4a3550',
  floorLine: '#6b4d6e',
  lantern: '#ffcf5c',
};
