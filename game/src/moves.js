// Ember Clash — moves.js
// Data jurus tiap fighter: startup / active / recovery (frame),
// jangkauan, damage, knockback, biaya meter, dan hitstop.
// Light = cepat & pendek, heavy = lambat & jauh, special = proyektil.

export const MOVES = {
  raka: {
    light: {
      key: 'light', label: 'Ember Slash', startup: 6, active: 4, recovery: 10,
      range: 100, damage: 6, knockback: 4, meterGain: 8, hitstop: 60,
    },
    heavy: {
      key: 'heavy', label: 'Flame Arc', startup: 12, active: 5, recovery: 18,
      range: 135, damage: 12, knockback: 9, meterGain: 12, hitstop: 90,
    },
    special: {
      key: 'special', label: 'Fireball', startup: 14, active: 1, recovery: 20,
      range: 0, damage: 10, knockback: 6, meterGain: 0, meterCost: 50,
      hitstop: 80, projectile: { speed: 9, color: '#ff7a1a', radius: 16 },
    },
  },
  laras: {
    light: {
      key: 'light', label: 'Storm Fan', startup: 7, active: 4, recovery: 11,
      range: 115, damage: 6, knockback: 4, meterGain: 8, hitstop: 60,
    },
    heavy: {
      key: 'heavy', label: 'Gale Sweep', startup: 14, active: 5, recovery: 20,
      range: 160, damage: 12, knockback: 9, meterGain: 12, hitstop: 90,
    },
    special: {
      key: 'special', label: 'Storm Orb', startup: 16, active: 1, recovery: 22,
      range: 0, damage: 10, knockback: 6, meterGain: 0, meterCost: 50,
      hitstop: 80, projectile: { speed: 8, color: '#7fe3ff', radius: 17 },
    },
  },
};
