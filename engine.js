/* Lights Out — pembuat papan & pemecah (klasik, Silang, Tiga Warna).
   Papan Pemula, Sedang, dan Sulit nomor 1–15 memakai seed yang sama dengan Arena Logika. */
(function (root) {
  'use strict';
  function hashStr(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return (h >>> 0) || 1; }
  function rng(seed) { let a = typeof seed === 'number' ? seed >>> 0 : hashStr(String(seed)); return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nb4(i, w, h) { const r = (i / w) | 0, c = i % w, o = []; if (r > 0) o.push(i - w); if (r < h - 1) o.push(i + w); if (c > 0) o.push(i - 1); if (c < w - 1) o.push(i + 1); return o; }

  // Pemecah klasik (sama persis dengan Arena)
  function loSolve(n, on) {
    const N = n * n, rows = [];
    for (let i = 0; i < N; i++) { const row = new Uint8Array(N + 1); row[i] = 1; for (const j of nb4(i, n, n)) row[j] = 1; row[N] = on[i] ? 1 : 0; rows.push(row); }
    // matriks simetris: kolom j = efek tombol j pada sel i
    const piv = []; let r = 0;
    for (let c = 0; c < N && r < N; c++) {
      let p = -1; for (let k = r; k < N; k++) if (rows[k][c]) { p = k; break; }
      if (p < 0) continue;
      [rows[r], rows[p]] = [rows[p], rows[r]];
      for (let k = 0; k < N; k++) if (k !== r && rows[k][c]) for (let x = c; x <= N; x++) rows[k][x] ^= rows[r][x];
      piv.push(c); r++;
    }
    for (let k = r; k < N; k++) if (rows[k][N]) return null; // tidak bisa diselesaikan
    const isPiv = new Uint8Array(N); piv.forEach((c) => (isPiv[c] = 1));
    const free = []; for (let c = 0; c < N; c++) if (!isPiv[c]) free.push(c);
    let best = null;
    const combos = 1 << Math.min(free.length, 12);
    for (let m = 0; m < combos; m++) {
      const x = new Uint8Array(N); free.forEach((f, i) => (x[f] = (m >> i) & 1));
      for (let k = piv.length - 1; k >= 0; k--) { const c = piv[k]; let v = rows[k][N]; for (const f of free) if (rows[k][f] && x[f]) v ^= 1; x[c] = v; }
      const w = x.reduce((a, b) => a + b, 0);
      if (!best || w < best.w) best = { w, x };
    }
    return best;
  }

  // Sel yang ikut berubah saat sel i diketuk
  function affected(i, n, variant) {
    if (variant !== 'cross') return [i, ...nb4(i, n, n)];
    const r = (i / n) | 0, c = i % n, o = [i];
    for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n) o.push(rr * n + cc); }
    return o;
  }
  const modOf = (variant) => (variant === 'tri' ? 3 : 2);
  // Pemecah umum mod p: x[j] = berapa kali sel j diketuk (0..p-1), total ketukan minimal
  function solveGen(n, on, variant) {
    const p = modOf(variant), N = n * n, inv = p === 3 ? [0, 1, 2] : [0, 1];
    const rows = [];
    for (let i = 0; i < N; i++) rows.push(new Uint8Array(N + 1));
    for (let j = 0; j < N; j++) for (const i of affected(j, n, variant)) rows[i][j] = 1;
    for (let i = 0; i < N; i++) rows[i][N] = (p - on[i]) % p;
    const piv = []; let r = 0;
    for (let c = 0; c < N && r < N; c++) {
      let k = -1; for (let q = r; q < N; q++) if (rows[q][c]) { k = q; break; }
      if (k < 0) continue;
      [rows[r], rows[k]] = [rows[k], rows[r]];
      const f = inv[rows[r][c]]; for (let x = c; x <= N; x++) rows[r][x] = (rows[r][x] * f) % p;
      for (let q = 0; q < N; q++) if (q !== r && rows[q][c]) { const m = rows[q][c]; for (let x = c; x <= N; x++) rows[q][x] = (rows[q][x] - m * rows[r][x] + p * p) % p; }
      piv.push(c); r++;
    }
    for (let q = r; q < N; q++) if (rows[q][N]) return null;
    const isPiv = new Uint8Array(N); piv.forEach((c) => (isPiv[c] = 1));
    const free = []; for (let c = 0; c < N; c++) if (!isPiv[c]) free.push(c);
    const combos = Math.pow(p, Math.min(free.length, p === 3 ? 7 : 12));
    let best = null;
    for (let m = 0; m < combos; m++) {
      const x = new Uint8Array(N); let mm = m; free.forEach((f) => { x[f] = mm % p; mm = Math.floor(mm / p); });
      for (let k = piv.length - 1; k >= 0; k--) { const c = piv[k]; let v = rows[k][N]; for (const f of free) if (rows[k][f] && x[f]) v = (v - rows[k][f] * x[f] + p * p) % p; x[c] = v; }
      const w = x.reduce((a, b) => a + b, 0);
      if (!best || w < best.w) best = { w, x };
    }
    return best;
  }
  function solve(n, on, variant) { return !variant || variant === 'classic' ? loSolve(n, on) : solveGen(n, on, variant); }

  const TIERS = [
    { id: 'pemula', name: 'Pemula', label: '4×4', n: 4, count: 30, k: [3, 6] },
    { id: 'sedang', name: 'Sedang', label: '5×5', n: 5, count: 30, k: [5, 9] },
    { id: 'sulit', name: 'Sulit', label: '6×6', n: 6, count: 30, k: [8, 13] },
    { id: 'ahli', name: 'Ahli', label: '7×7', n: 7, count: 30, k: [11, 17] }
  ];
  const TOTAL = TIERS.reduce((a, t) => a + t.count, 0);
  function tierOf(level) { let from = 0; for (let i = 0; i < TIERS.length; i++) { const t = TIERS[i]; if (level < from + t.count) return { tier: t, ti: i, idx: level - from, from }; from += t.count; } return { tier: TIERS[3], ti: 3, idx: 29, from: 90 }; }
  function arenaLevel(level) { const { ti, idx } = tierOf(level); return ti < 3 && idx < 15 ? ti * 15 + idx : -1; }
  function build(n, k, seed, variant) {
    const r = rng(seed), p = modOf(variant);
    for (let att = 0; att < 50; att++) {
      const presses = shuffle([...Array(n * n).keys()], r).slice(0, k);
      const on = new Array(n * n).fill(0);
      for (const q of presses) { const times = p === 3 ? 1 + Math.floor(r() * 2) : 1; for (const c of affected(q, n, variant)) on[c] = (on[c] + times) % p; }
      if (!on.some(Boolean)) continue;
      const sol = solve(n, on, variant); if (!sol || sol.w < Math.max(2, Math.min(k, n * n) - 2 - (p === 3 ? k : 0))) continue;
      return { n, on, optimal: sol.w, variant: variant || 'classic', size: `${n}×${n}` };
    }
    const on = new Array(n * n).fill(0); on[0] = on[1] = on[n] = 1; return { n, on, optimal: 1, variant: 'classic', size: `${n}×${n}` };
  }
  const cache = {};
  function level(lv) {
    if (cache[lv]) return cache[lv];
    const { tier, ti, idx } = tierOf(lv), a = arenaLevel(lv);
    let p;
    if (a >= 0) { const k = Math.round(tier.k[0] + (tier.k[1] - tier.k[0]) * idx / 14); p = build(tier.n, k, 'lo-' + a); }
    else { const t = idx >= 15 ? (idx - 15) / 14 : idx / 29; const k = Math.round(tier.k[0] + (tier.k[1] - tier.k[0]) * t); p = build(tier.n, k, `lo-s${ti}-${idx}`); }
    p.size = tier.label; return (cache[lv] = p);
  }
  function daily(key) { return build(5, 7, 'lod-' + key); }
  function random(seed, n, variant) { const k = n <= 4 ? 4 : n === 5 ? 6 : 9; return build(n, variant === 'tri' ? Math.max(3, k - 2) : k, seed, variant); }

  const api = { TIERS, TOTAL, tierOf, arenaLevel, level, daily, random, solve, affected, modOf, nb4, rng, hashStr };
  root.LightsEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
