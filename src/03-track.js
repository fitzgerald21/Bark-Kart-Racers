// ───────────────────────── Biscuit Bay: the circuit ─────────────────────────
// x, z, height, half-width, kind   (kind: r road, p pier planks over water, b stone overpass)
const TRACK_PTS = [
  [0, 125, 4, 9.5, 'r'], [80, 124, 4, 9.5, 'r'], [140, 133, 4, 9, 'r'], [186, 168, 4, 7.8, 'p'], [228, 203, 4, 7.8, 'p'],
  [274, 196, 4.4, 7.8, 'p'], [287, 153, 4.8, 7.8, 'p'], [260, 112, 5.2, 8, 'p'], [226, 68, 7, 8.6, 'r'], [214, 14, 13, 8.6, 'r'],
  [226, -46, 19.5, 8.6, 'r'], [206, -106, 25, 9, 'r'], [146, -140, 28, 8.6, 'r'], [76, -130, 28, 8.2, 'r'], [12, -96, 26.4, 8.2, 'r'],
  [-16, -80, 25.8, 7.8, 'b'], [-50, -59, 24.6, 7.8, 'b'], [-88, -43, 22.6, 8, 'r'], [-126, -34, 20.4, 8.6, 'r'], [-196, -54, 15.5, 9.2, 'r'], [-228, -110, 11.5, 9.4, 'r'], [-196, -162, 9, 9.2, 'r'],
  [-136, -168, 8, 8.6, 'r'], [-86, -126, 7, 8.4, 'r'], [-52, -68, 6.6, 8.4, 'r'], [-14, -16, 7.4, 8.6, 'r'], [46, 6, 9.4, 9, 'r'],
  [104, 10, 8.4, 9.2, 'r'], [132, 43, 7.4, 9.4, 'r'], [100, 77, 6.6, 9.2, 'r'], [32, 72, 5.6, 8.8, 'r'], [-38, 50, 5.2, 8.8, 'r'],
  [-108, 52, 5, 8.8, 'r'], [-176, 42, 4.6, 9, 'r'], [-222, 74, 4.2, 9.4, 'r'], [-200, 116, 4, 9.6, 'r'], [-140, 127, 4, 9.5, 'r'], [-70, 125.5, 4, 9.5, 'r']];
const STEP = 2;
let WATER_Y = 0, TRK = null, MAIN = null, DIVE = null, RAMPS = [], PADS = [], MUDS = [], TREAT_ROWS = [], TER = null, LINE = null, LINEK = null, PICKS = 0;
const BAY = {};

function catmull(P, t, closed) {
  const n = P.length, i = Math.floor(t), f = t - i, g = k => closed ? P[mod(k, n)] : P[clamp(k, 0, n - 1)];
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), out = [];
  for (let k = 0; k < 4; k++) out.push(.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
  out.push(b[4], b[5]); return out;
}
function buildPath(P, closed) {
  const fine = [], sub = 60, segs = closed ? P.length : P.length - 1;
  for (let i = 0; i < segs * sub; i++) fine.push(catmull(P, i / sub, closed));
  fine.push(closed ? fine[0] : catmull(P, segs - 1e-6, closed));
  const L = [0]; for (let i = 1; i < fine.length; i++) L.push(L[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const len = L[L.length - 1], N = Math.round(len / STEP), S = []; let j = 0;
  for (let i = 0; i < (closed ? N : N + 1); i++) {
    const d = i * len / N; while (j < L.length - 2 && L[j + 1] < d) j++;
    const t = (d - L[j]) / (L[j + 1] - L[j] || 1), a = fine[j], b = fine[j + 1];
    S.push({ i, s: d, x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), y: lerp(a[2], b[2], t), hw: lerp(a[3], b[3], t), kind: a[4], mat: a[5] });
  }
  const g = k => closed ? S[mod(k, S.length)] : S[clamp(k, 0, S.length - 1)];
  for (const p of S) { const a = g(p.i - 1), b = g(p.i + 1), l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.rx = -p.tz; p.rz = p.tx; p.yaw = Math.atan2(p.tx, p.tz); }
  for (const p of S) { const a = g(p.i - 2), b = g(p.i + 2); p.k = -wrapPi(b.yaw - a.yaw) / (4 * len / N); }   // + = right-hand bend
  return { S, len, N, ds: len / N, closed, at: g, cs: P.map((_, i) => L[Math.min(i * sub, L.length - 1)]) };
}
function finishMain(MAIN) { // smooth curvature → banking
  const { S, at } = MAIN;
  for (const p of S) { let k = 0; for (let j = -9; j <= 9; j++) k += at(p.i + j).k; p.ks = k / 19; p.gapL = p.gapR = p.openL = p.openR = false; }
  for (const p of S) p.bank = clamp(-p.ks * 5.5, -.17, .17) * (p.kind === 'p' ? .35 : p.kind === 'f' ? 0 : 1);
  for (let it = 0; it < 6; it++) { const b = S.map((p, i) => (at(i - 1).bank + 2 * p.bank + at(i + 1).bank) / 4); S.forEach((p, i) => p.bank = b[i]); }
  return MAIN;
}
const nearestOn = (path, x, z) => { let b = 0, bd = 1e9; for (const p of path.S) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p.i; } } return b; };
const sAt = (x, z) => MAIN.S[nearestOn(MAIN, x, z)].s;

