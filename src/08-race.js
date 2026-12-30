// ───────────────────────── racing ─────────────────────────
const LAPS = 3;
const CLASSES = {
  pup: { name: 'Good Boy', note: 'Relaxed', speed: .9, ai: .87, corner: .84, ahead: -.32, behind: .01, assist: 1, lip: 20, ease: 0, aggro: .45, drift: .4 },
  top: { name: 'Top Dog', note: 'Hard', speed: 1, ai: .985, corner: .96, ahead: -.15, behind: .045, lip: 12.5, ease: .14, aggro: .8, drift: .85 },
  alpha: { name: 'Alpha', note: 'Brutal', speed: 1.1, ai: 1.015, corner: 1.02, ahead: -.05, behind: .065, lip: 9, ease: .07, aggro: 1.1, drift: 1 } };
const GRAV = 34, KS = .78, KR = .95; // KS: how big the karts are drawn, against the size they were modelled at
const SHO = 1.7; // a raised kerb you can put a wheel on, outside every open edge
const G = { state: 'idle', karts: [], shots: [], drops: [], waves: [], treats: [], balls: [], vacs: [], cls: CLASSES.top, clock: 0, count: 0, player: null, players: [], views: [], wait: [], quiet: false, onEvent: () => {} };
// onEvent(name, value, kart): the kart is the human it happened to; leave it out and every human hears about it
const tell = (k, mine, others) => { for (const p of G.players) G.onEvent('msg', p === k ? mine : others, p); };
const sfx = (n, k, v) => { if (!G.quiet) AUDIO.play(n, k, v); };

// racing line: an elastic band pulled tight inside the road
function computeLine() {
  const S = MAIN.S, N = MAIN.N; LINE = new Float32Array(N); LINEK = new Float32Array(N);
  for (let it = 0; it < 900; it++) for (let j = 0; j < N; j++) { const i = it % 2 ? N - 1 - j : j, a = S[mod(i - 4, N)], b = S[(i + 4) % N], p = S[i], la = LINE[mod(i - 4, N)], lb = LINE[(i + 4) % N], mx = (a.x + a.rx * la + b.x + b.rx * lb) / 2, mz = (a.z + a.rz * la + b.z + b.rz * lb) / 2, lim = Math.max(.5, p.hw - (p.kind === 'r' && !TRK.edgy ? 2 : 2.9)); LINE[i] = clamp(lerp(LINE[i], (mx - p.x) * p.rx + (mz - p.z) * p.rz, .7), -lim, lim); }
  for (let i = 0; i < N; i++) { const q = j => { const p = MAIN.at(j), l = LINE[mod(j, N)]; return [p.x + p.rx * l, p.z + p.rz * l]; }, a = q(i - 6), b = q(i), c = q(i + 6), h1 = Math.atan2(b[0] - a[0], b[1] - a[1]), h2 = Math.atan2(c[0] - b[0], c[1] - b[1]); LINEK[i] = -wrapPi(h2 - h1) / (6 * MAIN.ds); }
}
const JUMP = 96; // the longest flight off a ramp, flat out with a boost
function clearLandings() { for (const r of RAMPS) if (r.path === MAIN && r.l0 === undefined) TREAT_ROWS = TREAT_ROWS.map(s => { const d = mod(s - r.s, MAIN.len); if (d >= r.len + JUMP) return s; let t = r.s + r.len + JUMP; for (let i = 0; i < 70 && Math.abs(MAIN.at(Math.floor(t / MAIN.ds)).ks) > .014; i++) t += 2; return mod(t, MAIN.len); }); } // and out of any bend that follows
// a ramp with solid road behind it can be dug under; one that launches you over a gap cannot
const solidRamp = r => r.solid ??= r.path === MAIN && Array.from({ length: 18 }, (_, i) => MAIN.at(Math.floor((r.s + r.len) / MAIN.ds) + i)).every(p => !p.air);
const TRACKS = {}; // id → { name, tag, pips, define(), build(), setup(), step(dt), pose(), avoid(), … }
function useTrack(id) { // swap the logic for a map; scenery is handled by the stage
  TRK = TRACKS[id]; if (TRK.data) ({ MAIN, DIVE, RAMPS, PADS, MUDS, TREAT_ROWS, TER, LINE, LINEK, PICKS, WATER_Y } = TRK.data);
  else { DIVE = null; TER = null; RAMPS = []; PADS = []; MUDS = []; TREAT_ROWS = []; WATER_Y = -60; TRK.define(); clearLandings(); computeLine(); addKickers(); TRK.data = { MAIN, DIVE, RAMPS, PADS, MUDS, TREAT_ROWS, TER, LINE, LINEK, PICKS, WATER_Y }; }
}

function makeKart(def, slot, isPlayer) {
  const st = def.stats, m = makeRacer(def.id), k = { def, id: def.id, m, isPlayer, slot, item: null, ammo: 0, roll: 0, rank: slot, skid: [{}, {}], pr: {}, prD: {}, ix: 0, iz: 0,
    top: 45 + 3.4 * (st[0] - .5), acc: .78 + .5 * (st[1] - .5), turn: 1.2 + .34 * (st[2] - .5), mass: .8 + .7 * st[3] };
  k.flame = makeFlame(); m.chassis.add(k.flame);
  k.coneM = new THREE.Mesh(MODEL.cone, CONE_MAT()); k.coneM.position.set(0, -.22, .16); k.coneM.rotation.x = .3; k.coneM.scale.set(1.02, .62, 1.02); k.coneM.visible = false; m.head.add(k.coneM); k.shadowY = 0;
  k.ai = { skill: 0, wob: Math.random() * 100, off: 0, hold: 0, dive: false, stuck: 0 }; return k;
}
let _cm, _cp; const CONE_P = () => _cp ||= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .13, depthWrite: false });
const CONE_MAT = () => _cm ||= Shiny({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .62, shininess: 80 });
function resetKart(k, slot) {
  const back = 9 + slot * 5.4, lat = slot % 2 ? 4 : -4, q = trackPoint(MAIN.len - back, lat);
  Object.assign(k, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, vdir: q.yaw, speed: 0, vy: 0, ground: true, air: 0, steer: 0, path: MAIN, idx: q.i, total: -back, s: MAIN.len - back, lat, lap: 0, drift: 0, charge: 0, lvl: 0, hop: 0, hug: 0, calm: 0, boost: 0, boostP: 1, spin: 0, spinR: 0, flip: 0, tumble: 0, inv: 0, shrink: 0, collar: 0, cone: 0, muddy: 0, dizzy: 0, rescue: 0, slip: 0, item: null, ammo: 0, roll: 0, done: false, time: 0, laps: [], lapT: 0, safe: MAIN.len - back, ix: 0, iz: 0, trick: 0, tricked: false, scale: 1, startHold: 0, wrong: 0, off: false, driftHeld: false, best: 0, bones: 0, roty: 0, sq: 0, bark: 0, flat: 0, dig: 0, leash: null, mail: 0, fly: null, gas: 0, stink: 0, lift: 0, blink: 0, rampAir: false, driftT: 0, under: null, ballT: 0 });
  project(MAIN, k.x, k.z, k.idx, k.pr); k.skid = [{}, {}]; k.ai.dive = false; k.ai.hold = 0; k.ai.stuck = 0; k.ai.off = 0; k.ai.drift = 0;
}
const fwd = (k, d = 1) => [k.x + Math.sin(k.yaw) * d, k.z + Math.cos(k.yaw) * d];
const viewDist2 = (x, z) => { let d = 1e12; for (const p of G.views) d = Math.min(d, (x - p.x) ** 2 + (z - p.z) ** 2); return d; };
const near = (x, z) => !G.views.length || viewDist2(x, z) < 95 * 95;
const giveBoost = (k, t, p = 1) => { if (k.spin > 0 || k.rescue > 0) return; k.boost = Math.max(k.boost, t); k.boostP = p; if (k.isPlayer) { sfx('boost'); G.onEvent('boost', 0, k); } };

const CALM = 12, spared = o => o && o.isPlayer && o.calm > 0; // rivals do not aim at a human they have only just hit
function hitKart(k, kind, by) { // returns true when it lands
  if (k.done || k.rescue > 0 || k.collar > 0 || k.inv > 0 || k.dig > 0 || k.mail > 0 || k.fly) return false;
  if (k.cone > 0) { k.cone = 0; k.inv = k.blink = 1; if (near(k.x, k.z)) { burst(k.x, k.y + 2, k.z, 12, 7, [PC.white, PC.sky], { type: 5, life: .8 }); sfx('pop', k); } if (k.isPlayer) G.onEvent('msg', 'Cone took the hit', k); return false; }
  if (k.isPlayer) k.calm = CALM; dropBones(k, 3); k.leash = null; if (kind === 'squash') { k.flat = 2.6; k.inv = k.blink = 4.2; k.drift = 0; k.charge = 0; k.boost = 0; k.speed *= .15; if (near(k.x, k.z)) { burst(k.x, k.y + .6, k.z, 14, 9, [PC.white, PC.dust], { type: 0, life: .7, s0: .8, s1: 2, g: 2 }); sfx('squash', k); } if (k.isPlayer) { G.onEvent('hit', kind, k); G.onEvent('msg', 'Flattened!', k); } return true; }
  const launch = kind === 'launch'; if (launch) kind = 'tumble';
  k.spin = kind === 'tumble' ? 1.35 : kind === 'dizzy' ? 1.6 : 1.05; k.spinR = 0; k.tumble = kind === 'tumble' ? 1 : 0; if (k.tumble) { k.vy = launch ? 21 : 11; k.ground = false; k.flip = TAU; k.flipR = TAU * GRAV * (TRK.grav || 1) / (2 * k.vy); } k.drift = 0; k.charge = 0; k.boost = 0; k.blink = k.spin + 2; k.inv = k.blink + (k.isPlayer ? .8 : 0); k.speed *= kind === 'tumble' ? .25 : .5;
  if (near(k.x, k.z)) { burst(k.x, k.y + 1.6, k.z, 14, 8, [PC.yellow, PC.white, PC.orange], { life: .8, s0: .8 }); sfx('yelp', k); } if (k.isPlayer) { G.onEvent('hit', kind, k); } if (by && by.isPlayer && by !== k) G.onEvent('msg', `Got ${k.def.name}!`, by); return true;
}

