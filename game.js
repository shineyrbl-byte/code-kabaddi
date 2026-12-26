import { parse, run, Oops } from './lang.js'; export { parse, Oops };
// The court is 13 by 10. The raider starts at the middle line (x = 0) and the defenders wait on the far side.
export const LONG = 6.5, WIDE = 10, TEAM = 4, BREATH = 14, DT = 0.1, TAG = 0.62, GRAB = 0.95, HOLD = 1.0, RAIDS = 10, V = { raider: 3.5, defender: 2.6 };
export const newRaid = (atk, def, rand = Math.random) => ({ rand, atk, def, t: 0, end: null, tags: [], held: 0, err: [null, null], raider: { id: 0, x: 0.2, y: WIDE / 2, vx: 0, vy: 0, dash: 1, burst: 0, mem: new Map() }, d: Array.from({ length: TEAM }, (_, i) => ({ id: i + 1, x: 4.4 + (i % 2) * 0.9, y: 1.4 + i * 2.4, vx: 0, vy: 0, cool: 0, hold: false, out: false, mem: new Map() })), events: [] });
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function ask(g, who, raiding) {
  const o = { x: 0, y: 0, dash: false, grab: false }, r = g.raider, live = g.d.filter((q) => !q.out), near = (l) => l.reduce((b, q) => (!b || far(q, who) < far(b, who) ? q : b), null), foe = raiding ? near(live) : r, mate = raiding ? null : near(live.filter((q) => q !== who)); const see = { raiding: +raiding, me: who.id, x: who.x, y: who.y, time: g.t, breath: BREATH - g.t, tags: g.tags.length, held: raiding ? g.d.filter((q) => q.hold).length : +who.hold, width: WIDE, length: LONG, enemy_x: foe?.x ?? 0, enemy_y: foe?.y ?? 5, enemy_distance: foe ? far(foe, who) : 99, friend_x: mate?.x ?? who.x, friend_y: mate?.y ?? who.y, friend_distance: mate ? far(mate, who) : 99, enemies: raiding ? live.length : 1, friends: raiding ? 0 : live.length - 1, can_dash: raiding ? +(r.dash > 0) : 0, can_grab: raiding ? 0 : +(who.cool <= 0) };
  const f = { move: (x, y) => { o.x = x; o.y = y; }, go: (x, y) => { const d = Math.hypot(x - who.x, y - who.y); o.x = d > 0.05 ? (x - who.x) / d : 0; o.y = d > 0.05 ? (y - who.y) / d : 0; }, flee: (x, y) => { const d = Math.hypot(x - who.x, y - who.y) || 1; o.x = (who.x - x) / d; o.y = (who.y - y) / d; }, dash: () => { o.dash = true; }, grab: () => { o.grab = true; }, distance: (x, y) => Math.hypot(x - who.x, y - who.y), abs: (a) => Math.abs(a), min: (a, b) => Math.min(a, b), max: (a, b) => Math.max(a, b), sin: (a) => Math.sin(a), cos: (a) => Math.cos(a), random: () => g.rand(), crowd: (x, y, q) => live.filter((k) => Math.hypot(k.x - x, k.y - y) < q).length };
  const side = raiding ? 0 : 1; if (g.err[side]) return o; try { run(raiding ? g.atk : g.def, who.mem, see, f); } catch (e) { if (!(e instanceof Oops)) throw e; g.err[side] = e.message; } return o;
}
export function step(g) {
  g.events = []; if (g.end) return g; g.t += DT; const r = g.raider, R = ask(g, r, true), D = g.d.map((q) => (q.out ? null : ask(g, q, false))); r.burst -= DT; if (R.dash && r.dash > 0) { r.dash--; r.burst = 0.5; g.events.push('dash'); }
  const go = (o, c, v) => { const l = Math.max(1, Math.hypot(c.x, c.y)); o.vx = (c.x / l) * v; o.vy = (c.y / l) * v; o.x += o.vx * DT; o.y += o.vy * DT; }; const n = g.d.filter((q) => q.hold).length; go(r, R, V.raider * (r.burst > 0 ? 1.75 : 1) * [1, 0.42, 0.12, 0.05, 0][n]); r.y = Math.max(0.2, Math.min(WIDE - 0.2, r.y)); r.x = Math.min(LONG - 0.2, r.x);
  g.d.forEach((q, i) => { if (q.out) return; q.cool -= DT; if (q.hold) { q.x += r.vx * DT; q.y += r.vy * DT; } else go(q, D[i], V.defender); q.x = Math.max(0.35, Math.min(LONG - 0.2, q.x)); q.y = Math.max(0.2, Math.min(WIDE - 0.2, q.y)); });
  for (const a of g.d) for (const b of g.d) if (a.id < b.id && !a.out && !b.out) { const d = far(a, b); if (d < 0.6) { const k = (0.6 - d) / 2 / (d || 1), ux = (b.x - a.x) * k || 0.01, uy = (b.y - a.y) * k || 0.01; a.x -= ux; a.y -= uy; b.x += ux; b.y += uy; } }
  g.d.forEach((q, i) => { if (q.out) return; const d = far(q, r); if (q.hold && d > GRAB + 0.45) q.hold = false; if (D[i].grab && !q.hold && q.cool <= 0) { if (d < GRAB) { q.hold = true; g.events.push('hold'); } else g.events.push('miss'); q.cool = 1.5; } if (d < TAG && !g.tags.includes(q.id)) { g.tags.push(q.id); g.events.push('tag'); } });
  const h = g.d.filter((q) => q.hold).length; g.held = h >= 2 ? g.held + DT * (h - 1) : Math.max(0, g.held - DT); if (g.held >= HOLD) g.end = { who: 'def', points: 1, how: 'caught' }; else if (r.x < 0) g.end = g.tags.length ? { who: 'atk', points: g.tags.length, how: 'home' } : { who: null, points: 0, how: 'empty' }; else if (g.t >= BREATH) g.end = { who: 'def', points: 1, how: 'breath' }; return g;
}
export const seeded = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function match(a, b, seed = 1, raids = RAIDS) { const s = [0, 0], r = seeded(seed), err = [null, null]; for (let i = 0; i < raids; i++) { const k = i % 2, g = newRaid(k ? b : a, k ? a : b, r); g.raider.y = 2 + r() * 6; while (!g.end) step(g); if (g.end.who === 'atk') s[k] += g.end.points; if (g.end.who === 'def') s[1 - k] += g.end.points; if (g.err[0]) err[k] ??= g.err[0]; if (g.err[1]) err[1 - k] ??= g.err[1]; } return { score: s, err }; }
export function league(bots, games = 3) { const t = bots.map((b) => ({ name: b.name, you: !!b.you, elo: 1000, w: 0, l: 0, d: 0, plus: 0 })); for (let k = 0; k < games; k++) for (let i = 0; i < bots.length; i++) for (let j = i + 1; j < bots.length; j++) { const { score: [a, b] } = match(bots[i].prog, bots[j].prog, 100 * k + 10 * i + j + 1), x = t[i], y = t[j], got = a > b ? 1 : a < b ? 0 : 0.5, want = 1 / (1 + 10 ** ((y.elo - x.elo) / 400)), m = 28 * (got - want); x.elo += m; y.elo -= m; x.plus += a - b; y.plus += b - a; if (got === 0.5) { x.d++; y.d++; } else if (got) { x.w++; y.l++; } else { x.l++; y.w++; } } return t.sort((a, b) => b.w - b.l - (a.w - a.l) || b.plus - a.plus); }
export const START = `# This runs ten times a second for each of your players.
if raiding {
  # You are the raider. Touch someone, then run home.
  if tags > 0 or breath < 4 {
    move(-1, 0)
  } else {
    go(enemy_x, enemy_y)
  }
} else {
  # You are a defender. Wait together, then grab.
  if enemy_distance < 0.9 {
    grab()
  }
  if enemy_x > 2 {
    go(enemy_x, enemy_y)
  } else {
    go(4.5, 2 * me)
  }
}
`;
export const BOTS = [
  { name: 'Sleepy Sonu', say: 'Mostly stands there.', src: `if raiding {
  if time < 3 { move(1, 0) } else { move(-1, 0) }
} else {
  go(5.5, 2 * me)
}` },
  { name: 'Seedha Singh', say: 'Runs straight at people.', src: `if raiding {
  if tags > 0 { move(-1, 0) } else { go(enemy_x, enemy_y) }
} else {
  if enemy_distance < 0.9 { grab() }
  go(enemy_x, enemy_y)
}` },
  { name: 'Captain Kamala', say: 'Cuts off the way home.', src: `if raiding {
  home = 0
  if tags > 0 or breath < 3.5 or held > 0 { home = 1 }
  if home {
    if held > 0 or crowd(x - 0.8, y, 1.3) > 0 { dash() }
    if crowd(x - 1, y, 1) > 0 {
      if y > 5 { move(-1, -0.7) } else { move(-1, 0.7) }
    } else { move(-1, 0) }
  } else {
    if crowd(enemy_x, enemy_y, 1.3) > 2 and time < 7 { move(0.1, cos(time * 2)) } else { go(enemy_x, enemy_y) }
  }
} else {
  if enemy_distance < 0.9 { grab() }
  if enemy_x > 1.3 {
    if me % 2 == 0 { go(enemy_x - 1.1, enemy_y) } else { go(enemy_x, enemy_y) }
  } else { go(3.6 + me % 2, 2 * me) }
}` },
  { name: 'Chain Chachi', say: 'Her defenders hunt in pairs.', src: `if raiding {
  if tags > 0 or breath < 4 or held > 0 {
    if held > 0 { dash() }
    move(-1, 0)
  } else { go(enemy_x, enemy_y) }
} else {
  if enemy_distance < 0.9 and (crowd(enemy_x, enemy_y, 1.6) > 1 or held > 0) { grab() }
  if enemy_x > 2.2 { go(enemy_x - 0.4, enemy_y) } else { go(4.2, 3.2 + me * 0.8) }
}` },
  { name: 'Udta Uday', say: 'Touch, dash, gone.', src: `if raiding {
  if tags > 0 or breath < 3 {
    dash()
    if crowd(x - 1, y, 0.9) > 0 { move(-1, 0.8) } else { move(-1, 0) }
  } else {
    if crowd(enemy_x, enemy_y, 1.5) > 1 and time < 8 {
      move(sin(time * 2) * 0.4, cos(time * 1.3))
    } else { go(enemy_x, enemy_y) }
  }
} else {
  if enemy_distance < 0.85 { grab() }
  if enemy_x > 1.5 { go(enemy_x - 0.8, enemy_y) } else { go(4.8, 2 * me) }
}` },
];