// Dock Dive: the shortcut. A diving board across the bay that only pays off if you carry a boost.
const coast = (x, z) => {
  const w = (fbm2(x * .012 + 5, z * .012 + 8, 3) - .5) * 46;
  const south = 158 - z - 74 * sstep(135, 215, x) + 6 * Math.sin(x * .03), east = 262 - x, west = x + 285, north = z + 232;
  const sm = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
  return sm(sm(sm(south + w * .35, east + w * .4, 40), sm(west + w, north + w, 110), 90), Math.hypot(x - 206, z - 108) * 1.15 - 25, 14);   // the last term carves the inlet under Dock Dive
};
const baseH = (x, z) => {
  const c = coast(x, z), beach = c < 0 ? Math.max(-9, c * .32) : c < 16 ? c * .17 : 2.7 + (c - 16) * .09;
  const inland = sstep(18, 70, c), n = fbm2(x * .011 + 40, z * .011 + 11, 4);
  const north = sstep(70, -110, z);
  return beach + inland * ((n - .35) * 26 * (.35 + north) + north * 9);
};
// a rail you can see on the outside of every tight bend up in the air: that is where a slide would otherwise end in a fall
function bendRails(min = .0125, pad = 16, not = () => false) { const S = MAIN.S, n = Math.round(pad / MAIN.ds); for (const sd of [-1, 1]) { const want = S.map(p => p.kind === 'p' && -p.ks * sd > min); S.forEach((p, i) => { if (p.kind !== 'p' || p.air || p.noSafe || p.gapL || p.gapR || not(p)) return; let on = false; for (let j = -n; j <= n && !on; j++) on = want[mod(i + j, MAIN.N)]; if (!on) return; if (sd < 0 && p.openL) { p.openL = false; p.wL = p.hw - .1; } else if (sd > 0 && p.openR) { p.openR = false; p.wR = p.hw - .1; } }); } }
const rampY = (path, s, lat = 0) => { let y = 0; for (const r of RAMPS) if (r.path === path && (r.l0 === undefined || lat > r.l0 && lat < r.l1)) { const d = s - r.s; if (d >= 0 && d <= r.len) { const t = d / r.len; y = Math.max(y, r.h * t * t * (1.6 - .6 * t) * (r.l0 === undefined ? 1 : Math.min(1, (lat - r.l0) / .6, (r.l1 - lat) / .6))); } } return y; };
const inS = (s, a, b) => a <= b ? s >= a && s <= b : s >= a || s <= b;
function defineBay() {
MAIN = finishMain(buildPath(TRACK_PTS, true)); WATER_Y = 0;
DIVE = buildPath([[128, 130.5, 4, 4.6, 'd'], [148, 132, 4, 4.6, 'd'], [166, 126, 4, 4.6, 'd'], [180, 113, 4, 4.6, 'd'], [196, 95.5, 4.4, 4.8, 'd'], [209, 81, 5.2, 5, 'd'], [217, 69, 6.9, 5, 'd'], [220, 55, 8.3, 5, 'd']], false);
DIVE.from = sAt(128, 130.5); DIVE.to = sAt(220, 55);
{ const on = q => { const pr = project(MAIN, q.x, q.z, nearestOn(MAIN, q.x, q.z), {}); return Math.abs(pr.lat) < pr.hw + 1.5 ? (q.bk = pr.bank * (q.rx * pr.rx + q.rz * pr.rz), pr.y) + clamp(pr.lat, -pr.hw, pr.hw) * pr.bank + .02 : null; }; const lie = DIVE.S.map(on); for (let it = 0; it < 14; it++) { DIVE.S.forEach((p, i) => { if (lie[i] !== null) p.y = lie[i]; }); const y = DIVE.S.map((p, i, S) => ((S[i - 1] || p).y + 2 * p.y + (S[i + 1] || p).y) / 4); DIVE.S.forEach((p, i) => { p.y = y[i]; }); } DIVE.S.forEach((p, i) => { if (lie[i] !== null) p.y = lie[i]; }); }   // both ends lie flush on the main road
DIVE.gapA = 60; DIVE.gapB = 99; DIVE.S.forEach(p => { p.bank = p.bk || 0; p.ks = p.k; });

// ramps: road rises over `len`, then drops away
RAMPS = [{ path: MAIN, s: sAt(20, -2), len: 13, h: 2.1 }, { path: DIVE, s: DIVE.gapA - 11, len: 11, h: 1.75 }];

// walls: lateral limit on each side (L = negative lateral, R = positive)
for (const p of MAIN.S) {
  const solid = p.kind !== 'r';
  p.wL = solid ? p.hw - .3 : p.hw + 9; p.wR = solid ? p.hw - .3 : p.hw + 9; p.gapL = p.gapR = false;
}
const setWall = (a, b, L, R) => { for (const p of MAIN.S) if (inS(p.s, a, b)) { if (L != null) p.wL = p.hw + L; if (R != null) p.wR = p.hw + R; } };
setWall(sAt(-90, 125), sAt(135, 131), 2.6, 4);              // promenade: grandstand and sea wall
setWall(sAt(222, 60), sAt(222, -80), 3, 5);                 // cliff climb
setWall(sAt(100, -135), sAt(40, -112), .4, .4);             // doghouse tunnel
setWall(sAt(-10, -84), sAt(-86, -45), -.3, -.3);            // overpass
setWall(sAt(-70, -98), sAt(-28, -36), 1.5, 1.5);            // under the arch
setWall(sAt(60, 77), sAt(-120, 52), 3, 3);                  // Main Street
for (let pass = 0; pass < 5; pass++) { const L = MAIN.S.map((p, i) => Math.min(p.wL, (MAIN.at(i - 1).wL + p.wL + MAIN.at(i + 1).wL) / 3)), R = MAIN.S.map((p, i) => Math.min(p.wR, (MAIN.at(i - 1).wR + p.wR + MAIN.at(i + 1).wR) / 3)); MAIN.S.forEach((p, i) => { p.wL = L[i]; p.wR = R[i]; }); }
// open railings on the pier: the outside of the lighthouse bend, plus the mouth of the shortcut
for (const p of MAIN.S) {
  if (inS(p.s, sAt(243, 208), sAt(284, 178))) p.gapR = p.kind === 'p' && false;
  const near = DIVE.S.some(q => (q.x - (p.x - p.rx * p.hw)) ** 2 + (q.z - (p.z - p.rz * p.hw)) ** 2 < 5.2 * 5.2);
  if (near && (Math.abs(p.s - DIVE.from) < 60 || Math.abs(p.s - DIVE.to) < 50)) p.gapL = true;
}
for (const p of DIVE.S) { p.wL = p.wR = p.hw - .2; p.air = p.s > DIVE.gapA && p.s < DIVE.gapB; }

// ───────── terrain ─────────
TER = { size: 760, n: 190 }; TER.cell = TER.size / TER.n;
TER.h = new Float32Array((TER.n + 1) ** 2); TER.road = new Float32Array((TER.n + 1) ** 2);
{
  const grd = MAIN.S.filter(p => p.kind === 'r');
  for (let j = 0; j <= TER.n; j++) for (let i = 0; i <= TER.n; i++) {
    const x = i * TER.cell - TER.size / 2, z = j * TER.cell - TER.size / 2; let sw = 0, sy = 0, md = 1e9, mp = null;
    for (let k = 0; k < grd.length; k++) { const p = grd[k], dx = p.x - x, dz = p.z - z, d2 = dx * dx + dz * dz; if (d2 > 6400) continue; const w = 1 / (d2 * d2 + 40); sw += w; sy += w * p.y; if (d2 < md) { md = d2; mp = p; } }
    let h = baseH(x, z), d = Math.sqrt(md); const id = j * (TER.n + 1) + i;
    if (mp) {
      const lat = (x - mp.x) * mp.rx + (z - mp.z) * mp.rz, c = coast(x, z), t = sstep(mp.hw + 4, mp.hw + (c < 26 ? 20 : 44), d);
      const ry = sy / sw + clamp(lat, -mp.hw - 4, mp.hw + 4) * mp.bank * (1 - sstep(mp.hw + 4, mp.hw + 14, d)) - .5;
      h = lerp(ry, h, t); TER.road[id] = d - mp.hw;
    } else TER.road[id] = 80;
    TER.h[id] = h;
  }
  // keep the grass below the planks of piers and bridges
  for (const p of MAIN.S) if (p.kind !== 'r') { const R = p.hw + TER.cell * 1.5, n = TER.n, g = v => (v + TER.size / 2) / TER.cell; for (let j = Math.ceil(g(p.z - R)); j <= g(p.z + R); j++) for (let i = Math.ceil(g(p.x - R)); i <= g(p.x + R); i++) { if (i < 0 || j < 0 || i > n || j > n) continue; const dx = i * TER.cell - TER.size / 2 - p.x, dz = j * TER.cell - TER.size / 2 - p.z; if (dx * dx + dz * dz < R * R) { const id = j * (n + 1) + i; TER.h[id] = Math.min(TER.h[id], p.y - .7); } } }
}
Object.assign(BAY, { MAIN, DIVE, RAMPS, TER });
}
function terrainY(x, z) {
  if (!TER) return TRK && TRK.slab ? TRK.slab(x, z) : -99;
  const n = TER.n, gx = clamp((x + TER.size / 2) / TER.cell, 0, n - .001), gz = clamp((z + TER.size / 2) / TER.cell, 0, n - .001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, w = n + 1, H = TER.h;
  const a = H[j * w + i], b = H[j * w + i + 1], c = H[(j + 1) * w + i], d = H[(j + 1) * w + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const roadDist = (x, z) => { let m = 1e9; for (let i = 0; i < MAIN.N; i += 2) { const p = MAIN.S[i], d = Math.hypot(p.x - x, p.z - z) - p.hw; if (d < m) m = d; } return m; };

// locate a point on a path near a known index. Result is reused by the caller.
function project(path, x, z, hint, out) {
  let bi = hint, bd = 1e9; const n = path.N;
  for (let k = -9; k <= 12; k++) { const i = path.closed ? mod(hint + k, n) : clamp(hint + k, 0, path.S.length - 1), p = path.S[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const p = path.S[bi], dx = x - p.x, dz = z - p.z, along = dx * p.tx + dz * p.tz;
  out.i = bi; out.s = p.s + along; if (path.closed) out.s = mod(out.s, path.len);
  const q = path.at(bi + (along >= 0 ? 1 : -1)), t = clamp(Math.abs(along) / path.ds);
  out.lat = dx * lerp(p.rx, q.rx, t) + dz * lerp(p.rz, q.rz, t);
  out.y = lerp(p.y, q.y, t); out.bank = lerp(p.bank, q.bank, t); out.hw = lerp(p.hw, q.hw, t);
  out.wL = lerp(p.wL, q.wL, t); out.wR = lerp(p.wR, q.wR, t); out.gapL = p.gapL; out.gapR = p.gapR; out.openL = p.openL; out.openR = p.openR; out.mat = p.mat; out.low = !!p.low; out.kind = p.kind; out.air = !!p.air; out.ks = p.ks;
  out.tx = lerp(p.tx, q.tx, t); out.tz = lerp(p.tz, q.tz, t); out.rx = -out.tz; out.rz = out.tx; out.dist2 = bd;
  return out;
}
// ground height under a projected point
function groundAt(path, pr, x, z, under) { // under: dug in, so ramps pass overhead
  const a = Math.abs(pr.lat), road = pr.y + clamp(pr.lat, -pr.hw - 1, pr.hw + 1) * pr.bank + (a < pr.hw + 1.2 && !under ? rampY(path, pr.s, pr.lat) : 0) + (TRK.dyn ? TRK.dyn(pr.s, pr.lat) : 0);
  if (pr.air || (TRK.hole && a <= pr.hw + .8 && TRK.hole(pr.s, pr.lat))) return -140;
  if (pr.kind !== 'r') { const o = a - pr.hw, open = TRK.edgy && pr.kind === 'p' && (pr.lat < 0 ? pr.openL : pr.openR); return o <= (open ? SHO : .8) ? road + (open && o > 0 ? .4 * Math.min(1, o / 1.1) : 0) : -140; }
  if (a <= pr.hw + .8) return road;
  if (!TER) { const t = TRK.slab ? TRK.slab(x, z, pr.y) : -99; return t < -50 ? -140 : t; }
  return lerp(road, terrainY(x, z), sstep(.8, 3.6, a - pr.hw));
}
const trackPoint = (s, lat = 0, path = MAIN) => { const f = path.closed ? mod(s, path.len) / path.ds : clamp(s / path.ds, 0, path.S.length - 1.001), i = Math.floor(f), t = f - i, a = path.at(i), b = path.at(i + 1), rx = lerp(a.rx, b.rx, t), rz = lerp(a.rz, b.rz, t), bk = lerp(a.bank, b.bank, t); return { x: lerp(a.x, b.x, t) + rx * lat, z: lerp(a.z, b.z, t) + rz * lat, y: lerp(a.y, b.y, t) + lat * bk, yaw: a.yaw + wrapPi(b.yaw - a.yaw) * t, hw: lerp(a.hw, b.hw, t), rx, rz, i }; };