// How hard a drift turns: a base rate, plus how much the stick adds or takes away. Humans get the wider range:
// tap into the bend for a gentle slide, keep holding and it tightens, let go to ease off, steer out to run almost straight.
const DR = { base: .68, tap: .5, hold: .9, out: .6, build: 3, grip: 9, lip: 11 };
const driftRate = k => k.isPlayer ? [DR.base, k.steer * k.drift > 0 ? lerp(DR.tap, DR.hold, k.lean) : DR.out] : [.86, .74];
const wallTop = pr => pr.mat === 'slide' ? 14 : pr.low ? 2.1 : 4.5; // how high you must be to go over it
const lipOf = k => G.cls.assist && k.isPlayer ? 26 : k.isPlayer ? 17 : G.cls.lip; // sideways speed the kerb will still catch
const held = k => !k.isPlayer || k.ground; // a kerb can only hold wheels that are touching it. Off the ground, nothing pulls a human anywhere
function edgeSlide(k, pr, over, dt, always) { // lean on an edge and slide along it, rather than stopping dead or dropping off
  const sd = Math.sign(pr.lat), vn = ((Math.sin(k.vdir) * k.speed + k.ix) * pr.rx + (Math.cos(k.vdir) * k.speed + k.iz) * pr.rz) * sd; if (vn >= lipOf(k) && !always) return false;
  k.x -= pr.rx * sd * over; k.z -= pr.rz * sd * over; pr.lat -= sd * over; const io = (k.ix * pr.rx + k.iz * pr.rz) * sd; if (io > 0) { k.ix -= pr.rx * sd * io; k.iz -= pr.rz * sd * io; }
  if (vn > 0) { const ty = Math.atan2(pr.tx, pr.tz), a = wrapPi(ty - k.vdir), b = wrapPi(ty - k.yaw); if (Math.abs(a) < 1.4 && (k.ground || !k.isPlayer)) { k.vdir += a * (1 - Math.exp(-9 * dt)); if (!k.isPlayer) k.yaw += b * (1 - Math.exp(-(k.drift ? 2.5 : 6) * dt)); else if (!k.drift) k.yaw += b * (1 - Math.exp(-1.6 * dt)); } if (vn > 5 && k.ground && near(k.x, k.z) && Math.random() < .3) puff(k.x + pr.rx * sd, k.y + .3, k.z + pr.rz * sd, rnd(2), 3, rnd(2), .4, .35, .1, PC.yellow, 1, 0, 1, 8); } return true;
}
function tryCannon(k, pr) { if (TRK.cannons) for (const c of TRK.cannons) if (pr.s >= c.s0 && pr.s < c.s0 + 14 && Math.abs(pr.lat) < pr.hw + 1 && Math.abs(k.y - pr.y) < 5) { k.fly = c; k.flyS = pr.s; k.flyL = pr.lat; k.drift = 0; k.charge = 0; k.boost = 0; k.dig = 0; k.leash = null; k.spin = k.spinR = k.flip = 0; k.roty = 0; k.tumble = 0; k.blink = 0; k.rampAir = false; sfx('launch', k, TRK.id === 'kitchen' ? 1 : 0); if (k.isPlayer) { G.onEvent('shake', .8, k); G.onEvent('msg', c.msg || 'Launch!', k); } if (near(k.x, k.z)) burst(k.x, k.y, k.z, 16, 9, [PC.orange, PC.yellow, PC.white], { add: .6, up: 9 }); if (TRK.onLaunch) TRK.onLaunch(c); return true; } return false; }
// how far the ground may drop in one step and still count as road under the wheels: a steep downhill does, the end of a ramp or a ledge does not
const dip = (k, pr, dt) => Math.max(.75, (k.path.at(pr.i).y - k.path.at(pr.i + 1).y) / k.path.ds * Math.abs(k.speed) * dt * 1.3 + .2);
function stepKart(k, dt, inp) {
  const cls = G.cls, racing = G.state === 'race' || G.state === 'done';
  for (const t of ['inv', 'blink', 'shrink', 'collar', 'cone', 'muddy', 'bark', 'trick', 'flat', 'gas', 'stink', 'calm']) if (k[t] > 0) k[t] = Math.max(0, k[t] - dt);
  k.scale = damp(k.scale, k.shrink > 0 ? .56 : 1, 7, dt); k.sy = damp(k.sy ?? 1, k.flat > 0 ? .16 : 1, k.flat > 0 ? 30 : 9, dt); k.sq = damp(k.sq, 0, 9, dt);
  if (k.rescue > 0) { // the paw balloon lowers you back onto the track
    k.rescue -= dt; if (k.rescue < .95 && !k.placed) { k.placed = true; const q = trackPoint(k.safe, clamp(LINE[MAIN.S[mod(Math.floor(k.safe / MAIN.ds), MAIN.N)].i], -3, 3)); Object.assign(k, { x: q.x, z: q.z, yaw: q.yaw, vdir: q.yaw, path: MAIN, idx: q.i, speed: 0, vy: 0, ry: q.y, spin: 0, spinR: 0, flip: 0, roty: 0, tumble: 0, ix: 0, iz: 0 }); project(MAIN, k.x, k.z, k.idx, k.pr); setProgress(k); }
    if (k.placed) k.y = k.ry + Math.max(0, k.rescue - .1) ** 2 * 5; else k.y += (k.fallV = Math.max(-30, (k.fallV || -8) - 30 * dt)) * dt * .5; if (k.rescue <= 0) { k.rescue = 0; k.ground = false; k.fallV = 0; k.inv = k.blink = 1.2; k.speed = 24; giveBoost(k, .7); } return;
  }
  if (k.fly) { // shot through the air along the map's own flight path
    const c = k.fly, u = (k.flyS - c.s0) / (c.s1 - c.s0), v = c.v0 ? lerp(lerp(c.v0, c.v, sstep(.1, .28, u)), c.out * 1.6, sstep(.74, 1, u)) : c.v; k.flyS += v * dt; k.steer = damp(k.steer, clamp(inp.steer, -1, 1), 8, dt); const pp = trackPoint(k.flyS); k.flyL = clamp(k.flyL + k.steer * 8 * dt, -pp.hw * .5, pp.hw * .5); const q = trackPoint(k.flyS, k.flyL); k.vy = (q.y - k.y) / dt; Object.assign(k, { x: q.x, y: q.y, z: q.z, yaw: k.yaw + wrapPi(q.yaw - k.yaw) * (1 - Math.exp(-6 * dt)), idx: q.i, speed: v, ground: false, drift: 0, yr: 0 }); k.vdir = q.yaw; project(MAIN, k.x, k.z, k.idx, k.pr); setProgress(k); k.gy = -140; k.inv = .8;
    if (k.flyS >= c.s1) { k.fly = null; k.yaw = k.vdir = q.yaw; k.vy = clamp((trackPoint(k.flyS + 2).y - q.y) / 2 * v, -20, 0) - 2; k.speed = c.out || c.v * .92; k.boost = 1; k.boostP = 1; k.tricked = false; } return; }
  if (k.mail > 0) { // the mail truck drives itself
    k.mail -= dt; const c = MAIN.S[mod(Math.floor(k.s / MAIN.ds), MAIN.N)], v = k.top * cls.speed * 1.52; k.speed = damp(k.speed, v, 4, dt); const s = k.s + k.speed * dt, i = mod(Math.floor(s / MAIN.ds), MAIN.N); if (k.path !== MAIN) { k.path = MAIN; k.idx = i; k.lat = 0; } const l = damp(k.lat, LINE[i] * .7, 2.4, dt), q = trackPoint(s, l), base = q.y + rampY(MAIN, mod(s, MAIN.len), l) + (TRK.dyn ? TRK.dyn(mod(s, MAIN.len), l) : 0); Object.assign(k, { x: q.x, z: q.z, idx: q.i, yaw: k.yaw + wrapPi(q.yaw - k.yaw) * (1 - Math.exp(-9 * dt)), drift: 0, yr: 0, inv: .4 }); k.vdir = k.yaw;
    // wheels on the road, all the way up a ramp and off the end of it
    if (k.ground && k.y - base < 1.3) { k.vy = lerp(k.vy, clamp((base - k.y) / dt, -30, 30), .5); k.y = base - k.y > 2 ? damp(k.y, base, 16, dt) : base; } else { k.ground = false; k.vy -= GRAV * (TRK.grav || 1) * dt; k.y += k.vy * dt; if (k.y <= base) { k.ground = true; k.y = base; k.vy = 0; } }
    project(MAIN, k.x, k.z, k.idx, k.pr); setProgress(k); if (tryCannon(k, k.pr)) return; k.gy = k.y; if (!c.noSafe) k.safe = k.s;
    if (k.mail <= 0) { let bad = false; for (let j = 0; j < 22; j++) if (MAIN.at(k.idx + j).noSafe) bad = true; if (bad && !k.done) k.mail = .1; else { k.mail = 0; k.inv = 1.6; giveBoost(k, 1); if (near(k.x, k.z)) burst(k.x, k.y + 1.5, k.z, 18, 8, [PC.white, PC.sky], { type: 5, life: 1, s0: .6 }); } } return; }
  if (k.dig > 0) { k.dig -= dt; const r = RAMPS.find(r => r.path === k.path && k.pr.s > r.s - 3 && k.pr.s < r.s + r.len + 2 && solidRamp(r)); if (r !== k.under) k.under = r && k.pr.s < r.s + 3 ? r : null; if (k.under) k.dig = Math.max(k.dig, .05); if (k.dig <= 0) { k.dig = 0; k.vy = 9; k.ground = false; k.hug = 1; k.hugY = k.gy; k.hugV = 0; k.inv = .8; giveBoost(k, .9); sfx('pop', k); if (near(k.x, k.z)) burst(k.x, k.y + .3, k.z, 20, 8, [PC.mud, PC.dust], { type: 1, up: 10, g: 22, s0: .5 }); for (const o of G.karts) if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 4.2 && Math.abs(o.y - k.y) < 3) hitKart(o, 'tumble', k); } }
  if (k.leash) { const L = k.leash, t = L.t; L.time -= dt; const dx = t.x - k.x, dz = t.z - k.z, d = Math.hypot(dx, dz); if (L.time <= 0 || d < 5.2 || d > 85 || t.rescue > 0 || t.fly || k.spin > 0) { if (k.spin <= 0) giveBoost(k, 1.1); if (d < 12 && t.collar <= 0 && t.inv <= 0) { t.speed *= .7; if (t.isPlayer) G.onEvent('msg', `${k.def.name} leashed you`, t); } k.leash = null; } else { k.boost = Math.max(k.boost, .1); k.speed = damp(k.speed, Math.max(t.speed, 30) + 24, 4, dt); if (d < 50) k.yaw += wrapPi(Math.atan2(dx, dz) - k.yaw) * (1 - Math.exp(-1.6 * dt)); } }
  const ctrl = racing && k.spin <= 0;
  if (k.flip > 0) k.flip = Math.max(0, k.flip - Math.max(k.flipR, k.ground ? 26 : 0) * dt); // one somersault, wheels down again by the time it lands
  if (k.spin > 0) { k.spinR ||= TAU * Math.max(1, Math.round(k.spin * (k.tumble ? 9 : 13) / TAU)) / k.spin; k.spin -= dt; k.roty += dt * k.spinR; if (k.spin <= 0) { k.roty = k.spinR = k.tumble = 0; } }
  let steerIn = ctrl ? clamp(inp.steer, -1, 1) : 0; if (k.gas > 0) steerIn = clamp(steerIn + Math.sin(G.clock * 7 + k.mass * 9) * .55, -1, 1); if (cls.assist && k.isPlayer && ctrl && k.ground && !k.drift && k.path === MAIN && Math.abs(inp.steer) < .2 && Math.abs(k.lat) > k.pr.hw - 3) { const e = wrapPi(k.yaw - Math.atan2(k.pr.tx, k.pr.tz)) + -Math.sign(k.lat) * .16; if (e * k.lat < 0) steerIn = clamp(steerIn + clamp(e * 1.7, -.65, .65), -1, 1); } /* Good Boy only: a gentle nudge off the verge */ k.steer = damp(k.steer, steerIn, k.drift && k.isPlayer ? 7 : 13, dt);
  // ── speed
  const offroad = k.off && k.boost <= 0 && k.collar <= 0; let top = k.top * cls.speed * (k.topMul || 1) * (1 + k.bones * .006);
  if (offroad) top *= .5; if (k.inMud && k.boost <= 0 && k.collar <= 0) top *= .5; if (k.shrink > 0) top *= .74; if (k.flat > 0) top *= .5; if (k.gas > 0) top *= .74; if (k.dig > 0) top *= 1.1; if (k.collar > 0) top *= 1.17; if (k.muddy > 0 && !k.isPlayer) top *= .93; if (k.drift) top *= .985;
  if (k.boost > 0) { k.boost -= dt; const bt = k.top * cls.speed * (1 + .33 * k.boostP); if (k.speed < bt) k.speed = Math.min(bt, k.speed + 62 * dt); }
  else if (ctrl && inp.gas && !inp.brake) { if (k.speed < top) k.speed += (top * 1.045 - k.speed) * k.acc * dt * (k.speed < top * .5 ? 1.5 : 1.1); else k.speed = damp(k.speed, top, offroad ? 3.4 : 1.25, dt); }
  else k.speed = damp(k.speed, 0, k.spin > 0 ? 1.5 : .7, dt);
  if (ctrl && inp.brake) k.speed = k.speed > .5 ? Math.max(0, k.speed - 46 * dt) : Math.max(-11, k.speed - 16 * dt);
  // ── hop, drift, tricks
  const press = ctrl && inp.drift && !k.driftHeld; k.driftHeld = !!(ctrl && inp.drift);
  if (press) { if (k.ground) { k.vy = 6.2; k.ground = false; k.hug = 1; k.hugY = k.gy; k.hugV = 0; k.hop = 1; k.hopDir = 0; k.sq = .22; if (k.isPlayer) sfx('hop'); } if ((k.rampT > 0 || (!k.ground && k.bigAir)) && !k.tricked) { k.tricked = true; k.trick = .55; if (k.isPlayer) { sfx('trick'); G.onEvent('msg', 'Trick!', k); } } }
  if (k.rampT > 0) k.rampT -= dt;
  if (k.drift && (!k.driftHeld || k.speed < 15 || k.spin > 0)) { if (k.lvl > 0 && k.spin <= 0 && k.speed > 12) { giveBoost(k, [0, .75, 1.35, 2.1][k.lvl]); if (near(k.x, k.z)) burst(k.x, k.y + .5, k.z, 9, 7, CHARGE[k.lvl], { add: 1, life: .5, up: 3 }); } k.drift = 0; k.charge = 0; k.lvl = 0; }
  const sp = Math.abs(k.speed), dirS = k.speed < -.5 ? -1 : 1; let yr = 0;
  if (k.drift) { const into = k.steer * k.drift; const [d0, d1] = driftRate(k); k.driftT += dt; k.lean = damp(k.lean || 0, Math.max(0, into), into > .1 ? DR.build : 8, dt); yr = -k.drift * (d0 + d1 * into) * (.8 + .2 * k.turn / 1.2) * clamp(sp / 34, .5, 1.12) * (k.isPlayer ? lerp(.7, 1, sstep(0, .25, k.driftT)) : 1); k.charge += dt * (.62 + .62 * Math.max(0, into)) * (k.ground ? 1 : .4); const L = k.charge > 2.75 ? 3 : k.charge > 1.6 ? 2 : k.charge > .72 ? 1 : 0; if (L > k.lvl) { k.lvl = L; if (k.isPlayer) { sfx('charge', k, L); G.onEvent('level', L, k); } } }
  else yr = -k.steer * k.turn * sstep(0, 13, sp) * (sp > 30 ? lerp(1, .86, sstep(30, 62, sp)) : 1) * dirS * (k.ground ? 1 : k.isPlayer ? .85 : .55);
  k.yaw += yr * dt; k.yr = yr;
  k.vdir += wrapPi(k.yaw - k.vdir) * (1 - Math.exp(-(k.drift ? k.isPlayer ? DR.grip : 3.5 : k.ground ? k.isPlayer ? 8 : 10 : k.isPlayer ? 4.5 : 2.4) * dt));
  k.ix = damp(k.ix, 0, 4.5, dt); k.iz = damp(k.iz, 0, 4.5, dt);
  k.x += (Math.sin(k.vdir) * k.speed + k.ix) * dt; k.z += (Math.cos(k.vdir) * k.speed + k.iz) * dt;
  // ── where are we
  let pr = project(k.path, k.x, k.z, k.idx, k.pr);
  // where the pier and the shortcut part, slide onto whichever is nearer: no bump, and no gap to drop into
  if (DIVE && k.spin <= 0 && held(k) && k.y > pr.y - 1.6 && k.y < pr.y + 3.6) {
    if (k.path === DIVE && pr.s < 44 && pr.lat > pr.hw - 1.3) { const d = project(MAIN, k.x, k.z, nearestOn(MAIN, k.x, k.z), k.prD), om = Math.abs(d.lat) - d.hw + 1.2, od = pr.lat - pr.hw + 1.3; if (om <= od) { k.path = MAIN; k.idx = d.i; pr = project(MAIN, k.x, k.z, d.i, k.pr); } else edgeSlide(k, pr, Math.min(od, 18 * dt), dt, true); }
    if (k.path === MAIN && pr.gapL && pr.lat < 1.2 - pr.hw && Math.abs(pr.s - DIVE.from) < 70) { const d = project(DIVE, k.x, k.z, nearestOn(DIVE, k.x, k.z), k.prD), om = -pr.lat - pr.hw + 1.2; if (d.lat > d.hw - 1.3 && d.lat - d.hw + 1.3 > om) edgeSlide(k, pr, Math.min(om, 18 * dt), dt, true); }
  }
  if (k.path === MAIN) { if (DIVE && pr.gapL && pr.lat < -(pr.hw - .5)) { const d = project(DIVE, k.x, k.z, nearestOn(DIVE, k.x, k.z), k.prD); if (Math.abs(d.lat) < d.hw + 1.2 && d.s < DIVE.len - 4 && (d.s > 44 || Math.abs(d.lat) - d.hw + 1.3 < -pr.lat - pr.hw + 1.2)) { k.path = DIVE; k.idx = d.i; pr = project(DIVE, k.x, k.z, d.i, k.pr); } } }
  else if (pr.s < 34 || pr.s > DIVE.gapB + 6) { const g = mod(Math.round(lerp(DIVE.from, DIVE.to, pr.s / DIVE.len) / MAIN.ds), MAIN.N), d = project(MAIN, k.x, k.z, g, k.prD); if (Math.abs(d.lat) < d.hw - .4) { k.path = MAIN; k.idx = d.i; pr = project(MAIN, k.x, k.z, d.i, k.pr); } }
  k.idx = pr.i; setProgress(k);
  // ── rivals follow the road below when they jump. Humans steer for themselves
  const ry = Math.atan2(pr.tx, pr.tz); if (k.rampAir && !k.isPlayer && !k.ground && k.spin <= 0 && Math.abs(wrapPi(ry - k.ryaw)) < .3) { const d = wrapPi(ry - k.ryaw) * .95; k.yaw += d; k.vdir += d; const L = pr.hw - 1.7, o = Math.abs(pr.lat) - L, sd = Math.sign(pr.lat); if (o > -2.5) { const a = wrapPi(ry + sd * .05 - k.vdir); if (a * sd > 0) { const e = 1 - Math.exp(-7 * dt); k.vdir += a * e; k.yaw += wrapPi(ry - k.yaw) * e * .7; } if (o > 0) { const m = Math.min(o, 14 * dt); k.x -= pr.rx * sd * m; k.z -= pr.rz * sd * m; pr.lat -= sd * m; } } } k.ryaw = ry; if (k.ground) k.rampAir = false;
  // ── walls
  const gapHere = pr.lat < 0 ? pr.gapL || pr.openL : pr.gapR || pr.openR, freeDive = k.path === DIVE && (pr.s < 36 || pr.s > DIVE.len - 18 || pr.air), lim = (pr.lat < 0 ? pr.wL : pr.wR) - KR, over = Math.abs(pr.lat) - lim;
  if (over > 0 && !gapHere && !freeDive && k.isPlayer && !k.ground && k.y < pr.y + wallTop(pr) && k.y > pr.y - 4) { // clipping a rail or fence in the air only stops you going further out. It never turns you or throws you back
    const sd = Math.sign(pr.lat), m = Math.min(over, 26 * dt); k.x -= pr.rx * sd * m; k.z -= pr.rz * sd * m; pr.lat -= sd * m; const vx = Math.sin(k.vdir) * k.speed, vz = Math.cos(k.vdir) * k.speed, vn = (vx * pr.rx + vz * pr.rz) * sd; if (vn > 0) { const ax = vx - pr.rx * sd * vn, az = vz - pr.rz * sd * vn; if (ax * ax + az * az > 9) { k.vdir = Math.atan2(ax, az); k.speed = Math.max(Math.hypot(ax, az), k.speed * .9); } } const io = (k.ix * pr.rx + k.iz * pr.rz) * sd; if (io > 0) { k.ix -= pr.rx * sd * io; k.iz -= pr.rz * sd * io; }
  } else if (over > 0 && !gapHere && !freeDive && k.y < pr.y + wallTop(pr) && k.y > pr.y - 4) {
    const sd = Math.sign(pr.lat); k.x -= pr.rx * sd * over; k.z -= pr.rz * sd * over; pr.lat -= sd * over; const vx = Math.sin(k.vdir) * k.speed + k.ix, vz = Math.cos(k.vdir) * k.speed + k.iz, vn = (vx * pr.rx + vz * pr.rz) * sd;
    if (vn > 0) { const hard = clamp(vn / 22) * (k.ground ? 1 : .35), out = k.isPlayer ? .6 + vn * .16 : k.ground ? 2.5 + vn * .35 : 1; k.speed *= 1 - (k.isPlayer ? .2 : .32) * hard; k.ix = -pr.rx * sd * out; k.iz = -pr.rz * sd * out; const ty = Math.atan2(pr.tx, pr.tz), w = wrapPi(ty - k.yaw); if (Math.abs(w) < 1.6) { if (k.isPlayer) { k.yaw += w * (1 - Math.exp(-5 * dt)) + w * .24 * hard; k.vdir += wrapPi(ty - k.vdir) * .8; } else { k.yaw += w * (.22 + .3 * hard); k.vdir = k.yaw; } } if (hard > (k.isPlayer ? .5 : .28)) { k.drift = 0; k.charge = 0; k.lvl = 0; if (near(k.x, k.z)) burst(k.x + pr.rx * sd, k.y + .7, k.z + pr.rz * sd, 7, 8, [PC.yellow, PC.orange], { add: 1, s0: .35, up: 4, life: .45, type: 0 }); if (k.isPlayer) { sfx('bump', k, hard); G.onEvent('shake', hard, k); } } }
  }
  // open edges have a low lip: slides and ordinary hops are caught, a real mistake goes over
  if ((pr.lat < 0 ? pr.openL : pr.openR) && pr.kind === 'p' && !pr.air && k.spin <= 0 && held(k) && k.y > pr.y - 1.6 && k.y < pr.y + 3.6) { const o = Math.abs(pr.lat) - pr.hw - (k.isPlayer ? SHO - .75 : -1); if (o > 0 && o < 2.4) edgeSlide(k, pr, o, dt); }
  if (TRK.force) TRK.force(k, dt, pr);
  if (tryCannon(k, pr)) return;
  // ── height
  if (k.dig <= 0) k.under = null; let gy = groundAt(k.path, pr, k.x, k.z, k.under); if (DIVE && k.path === MAIN && pr.gapL && gy < -20) { const d = project(DIVE, k.x, k.z, nearestOn(DIVE, k.x, k.z), k.prD); if (Math.abs(d.lat) < d.hw + .8) gy = Math.max(gy, groundAt(DIVE, d, k.x, k.z)); }
  if (k.path === DIVE && gy < -20 || (k.path === DIVE && Math.abs(pr.lat) > pr.hw)) { const g = mod(Math.round(lerp(DIVE.from, DIVE.to, pr.s / DIVE.len) / MAIN.ds), MAIN.N), d = project(MAIN, k.x, k.z, g, k.prD); if (Math.abs(d.lat) < d.hw + 6) gy = Math.max(gy, groundAt(MAIN, d, k.x, k.z)); }
  if (TER && gy < -20 && Math.abs(k.x) < TER.size / 2 - 10) { const ty = terrainY(k.x, k.z); if (ty < k.y + 2.5) gy = Math.max(gy, ty); }
  k.gy = gy; const onRamp = !k.under && Math.abs(pr.lat) < pr.hw && rampY(k.path, pr.s, pr.lat) > .55; if (onRamp) k.rampT = .3;
  if (k.ground) { const drop = k.y - gy; if (drop > dip(k, pr, dt) || (k.wasRamp && !onRamp && drop > .3)) { k.ground = false; k.vy = clamp(k.vyG || 0, -8, 24); k.bigAir = k.wasRamp || drop > 1.5; k.rampAir = !!k.wasRamp; if (k.rampAir && k.path === DIVE) { k.speed = Math.max(k.speed, 47); k.vy = Math.max(k.vy, 14); }   // the diving board always has enough spring to make it across
    k.air = 0; k.vdir = k.yaw; } else { k.vyG = lerp(k.vyG || 0, clamp((gy - k.y) / dt, -30, 30), .5); k.y = gy; } }
  // a hop is measured from the road, so on a downhill it follows the slope instead of sailing off it. A real drop ends that, and you keep the speed you were falling at
  if (k.hug && !k.ground) { const d = gy - k.hugY; if (k.spin > 0) k.hug = 0; else if (d < -dip(k, pr, dt)) { k.hug = 0; k.vy += k.hugV; } else { k.y += Math.min(0, d); k.hugV = Math.min(0, d) / dt; k.hugY = gy; } }
  if (!k.ground) { k.air += dt; k.vy -= GRAV * (TRK.grav || 1) * dt; k.y += k.vy * dt; if (k.y <= gy && k.y > gy - 3.2) { const hard = -k.vy; k.y = gy; k.ground = true; k.hug = 0; k.vyG = 0; k.sq = clamp(hard * .018, .05, .3);
      if (k.tricked) { giveBoost(k, .85, .8); k.tricked = false; } k.bigAir = false; if (hard > 9) { if (near(k.x, k.z)) for (let i = 0; i < 8; i++) puff(k.x + rnd(1), k.y + .2, k.z + rnd(1), rnd(6), 1.5, rnd(6), .6, .6, 2, PC.smoke, .5); if (k.isPlayer) { sfx('land'); G.onEvent('shake', .25, k); } }
      if (k.hop && k.driftHeld && Math.abs(k.steer) > .22 && k.speed > 18) { k.drift = Math.sign(k.steer); k.driftT = k.lean = 0; k.charge = 0; k.lvl = 0; if (k.isPlayer) sfx('screech'); } k.hop = 0; } }
  else if (k.driftHeld && !k.drift && Math.abs(k.steer) > .35 && k.speed > 20 && !k.hop) { k.drift = Math.sign(k.steer); k.driftT = k.lean = 0; k.charge = 0; k.lvl = 0; }
  k.wasRamp = onRamp;
  const a = Math.abs(pr.lat); k.off = k.ground && a > pr.hw + 1.2 && pr.kind === 'r'; if (k.ground && !k.off && !pr.gapL && pr.kind !== 'd' && k.path === MAIN && !MAIN.S[pr.i].noSafe && Math.abs(pr.lat) < pr.hw) k.safe = k.s;
  if (k.y < WATER_Y - .7 || (k.y < pr.y - (TER ? 14 : 20))) { k.rescue = k.isPlayer ? 1.45 : 2; dropBones(k, 3); k.placed = false; k.hug = 0; k.boost = 0; k.drift = 0; k.item = k.isPlayer ? k.item : null; k.dig = 0; k.leash = null; if (TER) { if (near(k.x, k.z)) { burst(k.x, .2, k.z, 26, 9, [PC.water, PC.sky, PC.white], { type: 1, up: 13, life: 1.1, s0: .7, g: 20 }); puff(k.x, .3, k.z, 0, 0, 0, .8, 1, 9, PC.water, .8, 3); sfx('splash', k); } } else { sfx('fall', k); if (near(k.x, k.z)) burst(k.x, k.y + 2, k.z, 12, 5, [PC.white], { type: 0, up: 4, g: 2, s0: 1, s1: 3, a: .8 }); } k.ai.dive = false; if (k.isPlayer) G.onEvent('msg', TER ? 'Fished out!' : TRK.fallMsg || 'Long way down!', k); return; }
  // ── pads and mud
  k.inMud = false; if (k.ground && k.path === MAIN) { for (const p of PADS) if (Math.abs(k.s - p.s) < 4 && Math.abs(k.lat - p.lat) < 3) { if (k.boost < .7) giveBoost(k, 1.05); } for (const p of MUDS) if ((k.s - p.s) ** 2 + (k.lat - p.lat) ** 2 < p.r * p.r * 1.1) { k.inMud = true; if (Math.random() < .5 && near(k.x, k.z)) puff(k.x + rnd(.9), k.y + .3, k.z + rnd(.9), rnd(4), 4 + Math.random() * 4, rnd(4), .6, .35, .25, PC.mud, 1, 1, 0, 16); } }
  // ── slipstream
  let sl = false; if (k.speed > 30 && k.ground && !k.off) for (const o of G.karts) { if (o === k || o.rescue > 0) continue; const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz); if (d > 4 && d < 17 && Math.abs(wrapPi(Math.atan2(dx, dz) - k.vdir)) < .2 && o.speed > 25) { sl = true; break; } }
  k.slip = sl ? k.slip + dt : k.slip < 0 ? k.slip + dt : Math.max(0, k.slip - dt * 2); if (k.slip > 1.5) { k.slip = -5; giveBoost(k, .9, .7); if (k.isPlayer) G.onEvent('msg', 'Slipstream!', k); }
}
function setProgress(k) {
  const s = k.path === MAIN ? k.pr.s : lerp(DIVE.from, DIVE.to, clamp(k.pr.s / DIVE.len)); let d = s - k.s; if (d > MAIN.len / 2) d -= MAIN.len; if (d < -MAIN.len / 2) d += MAIN.len; k.total += d; k.s = s; k.lat = k.pr.lat;
  const lap = Math.floor(k.total / MAIN.len) + 1; if (lap > k.lap && G.state !== 'grid') { if (k.lap > 0) { k.laps.push(k.time - k.lapT); k.lapT = k.time; } k.lap = lap; if (lap > LAPS && !k.done) { k.done = true; k.place = G.karts.filter(o => o.done).length; k.finish = k.time; G.onEvent('finish', k); } else if (k.isPlayer && lap > 1) G.onEvent('lap', lap, k); }
}

