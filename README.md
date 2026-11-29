# Ember Clash — Duel di Candi Senja

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/gryota/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/gryota/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Game fighting 2 pemain di satu layar, dibuat untuk bounty make.fun
`best-two-player-fighting-game-20261129-1200`. Referral: `7mqjt4kw`.

## Cara main

Buka `game/index.html` di Chrome desktop (atau jalankan `node serve.ts`
lalu buka http://localhost:8080/). Tanpa server pun bisa dibuka langsung,
semua file lokal dan offline penuh — tanpa network request.

- **P1 — RAKA, Pendekar Bara:** `A`/`D` gerak, `W` lompat, `S` block,
  `F` light, `G` heavy, `H` special (proyektil api, 50 meter).
- **P2 — LARAS, Penari Badai:** `←`/`→` gerak, `↑` lompat, `↓` block,
  `J` light, `K` heavy, `L` special (proyektil badai, 50 meter).
- Mouse: klik **Start** / **Rematch**, klik saat bertarung untuk pause.
  `Enter` mulai, `P`/`Esc` pause, `R` rematch.

Best-of-3 ronde, timer 60 detik. Block menahan damage jadi chip 1,
meter terisi saat memukul dan dipukul. Ada hitstop, knockback,
partikel hit spark, screen shake, dan SFX sintetis WebAudio.

## Struktur

```
game/
  index.html
  src/
    main.js     # game loop + state machine
    config.js   # tuning & warna
    input.js    # keyboard + mouse
    fighter.js  # Fighter: posisi, state, HP, meter
    moves.js    # data jurus tiap fighter
    combat.js   # hit, block, proyektil, KO
    render.js   # stage, fighter vektor, HUD, banner
    audio.js    # SFX + musik WebAudio
    shots.js    # state scripted ?shot= untuk screenshot
```

Mode screenshot (render asli kode game, state diatur scripted):
`?shot=start` (title), `?shot=fight`, `?shot=special`, `?shot=ko`.

## Lisensi

MIT — lihat `LICENSE`. Semua nama, karakter, dan art original.