// ───────── items in the world ─────────
function takeTreat(k, gold) { if (k.item || k.roll > 0 || k.done) return; k.roll = 1.25; k.rollGold = gold; if (k.isPlayer) { sfx('pickup'); G.onEvent('roll', 0, k); } }
function fireItem(k, back, ahead) {
  if (!k.item || k.spin > 0 || k.rescue > 0 || k.done) return; const it = ITEMS[k.item], base = it.base || k.item; k.ammo--; const f = fwd(k, back ? -2.6 : 2.6), y = k.y + .7;
  if (base === 'bacon') { giveBoost(k, 1.5); if (!k.isPlayer) sfx('boost', k); if (near(k.x, k.z)) burst(k.x, k.y + .6, k.z, 10, 5, [PC.orange, PC.yellow], { add: 1, life: .5 }); }
  else if (base === 'ball') { const yaw = back ? k.yaw + Math.PI : k.yaw; G.shots.push({ t: 'ball', x: f[0], y, z: f[1], yaw, v: back ? 46 : Math.max(k.speed, 30) + 30, own: k, age: 0, idx: k.idx, path: k.path, pr: {}, hits: 0, life: 8 }); sfx('throw', k); }
  else if (base === 'frisbee') { const tgt = G.order[k.rank - 1]; G.shots.push({ t: 'frisbee', x: f[0], y: y + .3, z: f[1], yaw: k.yaw, v: Math.max(k.speed, 30) + 22, own: k, tgt, age: 0, idx: k.idx, path: MAIN, pr: {}, hits: 0, life: 14, s: k.s, lat: k.lat }); sfx('throw', k); if (tgt && tgt.isPlayer) G.onEvent('warn', 'frisbee', tgt); }
  else if (base === 'leash') { let t = null, bd = 80; for (const o of G.karts) if (o !== k && o.total > k.total && o.total - k.total < 110 && !o.done && o.rescue <= 0) { const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < bd) { bd = d; t = o; } } if (t) { k.leash = { t, time: 2.6 }; sfx('whip', k); if (t.isPlayer) G.onEvent('warn', 'Leash!', t); } else giveBoost(k, 1.1); }
  else if (base === 'dig') { k.dig = 3.4; k.drift = 0; k.lvl = 0; k.charge = 0; k.gas = 0; sfx('dig', k); if (near(k.x, k.z)) burst(k.x, k.y + .3, k.z, 22, 7, [PC.mud, PC.dust], { type: 1, up: 9, g: 20, s0: .5 }); }
  else if (base === 'hydrant') { const q = fwd(k, -3.4), pr = project(k.path, q[0], q[1], k.idx, {}), gy = groundAt(k.path, pr, q[0], q[1]); if (gy > -90) G.drops.push({ t: 'hydrant', x: q[0], y: gy, z: q[1], s: k.path === MAIN ? pr.s : k.s, lat: pr.lat, own: k, age: 0, r: 2.6, yaw: k.yaw }); sfx('hydrant', k); }
  else if (base === 'mail') { k.mail = 5.2; k.dig = 0; k.under = null; k.spin = 0; k.drift = 0; k.gas = 0; k.flat = 0; sfx('horn', k); tell(k, 'Special delivery!', `${k.def.name} caught the mail truck`); if (near(k.x, k.z)) burst(k.x, k.y + 1.5, k.z, 20, 8, [PC.white, PC.sky], { type: 5, life: 1, s0: .6 }); }
  else if (base === 'stink') { k.stink = 3.2; k.stT = 0; sfx('toot', k); giveBoost(k, .4, .5); }
  else if (base === 'puddle' && ahead) { const v = Math.max(k.speed, 12) + 27; G.shots.push({ t: 'lob', x: f[0], y: k.y + 1.6, z: f[1], yaw: k.yaw, v, vy: 12, own: k, age: 0, idx: k.idx, path: k.path, pr: {}, life: 4 }); sfx('throw', k); }
  else if (base === 'puddle') { const q = fwd(k, -2.8); const pr = project(k.path, q[0], q[1], k.idx, {}); const gy = groundAt(k.path, pr, q[0], q[1]); if (gy > -90) G.drops.push({ x: q[0], y: gy + .08, z: q[1], s: k.path === MAIN ? pr.s : k.s, lat: pr.lat, own: k, age: 0, r: 1.75, yaw: Math.random() * 6 }); sfx('squirt', k); }
  else if (base === 'bark') { G.waves.push({ x: k.x, y: k.y + 1, z: k.z, r: 2, own: k, hit: new Set([k]) }); k.bark = .6; sfx('bark', k, 1.6); giveBoost(k, .5, .6); if (k.isPlayer) G.onEvent('shake', .6, k); }
  else if (base === 'squirrel') { const tgt = G.order[0] === k ? G.order[1] : G.order[0]; G.shots.push({ t: 'squirrel', x: f[0], y: k.y, z: f[1], yaw: k.yaw, v: 74, own: k, tgt, age: 0, idx: k.idx, path: MAIN, pr: {}, life: 26, s: k.s, lat: k.lat, orbit: 0 }); sfx('squeak', k); tell(k, 'Squirrel away!', `${k.def.name} let a squirrel loose`); }
  else if (base === 'bath') { sfx('bath'); tell(k, 'Bath time for everyone!', `${k.def.name} ran a bath`); for (const o of G.karts) if (o !== k && !o.done && o.collar <= 0) { if (o.cone > 0) { o.cone = 0; continue; } o.shrink = 3.2 + (7 - o.rank) * .42; if (o.rescue <= 0) { o.speed *= .7; o.drift = 0; } if (near(o.x, o.z)) burst(o.x, o.y + 2, o.z, 14, 4, [PC.white, PC.sky], { type: 6, life: 1.4, g: 1, up: 3, s0: .5, s1: .9 }); } }
  else if (base === 'collar') { k.collar = 7; k.spin = 0; sfx('collar', k); if (k.isPlayer) G.onEvent('collar', 0, k); }
  else if (base === 'mud') { sfx('splat', k); let n = 0; for (const o of G.karts) if (o.rank < k.rank && !o.done && o.collar <= 0) { o.muddy = o.isPlayer ? 1.3 : 5.5; n++; if (o.isPlayer) G.onEvent('mud', 0, o); } if (k.isPlayer) G.onEvent('msg', n ? `Splattered ${n}` : 'Nobody ahead', k); if (near(k.x, k.z)) burst(k.x, k.y + 1.5, k.z, 24, 10, [PC.mud, srgb('#8a5a34')], { type: 1, up: 9, s0: .5, s1: .3, g: 20 }); }
  else if (base === 'cone') { k.cone = 16; sfx('pop', k); }
  if (k.ammo <= 0) { k.item = null; k.ammo = 0; } if (k.isPlayer) G.onEvent('item', 0, k);
}
function stepShots(dt) {
  for (const o of G.shots) {
    o.age += dt; if (o.age > o.life) { o.dead = 1; continue; }
    if (o.t === 'lob') { o.vy -= 30 * dt; o.y += o.vy * dt; o.x += Math.sin(o.yaw) * o.v * dt; o.z += Math.cos(o.yaw) * o.v * dt; const pr = project(o.path, o.x, o.z, o.idx, o.pr); o.idx = pr.i; const sd = Math.sign(pr.lat), ov = Math.abs(pr.lat) - (sd < 0 ? pr.wL : pr.wR) + 1; if (ov > 0 && !(sd < 0 ? pr.gapL || pr.openL : pr.gapR || pr.openR)) { o.x -= pr.rx * sd * ov; o.z -= pr.rz * sd * ov; pr.lat -= sd * ov; }
      const gy = groundAt(o.path, pr, o.x, o.z), t = G.karts.find(k => k !== o.own && k.rescue <= 0 && k.dig <= 0 && (k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 3.4 && Math.abs(k.y + .8 - o.y) < 1.5); if (t) { hitKart(t, 'spin', o.own); o.dead = 1; if (near(o.x, o.z)) burst(o.x, o.y, o.z, 14, 6, PC.pee, { type: 1, s0: .45, up: 5, g: 18 }); }
      else if (gy > -90 && o.vy < 0 && o.y <= gy + .1 && o.y > gy - 3) { o.dead = 1; G.drops.push({ x: o.x, y: gy + .08, z: o.z, s: o.path === MAIN ? pr.s : o.own.s, lat: pr.lat, own: o.own, age: 0, r: 1.75, yaw: Math.random() * 6 }); sfx('squirt', o); if (near(o.x, o.z)) burst(o.x, gy + .2, o.z, 10, 5, PC.pee, { type: 1, s0: .4, up: 5, g: 18 }); } else if (o.y < pr.y - 20) o.dead = 1; continue; }
    const T = o.tgt;
    if (o.t === 'ball' || !T) { o.x += Math.sin(o.yaw) * o.v * dt; o.z += Math.cos(o.yaw) * o.v * dt; const pr = project(o.path, o.x, o.z, o.idx, o.pr); o.idx = pr.i; const lim = (pr.lat < 0 ? pr.wL : pr.wR) - .5; if (Math.abs(pr.lat) > lim && !(pr.lat < 0 ? pr.gapL || pr.openL : pr.openR)) { const s = Math.sign(pr.lat); o.x -= pr.rx * s * (Math.abs(pr.lat) - lim); o.z -= pr.rz * s * (Math.abs(pr.lat) - lim); let vx = Math.sin(o.yaw), vz = Math.cos(o.yaw); const vn = vx * pr.rx + vz * pr.rz; if (vn * s > 0) { vx -= 2 * vn * pr.rx; vz -= 2 * vn * pr.rz; o.yaw = Math.atan2(vx, vz); if (++o.hits > 6) o.dead = 1; if (near(o.x, o.z)) sfx('boing', o); } } const gy = groundAt(o.path, pr, o.x, o.z); if (gy < -90 || gy < o.y - 6) { o.y -= 26 * dt; if (o.y < pr.y - 16) o.dead = 1; } else o.y = damp(o.y, gy + .65 + Math.abs(Math.sin(o.age * 11)) * .5, 18, dt); }
    else {
      const dx = T.x - o.x, dz = T.z - o.z, d = Math.hypot(dx, dz); if (T.done || T.rescue > 1.7) { if (o.t === 'frisbee') o.dead = 1; }
      if (o.orbit > 0) { o.orbit += dt; const a = o.orbit * 9; o.x = T.x + Math.cos(a) * 2.7; o.z = T.z + Math.sin(a) * 2.7; o.y = T.y; o.yaw = -a; if (o.orbit > 1.9) { o.dead = 1; if (near(o.x, o.z)) burst(o.x, o.y + .6, o.z, 8, 4, PC.smoke, { type: 0, s1: 1.6, life: .5, a: .7 }); } continue; }
      if (d < (o.t === 'squirrel' ? 30 : 24)) { const want = Math.atan2(dx, dz); o.yaw += clamp(wrapPi(want - o.yaw), -5.2 * dt, 5.2 * dt); const v = Math.max(o.v, T.speed + 13); o.x += Math.sin(o.yaw) * v * dt; o.z += Math.cos(o.yaw) * v * dt; const pr = project(MAIN, o.x, o.z, o.idx, o.pr); o.idx = pr.i; o.s = pr.s; o.lat = pr.lat; o.y = damp(o.y, Math.max(groundAt(MAIN, pr, o.x, o.z), T.y - 1) + (o.t === 'squirrel' ? .3 : 1), 12, dt); if (o.t === 'frisbee' && o.age > 1.5 && d > 6 && Math.abs(wrapPi(want - o.yaw)) > 1.4) { if (++o.hits > 40) o.dead = 1; } }
      else { o.s += o.v * dt; const i = mod(Math.floor(o.s / MAIN.ds), MAIN.N); o.lat = damp(o.lat, LINE[i], 2.5, dt); const q = trackPoint(o.s, o.lat); o.yaw = q.yaw; o.x = q.x; o.z = q.z; o.y = damp(o.y, q.y + (o.t === 'squirrel' ? .35 : 1), 14, dt); o.idx = q.i; }
      if (o.t === 'squirrel' && d < 3.4) { o.orbit = .01; if (hitKart(T, 'dizzy', o.own)) { if (T.isPlayer) G.onEvent('msg', 'SQUIRREL!', T); } sfx('squeak', T); }
    }
    if (o.t !== 'squirrel') { for (const k of G.karts) { if (k === o.own && o.age < .7) continue; if ((k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 3.4 && Math.abs(k.y + .6 - o.y) < 2.6 && k.rescue <= 0 && k.dig <= 0) { hitKart(k, o.t === 'frisbee' ? 'tumble' : 'spin', o.own); o.dead = 1; break; } } for (const p of G.drops) if (!o.dead && !p.t && (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < 4) { o.dead = p.dead = 1; if (near(o.x, o.z)) burst(p.x, p.y, p.z, 10, 5, PC.pee, { type: 1, s0: .4 }); } }
    if (o.dead && o.t !== 'squirrel' && near(o.x, o.z)) burst(o.x, o.y, o.z, 9, 6, o.t === 'ball' ? srgb('#d8f03c') : srgb('#ff5a43'), { type: 1, s0: .4, life: .5 });
  }
  G.shots = G.shots.filter(o => !o.dead);
  for (const p of G.drops) { p.age += dt; if (p.age > (p.t === 'stink' ? 4.6 : p.t === 'hydrant' ? 20 : 55)) p.dead = 1; for (const k of G.karts) if (!p.dead && !(k === p.own && p.age < (p.t === 'stink' ? 9 : .8)) && (k.x - p.x) ** 2 + (k.z - p.z) ** 2 < (p.r + (p.t ? .5 : .2)) ** 2 && Math.abs(k.y - p.y) < (p.t ? 3 : 1.5) && k.rescue <= 0 && k.dig <= 0 && !k.fly) {
      if (p.t === 'stink') { if (k.collar <= 0 && k.mail <= 0) { if (k.isPlayer && k.gas <= 0) { G.onEvent('gas', 0, k); } k.gas = 1.1; } continue; } if (!k.ground) continue;
      if (p.t === 'hydrant') { if (k.collar > 0 || k.mail > 0) p.dead = 1; else { const cone = k.cone; if (hitKart(k, 'launch', p.own) || cone > k.cone) p.dead = 1; if (p.dead && near(p.x, p.z)) burst(p.x, p.y + 1, p.z, 18, 6, [PC.water, PC.sky], { type: 1, up: 15, g: 20, s0: .5 }); } continue; } // one dog each, then it is gone
      hitKart(k, 'spin', p.own); p.dead = 1; if (near(p.x, p.z)) burst(p.x, p.y + .2, p.z, 14, 6, PC.pee, { type: 1, s0: .45, up: 7, g: 18 }); } } G.drops = G.drops.filter(o => !o.dead); if (G.drops.length > 34) G.drops.shift();
  for (const w of G.waves) { w.r += 78 * dt; for (const k of G.karts) if (!w.hit.has(k) && Math.hypot(k.x - w.x, k.z - w.z) < w.r && Math.abs(k.y - w.y) < 8) { w.hit.add(k); hitKart(k, 'tumble', w.own); } for (const l of [G.shots, G.drops]) for (const o of l) if (o.own !== w.own && !o.dead && Math.hypot(o.x - w.x, o.z - w.z) < w.r) o.dead = 1; if (w.r > 30) w.dead = 1; } G.waves = G.waves.filter(w => !w.dead);
}
function stepTreats(dt) { for (const t of G.treats) { if (t.off > 0) { t.off -= dt; if (t.off <= 0) t.pop = 0; continue; } t.pop = Math.min(1, t.pop + dt * 3); for (const k of G.karts) if (k.rescue <= 0 && (k.x - t.x) ** 2 + (k.z - t.z) ** 2 < (k.fly ? 20 : 4.6) && Math.abs(k.y + 1 - t.y) < (k.fly ? 8 : 3)) { t.off = .9; takeTreat(k, t.gold); if (near(t.x, t.z)) burst(t.x, t.y, t.z, 12, 7, t.gold ? [PC.yellow, PC.white] : [PC.pink, PC.sky, PC.yellow, PC.white], { life: .65, add: .5, s0: .6 }); break; } } }
// ───────── golden bones: each one makes you a touch faster, up to ten. A hit or a fall knocks three loose
const BONES = 10;
function dropBones(k, n) { n = Math.min(n, k.bones || 0); if (!n) return; k.bones -= n; if (near(k.x, k.z)) burst(k.x, k.y + 1.2, k.z, n * 4, 7, [PC.yellow, PC.white], { type: 2, life: .8, s0: .5, up: 8, g: 18 }); if (k.isPlayer) G.onEvent('bones', -n, k); }
function stepBones(dt) { for (const b of G.bones) { if (b.off > 0) { b.off -= dt; continue; } for (const k of G.karts) { const dx = k.x - b.x, dz = k.z - b.z; if (dx * dx + dz * dz > 3.2 || Math.abs(k.y + .8 - b.y) > 2 || k.rescue > 0 || k.dig > 0) continue; b.off = 5; if (k.bones < BONES) k.bones++; if (k.isPlayer) { k.boneRun = G.clock - (k.boneT ?? -9) < 1.2 ? (k.boneRun || 0) + 1 : 0; k.boneT = G.clock; sfx('bone', k, k.boneRun); G.onEvent('bones', 1, k); } if (near(b.x, b.z)) burst(b.x, b.y, b.z, 5, 4, [PC.yellow, PC.white], { type: 2, life: .45, s0: .45, add: .6 }); break; } } }
// the longest stretches of easy road, away from ramps, treats and thin air
const calmRoad = (s, len) => { for (let d = 0; d < len; d += 4) { const p = MAIN.at(Math.floor(mod(s + d, MAIN.len) / MAIN.ds)); if (p.air || p.noSafe || p.hw < 7.4 || Math.abs(p.ks) > .0085) return false; } return true; };
const awayFrom = (s, list, a, b) => list.every(q => { const d = mod((q.s ?? q) - s + a, MAIN.len); return d > a + b; });
function addKickers() { // little wedges on one side of the road: a hop, a trick, a boost
  const L = MAIN.len, want = TRK.kick ?? 3, got = []; for (let i = 0; i < 400 && got.length < want; i++) { const s = mod((got.length + .5) / want * L + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4, L); if (s < 70 || s > L - 60 || !calmRoad(s - 24, 92) || !awayFrom(s, TREAT_ROWS, 14, 44) || !awayFrom(s, RAMPS, 100, 110) || !awayFrom(s, PADS, 16, 14) || !awayFrom(s, got, 160, 160) || (TRK.busy && TRK.busy(s))) continue; got.push({ s }); const hw = trackPoint(s).hw, sd = got.length % 2 ? 1 : -1, w = 2.5, c = sd * (hw * .5); RAMPS.push({ path: MAIN, s, len: 7, h: 1.15, l0: c - w, l1: c + w }); }
}
function boneSpots() { // strings of bones along the fast line, and arcs over every wedge
  const L = MAIN.len, o = [], put = (s, lat, up) => { const p = MAIN.at(Math.floor(mod(s, L) / MAIN.ds)); if (p.air || TRK.hole && p.noSafe && s > DRM.laneA && s < DRM.laneB) return; const q = trackPoint(s, clamp(lat, -q0(s), q0(s))); o.push({ s: mod(s, L), lat, x: q.x, y: q.y + 1.05 + up, z: q.z, off: 0 }); }, q0 = s => trackPoint(s).hw - 1.4;
  for (const r of RAMPS) if (r.path === MAIN) { const c = r.l0 === undefined ? 0 : (r.l0 + r.l1) / 2; for (let i = 0; i < 4; i++) { const u = (i + .6) / 4.4; put(r.s + r.len + 3 + i * 5, c, r.h + 3 * u * (1 - u) * r.h * 1.5); } }
  const n = Math.round(L / 135); for (let i = 0; i < n; i++) { const s = (i + .45) / n * L; if (!awayFrom(s, TREAT_ROWS, 24, 40) || !awayFrom(s, RAMPS, 40, 60) || s < 30) continue; const side = Math.sin(i * 2.4) * 3; for (let j = 0; j < 5; j++) { const t = s + j * 5; put(t, LINE[mod(Math.floor(t / MAIN.ds), MAIN.N)] * .8 + side * (1 - j / 5), 0); } } return o;
}
function collide(dt) {
  const K = G.karts; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = K[i], b = K[j]; if (a.rescue > 0 || b.rescue > 0 || a.dig > 0 || b.dig > 0 || a.fly || b.fly) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, R = 1.02 * (a.scale + b.scale); if (d2 > R * R || Math.abs(a.y - b.y) > 2 || d2 < 1e-5) continue; const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ma = a.mass * a.scale * (a.collar > 0 || a.mail > 0 ? 6 : 1), mb = b.mass * b.scale * (b.collar > 0 || b.mail > 0 ? 6 : 1), t = ma + mb, pen = R - d; a.x -= nx * pen * mb / t; a.z -= nz * pen * mb / t; b.x += nx * pen * ma / t; b.z += nz * pen * ma / t;
    const rv = (Math.sin(a.vdir) * a.speed - Math.sin(b.vdir) * b.speed) * nx + (Math.cos(a.vdir) * a.speed - Math.cos(b.vdir) * b.speed) * nz; if (rv > 0) { const p = Math.min(9, 2.5 + rv * .55); a.ix -= nx * p * mb / t; a.iz -= nz * p * mb / t; b.ix += nx * p * ma / t; b.iz += nz * p * ma / t; if ((a.isPlayer || b.isPlayer) && rv > 2) { sfx('bump', a.isPlayer ? a : b, .35); for (const o of [a, b]) if (o.isPlayer) G.onEvent('shake', .15, o); } }
    const A2 = a.collar > 0 || a.mail > 0, B2 = b.collar > 0 || b.mail > 0; if (A2 && !B2) hitKart(b, 'tumble', a); if (B2 && !A2) hitKart(a, 'tumble', b); if (a.scale < .7 && b.scale > .9) hitKart(a, 'spin', b); else if (b.scale < .7 && a.scale > .9) hitKart(b, 'spin', a); }
}

// ───────── rivals ─────────
const err0 = (k, x, z) => wrapPi(Math.atan2(x - k.x, z - k.z) - k.vdir);
const aiIn = { steer: 0, gas: true, brake: false, drift: false };
function driveAI(k, dt) {
  const A = k.ai, cls = G.cls, I = aiIn; I.gas = true; I.brake = false; I.drift = false; A.wob += dt;
  const look = 7 + k.speed * .36, L = MAIN.len; let tx, tz, kk = 0;
  // choose the Dock Dive when there is a boost to spend
  const dDive = DIVE ? mod(DIVE.from - k.s, L) : L / 2; if (!A.dive && k.path === MAIN && dDive < 60 && dDive > 28 && !A.asked) { A.asked = true; if (k.item && ITEMS[k.item].base === 'bacon' || k.item === 'bacon' || k.collar > 1.5) A.dive = Math.random() < .45 + .5 * cls.aggro; } if (dDive > 200) A.asked = false;
  if (k.path === DIVE || (A.dive && (dDive < 60 || dDive > L - 40))) { const sD = k.path === DIVE ? k.pr.s : dDive > L / 2 ? L - dDive : -dDive; const t = sD + look * (sD > 0 ? .72 : 1); if (t < 0) { const q = trackPoint(k.s + look, -3); tx = q.x; tz = q.z; } else { const q = trackPoint(t, 0, DIVE); tx = q.x; tz = q.z; if (t > DIVE.len - 1) { const m = trackPoint(DIVE.to + t - DIVE.len, -2); tx = m.x; tz = m.z; } } if (k.path === DIVE && k.pr.s > 16 && k.pr.s < 40 && Math.abs(err0(k, tx, tz)) < .25 && k.item && (ITEMS[k.item].base === 'bacon' || k.item === 'bacon') && k.boost < .3) fireItem(k); if (k.path === DIVE && k.pr.s > DIVE.gapB) A.dive = false; if (k.path === MAIN && dDive > L - 40 && dDive < L - 30) A.dive = false; }
  else {
    const i0 = k.idx, i = mod(i0 + Math.round(look / MAIN.ds), MAIN.N); let off = A.off + Math.sin(A.wob * .7) * .5 * (1.3 - A.skill); 
    // steer round trouble: puddles, vacuums, bouncing balls, slower dogs
    A.scan = (A.scan || 0) - dt; if (A.scan <= 0) { A.scan = .12; let want = 0; const base = LINE[i] + 0, chk = (s, lat, r, w, far = 34 + k.speed * .3) => { const d = mod(s - k.s, L); if (d < 2 || d > far) return; const q = LINE[mod(Math.floor(s / MAIN.ds), MAIN.N)], now = lat - q - A.off, dl = lat - q - A.home, sg = Math.sign(now || lat || 1), need = r - dl * sg; if (need > 0) want -= sg * need * w; };
      for (const p of G.drops) if (p.own !== k || p.age > 1) chk(p.s, p.lat, p.t ? 3.8 : 3, 1.1); if (TRK.avoid) TRK.avoid(k, chk, A); for (const m of MUDS) chk(m.s, m.lat, m.r + 1.2, 1); for (const o of G.karts) if (o !== k && o.speed < k.speed - 1.5) { const d = mod(o.s - k.s, L); if (d < 16) chk(o.s, o.lat, 2.5, 1); }
      if (!k.item && k.roll <= 0) { let bd = 1e9, bl = 0; for (const t of G.treats) if (t.off <= 0 && t.path === MAIN) { const d = mod(t.s - k.s, L); if (d > 5 && d < 62 && d + Math.abs(t.lat - k.lat) * 3 < bd) { bd = d + Math.abs(t.lat - k.lat) * 3; bl = t.lat; } } if (bd < 1e8) want += clamp((bl - base - A.home) * .9, -5, 5); }
      A.off = damp(A.off, clamp(A.home + want * (.8 + .25 * A.skill), -9, 9), 7, .12); }
    const p = MAIN.S[i], mg = TRK.edgy ? 2.6 : 1.9, pf = TRK.prefer ? TRK.prefer(k, mod(k.s + look, L)) : null, lat = clamp(pf ?? LINE[i] + off, -p.hw + mg, p.hw - mg), q = trackPoint(k.s + look, lat); tx = q.x; tz = q.z;
  }
  const want = Math.atan2(tx - k.x, tz - k.z), err = -wrapPi(want - k.vdir); // + = needs right
  let kA = 0, kB = 0; const j0 = k.idx; for (let j = 4; j < 22; j++) kA += LINEK[mod(j0 + j, MAIN.N)]; kA /= 18; for (let j = 2; j < 10; j++) kB += LINEK[mod(j0 + j, MAIN.N)]; kB /= 8;
  if (k.drift) { const need = k.speed * 2 * Math.sin(err) / look, r = need * k.drift, [d0, d1] = driftRate(k); I.steer = clamp((r / ((.8 + .2 * k.turn / 1.2) * clamp(k.speed / 34, .5, 1.12)) - d0) / d1, -1, 1) * k.drift; I.drift = !(kB * k.drift < .007 && k.charge > .72) && kB * k.drift > .0015 && err * k.drift > -.12; if (k.path !== MAIN) I.drift = false; }
  else { I.steer = clamp(err * 3.1, -1, 1); if (k.path === MAIN && Math.abs(kA) > .0125 && k.speed > 27 && k.ground && A.wants !== false && Math.sign(kA) === Math.sign(err)) { if (A.wants === undefined) A.wants = Math.random() < cls.drift * (.55 + .5 * A.skill); if (A.wants && !k.driftHeld) { I.drift = true; I.steer = Math.sign(kA) * Math.max(.5, Math.abs(I.steer)); } } if (!k.ground && k.hop) { I.drift = true; I.steer = Math.sign(kA) * Math.max(.6, Math.abs(I.steer)); } if (Math.abs(kA) < .006) A.wants = undefined; }
  if (TRK.corner) { const m = TRK.corner(k.s); if (m && k.speed > m && k.boost <= 0) I.gas = false; }
  if (k.rampT > 0 && !k.tricked && Math.random() < .3 * A.skill) I.drift = !k.driftHeld;
  // corner speed: brains rather than brakes
  const vmax = cls.corner * (.93 + .1 * A.skill) * (k.drift ? 1.5 : 1.13) / Math.max(.001, Math.abs(kB)); if (k.speed > vmax && k.boost <= 0) I.gas = false; if (Math.abs(err) > .7 && k.speed > 22) I.brake = true;
  // pace against the player
  let pn = 0, pt = 0; for (const p of G.players) if (!p.done) { pn++; pt += p.total; } let mul = cls.ai * (.968 + .034 * A.skill); if (pn) { const gap = k.total - pt / pn; mul += gap > 0 ? (cls.ahead - (TRK.edgy ? cls.ease : 0)) * sstep(12, 170, gap) : cls.behind * sstep(15, 160, -gap); } k.topMul = mul;
  // stuck
  if (k.speed < 4 && k.spin <= 0 && G.state === 'race') { A.stuck += dt; if (A.stuck > 1.6) { k.yaw = k.vdir = Math.atan2(k.pr.tx, k.pr.tz); k.x -= k.pr.rx * k.lat * .3; k.z -= k.pr.rz * k.lat * .3; k.speed = 9; A.stuck = 0; } } else A.stuck = 0;
  // items
  if (k.item && k.roll <= 0) { A.hold -= dt; if (A.hold <= 0) aiUse(k, A, cls, kA); }
  return I;
}
const sAtIdx = b => b.ns = (b.nt || 0) > 0 && b.ns ? (b.nt--, b.ns) : (b.nt = 3, sAt(b.x, b.z));
function aiUse(k, A, cls, kA) {
  const b = ITEMS[k.item].base || k.item, ah = k.rank > 0 ? G.order[k.rank - 1] : null, bh = G.order[k.rank + 1], gA = ah ? ah.total - k.total : 1e9, gB = bh ? k.total - bh.total : 1e9; let go = false, back = false;
  if (b === 'bacon') { go = (Math.abs(kA) < .006 && k.boost <= 0 && !k.drift) || k.off; if (DIVE) { const d = mod(DIVE.from - k.s, MAIN.len); if (d < 160 && Math.random() < .97) go = false; } }
  else if (b === 'ball') { if (ah && gA < 34 && !ah.done && !spared(ah)) { const e = wrapPi(Math.atan2(ah.x - k.x, ah.z - k.z) - k.yaw); go = Math.abs(e) < .1; } if (!go && bh && gB < 14 && !spared(bh)) { go = back = Math.random() < .3; } }
  else if (b === 'frisbee') go = ah && gA < 130 && !ah.done && ah.rescue <= 0 && !spared(ah); else if (b === 'leash') go = ah && gA < 60 && gA > 9 && !ah.done; else if (b === 'dig') go = G.shots.some(o => o.tgt === k) || Math.random() < .03; else if (b === 'hydrant' || b === 'stink') go = gB < 22 && !spared(bh) || Math.random() < .02; else if (b === 'mail') go = k.ground; else if (b === 'puddle') go = gB < 26 && !spared(bh) || Math.random() < .02; else if (b === 'bark') go = G.karts.some(o => o !== k && !spared(o) && Math.hypot(o.x - k.x, o.z - k.z) < 15); else if (b === 'squirrel') go = k.rank > 1 && !spared(G.order[0]); else if (b === 'mud') go = k.rank > 0; else go = true;
  if (go && Math.random() < cls.aggro) { fireItem(k, back); A.hold = 1 + Math.random() * 2; } else if (!go) A.hold = .12; else A.hold = .5;
}
function stepRace(dt) {
  G.clock += dt; const K = G.karts, racing = G.state === 'race' || G.state === 'done';
  for (const k of K) { if (racing && !k.done) k.time += dt; if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) { k.item = rollItem(k.rank, k.rollGold); k.ammo = ITEMS[k.item].n; k.ai.hold = .6 + Math.random() * 2.6 / G.cls.aggro; if (k.isPlayer) { sfx('got'); G.onEvent('got', k.item, k); } } } }
  const h = dt; for (const k of K) stepKart(k, h, k.isPlayer && !k.done && !G.bot && !G.auto ? k.in : G.state === 'race' || G.state === 'done' ? driveAI(k, h) : NOINPUT);
  for (const k of K) if (!Number.isFinite(k.x + k.y + k.z + k.yaw + k.speed + k.vdir + k.ix + k.iz)) { const q = trackPoint(k.safe || 0); Object.assign(k, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, vdir: q.yaw, idx: q.i, path: MAIN, speed: 20, vy: 0, ix: 0, iz: 0, drift: 0, ground: true, fly: null, pitch: 0, rollG: 0, lift: 0, steer: 0 }); project(MAIN, k.x, k.z, k.idx, k.pr); }
  for (const k of K) if (k.stink > 0 && k.rescue <= 0 && !k.fly) { k.stT = (k.stT || 0) - dt; if (k.stT <= 0) { k.stT = .16; const q = fwd(k, -2.8); G.drops.push({ t: 'stink', x: q[0], y: k.y, z: q[1], s: k.s, lat: k.lat, own: k, age: 0, r: 2.3, yaw: Math.random() * 6 }); } }
  collide(dt); stepShots(dt); stepTreats(dt); stepBones(dt); if (TRK.step) TRK.step(dt);
  G.order = K.slice().sort((a, b) => a.done && b.done ? a.place - b.place : a.done ? -1 : b.done ? 1 : b.total - a.total); G.order.forEach((k, i) => k.rank = i); if (G.players.length > 1) G.player = G.order.find(k => k.isPlayer); // with two humans, the map follows the leader
}
const NOINPUT = { steer: 0, gas: false, brake: false, drift: false };
function setupRace(ids, cls) { // ids: one dog per human, player 1 first
  G.cls = CLASSES[cls]; G.shots = []; G.drops = []; G.waves = []; G.clock = 0; const R = Math.random, rest = RACERS.filter(r => !ids.includes(r.id)).sort(() => R() - .5), grid = [...rest, ...ids.map(id => RACERS.find(r => r.id === id))];
  G.karts = grid.map((d, i) => { const k = G.pool[d.id]; k.isPlayer = ids.includes(d.id); k.in = { steer: 0, gas: true, brake: false, drift: false }; k.judge = null; k.driftWas = false; k.dkey = -1; k.topMul = 1; resetKart(k, i); k.rank = i; k.ai.skill = clamp(1 - i * .13 + (R() - .5) * .15); k.ai.home = (R() - .5) * 2.4; k.ai.wants = undefined; k.ai.asked = false; return k; });
  G.players = G.karts.slice(8 - ids.length); G.player = G.players[0]; G.order = G.karts.slice(); G.treats = treatSpots().map((t, i) => { const q = trackPoint(t.s, t.lat, t.path); return { ...t, x: q.x, z: q.z, y: q.y + 1.5, ty: q.y, off: 0, pop: 1, k: i % 3, ph: i }; }); G.bones = boneSpots(); G.balls = []; G.vacs = []; if (TRK.setup) TRK.setup();
}

// ───────── Biscuit Bay's own rules ─────────
function stepBay(dt) {
  const A = sAt(212, -98), B = sAt(222, 62), span = mod(A - B, MAIN.len) + 0; // tennis balls bounce down the cliff road
  // a new ball drops in at the top of the hill, but never while a human is close enough to be surprised by it
  const L = MAIN.len, busy = b => G.players.some(k => { const d = mod(A - k.s, L); return d < 190 || d > L - 14; }) || G.balls.some(o => o !== b && o.u < 46);
  for (const b of G.balls) { const u0 = b.u; b.t += dt * 17; if (!G.bot && u0 >= span && mod(b.t, span + 60) < span && busy(b)) b.t -= dt * 17; const u = mod(b.t, span + 60); b.live = u < span; b.u = u; const s = A - Math.min(u, span); if (b.live) { b.lat = 5.6 * Math.sin(u * .045 + b.ph); const q = trackPoint(s, b.lat); b.x = q.x; b.z = q.z; b.y = q.y + 2.2 + Math.abs(Math.sin(u * .13 + b.ph)) * 1.6 + 40 * Math.max(0, 1 - u / 20) ** 2; b.rot += dt * 7.5; b.yaw = q.yaw; } else { b.y -= 26 * dt; const q = trackPoint(B, b.lat); b.x += q.rx * 22 * dt; b.z += q.rz * 22 * dt; }
    if (b.live) for (const k of G.karts) if (k.rescue <= 0 && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < 7.4 && Math.abs(k.y + 1 - b.y) < 3.4) { if (k.collar > 0) { b.t += 400; if (near(b.x, b.z)) burst(b.x, b.y, b.z, 16, 10, srgb('#d8f03c'), { type: 1 }); } else if (hitKart(k, 'tumble')) { k.ix += Math.sin(b.yaw + Math.PI) * 9; k.iz += Math.cos(b.yaw + Math.PI) * 9; } } }
  for (const k of G.players) { k.ballT -= dt; if (k.ballT > 0 || k.done || k.rescue > 0 || k.s < B - 90 || k.s > A) continue; // call out a ball before it comes round the bend
    for (const b of G.balls) if (b.live) { const d = A - b.u - k.s; if (d > 12 && d / (Math.max(k.speed, 20) + 17) < 1.9) { k.ballT = 3; G.onEvent('warn', 'ball', k); break; } } }
  for (const v of G.vacs) { v.t += dt; v.stun = Math.max(0, (v.stun || 0) - dt); v.lat = 6 * Math.sin(v.t * v.sp + v.ph); const s = v.s0 + 9 * Math.sin(v.t * .31 + v.ph), q = trackPoint(s, v.lat); v.yaw = q.yaw + Math.PI + (Math.cos(v.t * v.sp + v.ph) > 0 ? -1 : 1) * .7; v.s = s; v.x = q.x; v.z = q.z; v.y = q.y; for (const k of G.karts) if (k.rescue <= 0 && v.stun <= 0 && (k.x - v.x) ** 2 + (k.z - v.z) ** 2 < 6 && Math.abs(k.y - v.y) < 1.7) { if (k.collar > 0) v.stun = 4; else if (hitKart(k, 'spin') && k.isPlayer) G.onEvent('msg', 'The vacuum!', k); } }
}
TRACKS.bay = { id: 'bay', env: { sun: [.48, .74, .47], sunC: '#ffe9c8', sunI: 5.2, hemi: ['#cfe2f5', '#8f8258', .35], fog: ['#b9cfdc', 170, 1050], envTop: '#3f9ae8', envBot: '#7c9a5c', bg: '#8fd6f2' }, name: 'Biscuit Bay', tag: 'Seaside sprint with a shortcut over the water', pips: 1, define() { defineBay(); dressBay(); }, build: () => buildBay(), step: stepBay, setup() { G.balls = [0, 1, 2].map(i => ({ t: i * 78, ph: i * 2.1, rot: 0, lat: 0, x: 0, y: -50, z: 0 })); G.vacs = [{ s0: sAt(8, 64), sp: .62, ph: 0, t: 0 }, { s0: sAt(-92, 50), sp: .74, ph: 2, t: 0 }]; }, avoid(k, chk, A) { for (const v of G.vacs) chk(v.s, v.lat, 4.2, 1, 40 + 30 * A.skill); for (const b of G.balls) if (b.live) { const s = sAtIdx(b); chk(s, 5.6 * Math.sin((b.u + mod(s - k.s, MAIN.len) * .28) * .045 + b.ph), 4.6, 1, 60 + 40 * A.skill); } },
  shots: [[[70, 30, 210], [-40, 8, 120], [20, 22, 190], [-20, 6, 115]], [[205, 26, 205], [250, 14, 165], [170, 16, 178], [255, 16, 150]], [[-20, 40, -20], [40, 26, -110], [-70, 34, -10], [-40, 24, -60]]] };
