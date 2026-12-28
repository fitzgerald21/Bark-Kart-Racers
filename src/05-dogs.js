// ───────────────────────── the pack ─────────────────────────
// speed / accel / handling / weight are 0..1 around .5
const RACERS = [
  { id: 'biscuit', name: 'Biscuit', breed: 'Corgi', ui: '#e8352c', stats: [.55, .6, .6, .4], pitch: 1.25, line: 'Short legs. Shorter braking zones.' },
  { id: 'gus', name: 'Gus', breed: 'French bulldog', ui: '#2a86e8', stats: [.45, .8, .6, .4], pitch: 1.1, line: 'Snorts at the lights, gone by the first bend.' },
  { id: 'dumpling', name: 'Dumpling', breed: 'Pug', ui: '#3fa648', stats: [.4, .9, .7, .25], pitch: 1.4, line: 'Tiny lungs, monster tires.' },
  { id: 'sunny', name: 'Sunny', breed: 'Golden retriever', ui: '#f0b51e', stats: [.6, .45, .55, .65], pitch: .85, line: 'Would trade the trophy for a tennis ball.' },
  { id: 'kaiser', name: 'Kaiser', breed: 'German shepherd', ui: '#34406b', stats: [.8, .3, .45, .75], pitch: .7, line: 'Has your license plate memorized.' },
  { id: 'domino', name: 'Domino', breed: 'Dalmatian', ui: '#d6dbe6', stats: [.7, .5, .45, .5], pitch: .9, line: 'Raised in a firehouse. Never lifts.' },
  { id: 'mochi', name: 'Mochi', breed: 'Shiba inu', ui: '#ef7d22', stats: [.5, .55, .85, .35], pitch: 1.2, line: 'Drifts out of pure spite.' },
  { id: 'frank', name: 'Frank', breed: 'Dachshund', ui: '#b0532c', stats: [.9, .2, .35, .55], pitch: 1.0, line: 'It takes him a while to finish a corner.' }];
const C = {}; for (const [k, v] of Object.entries({ white: '#efe8dc', cream: '#f3dcb4', corgi: '#c97a35', gold: '#cf9a50', goldL: '#ecc98d', shiba: '#cd7a38', black: '#27232a', tan: '#b57c44', pug: '#cfae80', brown: '#7a3f22', brownL: '#a85f33', pink: '#c98480', tongue: '#d8596a', nose: '#1d181c', mouth: '#5e1a24', red: '#e8352c', grey: '#5b5560', helmet: '#fdf6ec', leather: '#7a4a2a', chrome: '#dfe6ee', glass: '#8fd0f2', dark: '#22242c', gold2: '#f2b632' })) C[k] = srgb(v);

// Markings are soft masks, so colours feather into each other like real coat edges.
const M = (a, b, t) => mixC(a, b, t), ed = (v, w = .035) => sstep(-w, w, v), spot = (x, y, z, a, b, c, r) => 1 - sstep(r * .8, r * 1.15, Math.hypot(x - a, y - b, z - c));
for (const [k, v] of Object.entries({ corgiD: '#94531f', goldD: '#a26f30', shibaD: '#9c531f', shepD: '#8a5526', pugD: '#b98f5c', chocD: '#5d2f1a', choc: '#8f4a28', slate: '#38333d', mask: '#2c2526', irisB: '#6d3613', irisA: '#a8651f', irisC: '#4d9fd8', liner: '#1b1215', gum: '#8e2f3e', gumD: '#4a1420' })) C[k] = srgb(v);
const HEADS = {
  biscuit: { skull: [.5, .46, .46], muz: [.205, .15, .27, -.12, .43], cheek: .25, ear: 'point', earS: 1.12, earX: .32, tuft: .2, eye: .138, gape: 1, iris: 'irisB', back: 'corgiD',
    fur(x, y, z) { const ax = Math.abs(x), blaze = ed(.085 + Math.max(0, .1 - y) * .7 + sstep(.3, .6, z) * .16 - ax) * sstep(-.02, .16, z), low = ed(-.13 + .06 * sstep(.4, 0, z) - y + ax * .12); return M(M(C.corgi, C.corgiD, sstep(.1, .5, y) * .45 + sstep(.1, -.4, z) * .3), C.white, Math.max(blaze, low)); } },
  gus: { skull: [.53, .46, .44], muz: [.25, .15, .17, -.13, .38], cheek: .27, ear: 'bat', earS: 1.02, earX: .3, jowl: .15, eye: .148, gape: .8, iris: 'irisB', back: 'black',
    fur(x, y, z) { const ax = Math.abs(x), blaze = ed(.1 + Math.max(0, -y) * .9 - ax) * sstep(.05, .2, z), muz = ed(.31 - Math.hypot(x * .95, (y + .16) * 1.15, (z - .47) * .8), .05); return M(M(C.slate, C.black, sstep(-.2, .3, y)), C.white, Math.max(blaze, muz)); } },
  dumpling: { skull: [.53, .46, .44], muz: [.23, .15, .14, -.12, .38], cheek: .3, ear: 'fold', earS: .84, earX: .36, jowl: .145, wrinkle: 1, eye: .152, gape: .55, iris: 'irisB', back: 'pug',
    fur(x, y, z) { const ax = Math.abs(x), mask = ed(.33 - Math.hypot(x * .92, (y + .13) * 1.12, (z - .44) * .9), .07), eyeP = spot(ax, y, z, .23, .07, .36, .16) * .8; return M(M(C.pug, C.cream, sstep(.1, -.4, y) * .5), C.mask, Math.max(mask, eyeP * .75)); } },
  sunny: { skull: [.48, .47, .47], muz: [.215, .16, .3, -.11, .43], cheek: .23, ear: 'flop', earS: 1.03, earX: .42, tuft: .17, eye: .128, gape: 1.1, iris: 'irisB', back: 'goldD',
    fur(x, y, z) { return M(M(C.gold, C.goldD, sstep(.05, .5, y) * .35 + sstep(0, -.4, z) * .3), C.goldL, clamp(sstep(.02, -.25, y) * .75 + sstep(.42, .66, z) * .65 + spot(Math.abs(x), y, z, .17, .27, .38, .09) * .6)); } },
  kaiser: { skull: [.45, .44, .46], muz: [.18, .145, .36, -.1, .44], cheek: .21, ear: 'point', earS: 1.2, earX: .27, tuft: .19, eye: .122, gape: .9, iris: 'irisA', back: 'black', stern: 1,
    fur(x, y, z) { const ax = Math.abs(x), saddle = ed(y - .2 - ax * .25, .08), muz = ed(z - .46 + Math.max(0, -y - .16) * 1.6, .07), stop = ed(.1 - ax, .06) * sstep(-.05, .1, y); return M(M(M(C.tan, C.cream, sstep(-.02, -.3, y) * .55), C.shepD, sstep(-.05, .15, y) * .4), C.black, clamp(Math.max(saddle * .92, muz, stop * .7)) * (1 - spot(ax, y, z, .16, .25, .36, .075) * .9)); } },
  domino: { skull: [.45, .45, .46], muz: [.195, .15, .32, -.11, .43], cheek: .21, ear: 'flop', earS: .9, earX: .41, earC: 'slate', eye: .13, gape: 1, iris: 'irisC', back: 'white',
    fur(x, y, z) { let t = 0; for (const q of [[.3, .32, .25, .1], [-.25, .4, .1, .11], [.38, .0, .27, .065], [-.4, .08, .2, .085], [-.09, .32, .4, .05], [.1, .47, .05, .09], [-.34, -.22, .22, .06], [.3, -.26, .18, .065], [.12, -.04, .67, .03], [-.13, -.1, .66, .032], [.05, .3, -.4, .13], [-.3, .1, -.3, .12], [.32, .1, -.28, .12], [-.05, .5, -.2, .1], [.1, -.1, -.45, .1], [-.2, -.2, -.35, .09]]) t = Math.max(t, spot(x, y, z, ...q)); return M(C.white, C.slate, t); } },
  mochi: { skull: [.54, .45, .45], muz: [.19, .14, .24, -.12, .43], cheek: .3, ear: 'point', earS: .78, earX: .34, tuft: .2, eye: .118, gape: .8, iris: 'irisB', back: 'shibaD', stern: .6,
    fur(x, y, z) { const ax = Math.abs(x), low = ed(-.03 + ax * .05 - y, .045) * sstep(-.35, -.1, z - Math.max(0, -y - .1)), muz = ed(.2 - Math.hypot(x, (y + .1) * 1.1) + (z - .4) * .25, .05) * sstep(.25, .4, z), brow = spot(ax, y, z, .19, .27, .35, .068); return M(M(C.shiba, C.shibaD, sstep(.05, .5, y) * .45 + sstep(.05, -.4, z) * .3), C.white, Math.max(low, muz, brow)); } },
  frank: { skull: [.42, .42, .46], muz: [.16, .13, .42, -.1, .46], cheek: .18, ear: 'flop', earS: 1.16, earX: .37, earC: 'chocD', eye: .125, gape: .9, iris: 'irisB', back: 'chocD',
    fur(x, y, z) { const ax = Math.abs(x); return M(M(C.choc, C.chocD, sstep(0, .45, y) * .5), C.tan, clamp(Math.max(ed(z - .5 - (y + .13) * 1.6, .07) * ed(-.05 - y, .05), ed(-.25 - y, .05), spot(ax, y, z, .16, .26, .36, .065)))); } }
};
// one shared point-in-ear test: returns distance; h = 0 at base .. 1 at tip
const EARP = { a: 0, h: 0 };
function earSDF(E, x, y, z) {
  const ax = Math.abs(x), s = E.earS;
  if (E.ear === 'point' || E.ear === 'bat') {
    const bat = E.ear === 'bat', wide = (bat ? .185 : .245) * (.55 + .45 * s), tilt = bat ? .16 : .2, bx = E.earX, by = .24, tx = bx + tilt * s, ty = by + (bat ? .62 : .58) * s, l = Math.hypot(tx - bx, ty - by), ux = (tx - bx) / l, uy = (ty - by) / l;
    const h = clamp(((ax - bx) * ux + (y - by) * uy) / l), px = bx + ux * l * h, py = by + uy * l * h, prof = bat ? wide * Math.sqrt(1.02 - h * h * .78) : Math.max(.022, wide * Math.pow(1.02 - h, .66));
    const across = (ax - px) * uy - (y - py) * ux, along = (ax - px) * ux + (y - py) * uy, zc = z + .06 + .04 * h + 1.1 * across * across; EARP.a = Math.abs(across) / prof; EARP.h = h;
    return (Math.hypot(across / prof, along / (.09 - .06 * h * h * h * h), zc / (.105 - .055 * h)) - 1) * (.085 - .045 * h * h);
  }
  const fold = E.ear === 'fold', bx = E.earX, by = .29, x2 = bx + (fold ? .15 : .13), y2 = by - (fold ? .32 : .6) * s;
  const h = clamp(((ax - bx) * (x2 - bx) + (y - by) * (y2 - by)) / ((x2 - bx) ** 2 + (y2 - by) ** 2)), px = lerp(bx, x2, Math.pow(h, .5)), py = lerp(by, y2, h), wz = (fold ? .17 : .13 + .1 * Math.sin(h * 2.6)) * s;
  EARP.a = 1; EARP.h = h;
  return (Math.hypot((ax - px) / .085, Math.max(0, Math.abs(y - py)) / .1, (z + .02 - h * .06) / wz) - 1) * .078;
}
function dogHead(id, cell = .044, gear = true, asleep = false) { // returns { fur, face }: soft coat, and everything wet or shiny
  const E = HEADS[id], S = E.skull, [mw, mh, ml, my, mz] = E.muz, up = E.ear === 'point' || E.ear === 'bat', G = E.gape;
  const ex = .19 + (E.eye - .125) * .5, ey = .085, ez = S[2] * .775, tip = mz + ml, lipY = my - mh * .62, noseZ = tip * (E.jowl ? .93 : .965), noseY = my + mh * .5;
  const mouth = (x, y, z) => ell(x, y - 1.5 * x * x, z, 0, lipY - .055 * G - .012, mz + ml * .2, mw * .86, .062 * G + .012, ml * .74);
  const f = (x, y, z) => {
    const ax = Math.abs(x); let d = ell(x, y, z, 0, .02, 0, ...S);
    d = smin(d, ell(ax, y, z, .24, -.17, .1, E.cheek * 1.08, E.cheek * .82, E.cheek), .13);
    if (E.tuft) for (const [ty, l, r] of [[-.06, .9, .085], [-.18, 1.1, .1], [-.3, .85, .08]]) d = smin(d, cap(ax, y, z, .34, ty, .02, .34 + E.tuft * l, ty - .1 * l, -.06, r, .012), .07); // cheek ruff
    d = smin(d, ell(x, y, z, 0, my + .02, mz * .93, mw * .82, mh * .92, ml), .1);                                    // bridge
    d = smin(d, ell(ax, y, z, mw * .46, my - .035, mz + ml * .42, mw * .62, mh * .82, ml * .52), .035);              // whisker pads
    if (E.jowl) d = smin(d, ell(ax, y, z, .135, my - .075, mz + .02, E.jowl, E.jowl * .85, E.jowl * .95), .045);
    d = smax(d, -cap(x, y, z, 0, noseY - .08, tip + .02, 0, lipY - .01, tip - .015, .014, .018), .03);              // philtrum
    d = smin(d, ell(ax, y, z, .17, .235, S[2] * .72, .13, .05, .1), .07);                                           // brow
    d = smax(d, -Math.max(ell(ax, y, z, ex, ey, ez + .05, E.eye * 1.02, E.eye * 1.02, E.eye * 1.05), .0 - z), .03); // socket
    d = smin(d, ell(ax, y, z, .27, -.06, S[2] * .74, .12, .07, .1), .06);                                           // cheekbone under the eye
    d = smax(d, -mouth(x, y, z), .018);
    d = smin(d, ell(x, y - 1.3 * x * x, z, 0, lipY - .118 * G - .05, mz * .86, mw * .74, .052, ml * .8), .035);       // chin
    if (E.wrinkle) d += .012 * Math.sin(y * 46 + ax * 9) * sstep(.17, .25, y) * sstep(.45, .36, y) * sstep(.3, .18, ax) * sstep(.1, .25, z);
    d = smin(d, ell(x, y, z, 0, -.42, -.1, .21, .2, .21), .1);
    return smin(d, earSDF(E, x, y, z), up ? .07 : .03);
  };
  const col = (x, y, z, nx, ny, nz) => {
    let c = E.fur(x, y, z); const ax = Math.abs(x), e = earSDF(E, x, y, z), a = EARP.a, h = EARP.h;
    if (up) { if (y > .3) { const t = sstep(.05, -.005, e) * sstep(.32, .46, y); c = M(c, C[E.back], t * (nz < 0 ? .8 : .35)); c = M(c, C.pink, t * sstep(.12, .4, nz) * sstep(.78, .5, a) * sstep(.95, .78, h)); } }
    else if (ax > S[0] * .8) c = M(c, E.earC ? C[E.earC] : id === 'dumpling' ? C.mask : C[E.back], sstep(.03, -.004, e) * sstep(S[0] * .84, S[0] * .96, ax));
    const rim = Math.hypot(ax - ex, (y - ey) * 1.05, (z - ez) * .8); if (z > .1) c = M(c, C.liner, sstep(E.eye * 1.16, E.eye * 1.0, rim) * .92);   // natural eyeliner
    if (z > mz * .5) c = M(c, C.gumD, sstep(.016, .002, mouth(x, y, z)));
    const n = noise2(x * 21 + z * 9, y * 15 - z * 7) - .5; return c.multiplyScalar(1 + n * .13);
  };
  const fur = sculpt(f, [-.9, -.66, -.62], [.9, up ? .42 + .7 * E.earS : .66, tip + .1], cell, col), P = [];
  // eyes: mostly iris, a sliver of white, a lid resting on top
  for (const sx of [-1, 1]) {
    if (asleep) { const r = E.eye, fc = E.fur(sx * ex, ey + .06, ez + .1), pts = []; P.push(place(paint(new THREE.SphereGeometry(r * 1.06, 24, 16), fc), sx * ex, ey, ez)); for (let i = 0; i <= 8; i++) { const a = lerp(-1.05, 1.05, i / 8), b = -.12 - .32 * Math.cos(a * 1.4); pts.push(new V3(sx * ex + Math.sin(a) * Math.cos(b) * r * 1.09, ey + Math.sin(b) * r * 1.09, ez + Math.cos(a) * Math.cos(b) * r * 1.09)); } P.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .014, 6), C.liner)); continue; }
    const r = E.eye, look = sx * .13, orb = (c, rr, th, tx, ty, n = 22) => place(paint(new THREE.SphereGeometry(rr, n, 5, 0, TAU, 0, th), c), sx * ex, ey, ez, Math.PI / 2 - ty, tx, 0), I = C[E.iris];
    P.push(place(paint(new THREE.SphereGeometry(r, 24, 16), '#d9cdc2'), sx * ex, ey, ez), orb(C.liner, r * 1.008, 1.3, look, -.02), place(paintFn(new THREE.SphereGeometry(r * 1.014, 72, 14, 0, TAU, 0, 1.2), (x, y, z) => { const q = Math.acos(clamp(y / (r * 1.014), -1, 1)) / 1.2, a = Math.atan2(z, x), fi = noise2(a * 14 + 50, q * 3) * .6 + noise2(a * 37 + 90, q * 6) * .4; return M(M(M(C.liner, M(I, C.gold2, .34 * fi + .12), sstep(.38, .5, q)), I, sstep(.5, .85, q) * .7).multiplyScalar(.62 + .8 * fi), C.liner, sstep(.86, 1, q)); }), sx * ex, ey, ez, Math.PI / 2 + .02, look, 0), orb(C.liner, r * 1.02, .52, look, -.02), orb(srgb('#ffffff'), r * 1.03, .1, look + .3, .42, 14));
    const st = E.stern || 0, lid = new THREE.SphereGeometry(r * 1.09, 24, 7, 0, TAU, 0, .84), fc = E.fur(sx * (ex + .03), ey + .06, ez + .1), g = paintFn(lid, (x, y) => M(C.liner, fc, sstep(.64, .76, y / (r * 1.09)))); P.push(place(g, sx * ex, ey, ez, .16 + st * .2, 0, sx * (st * .28 - .06)));
  }
  // nose with nostrils
  const nw = E.jowl ? .105 : .1; P.push(place(sculpt((x, y, z) => { const ax = Math.abs(x); let d = ell(x, y, z, 0, .012, 0, nw, .062, .07); d = smin(d, ell(x, y, z, 0, -.03, .012, nw * .5, .05, .05), .04); return smax(d, -ell(ax, y, z, nw * .5, -.012, .068, .02, .016, .03), .012); }, [-.16, -.13, -.12], [.16, .12, .13], .022, () => C.nose), 0, noseY, noseZ, -.12));
  // mouth lining, tongue, smile line
  const mc = [0, lipY - .055 * G - .012, mz + ml * .15]; P.push(place(paintFn(new THREE.SphereGeometry(1, 20, 14), (x, y, z) => M(C.gumD, C.gum, sstep(.1, -.8, y))), ...mc, 0, 0, 0, mw * .78, .056 * G + .006, ml * .55));
  if (gear && G > .5) { const t = new THREE.SphereGeometry(1, 18, 14), q = t.attributes.position; for (let i = 0; i < q.count; i++) { const h = q.getZ(i) * .5 + .5, x = q.getX(i), y = q.getY(i); q.setXYZ(i, x * (.075 + .03 * h), y * .02 - .15 * h * h * h - (y > 0 ? .012 * Math.exp(-x * x * 40) : 0) + x * x * .014, h * .31); } t.computeVertexNormals(); P.push(place(paintFn(t, (x, y, z) => M(C.gum, C.tongue, .35 + .65 * sstep(.02, .16, z) - .3 * Math.exp(-x * x * 2600))), id === 'mochi' ? .045 : 0, mc[1] - .03 * G, mz + ml * .4, .06, id === 'mochi' ? .25 : 0, 0, 1, 1, .95 * G)); }
  for (const sx of [-1, 1]) { const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9, x = sx * lerp(mw * .84, mw * 1.3 + .015, t), y = lipY + 1.5 * mw * mw * .7 + .004 + t * t * .075; let z = tip + .1; for (let k = 0; k < 60; k++) { const d = f(x, y, z); if (d < .003) break; z -= Math.max(d * .7, .004); } pts.push(new V3(x, y, z)); } P.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, .0095, 5), C.liner), SpL(C.liner, .0125, pts[9].x, pts[9].y, pts[9].z)); }
  return { fur, face: merge(P), gear: gear && HEADS[id] && headgear(id, S).length ? merge(headgear(id, S)) : null };
}
function headgear(id, S) {
  const P = [], goggles = (y, z, tilt, lens = C.glass, sc = 1) => { for (const s of [-1, 1]) P.push(place(paint(new THREE.TorusGeometry(.145 * sc, .038, 8, 22), C.grey), s * .175 * sc, y, z, tilt, s * .22, 0), place(paint(new THREE.SphereGeometry(.14 * sc, 16, 6, 0, TAU, 0, 1.1), lens), s * .175 * sc, y - .06 * Math.sin(-tilt) - .0, z - .075, Math.PI / 2 + tilt, s * .22, 0)); P.push(Bx(C.grey, .08, .05, .05, 0, y, z + .02, tilt)); };
  const shell = (c, r, th, y, sx, sy, sz, rx = 0) => place(paint(new THREE.SphereGeometry(r, 26, 14, 0, TAU, 0, th), c), 0, y, 0, rx, 0, 0, sx, sy, sz);
  if (id === 'biscuit') { // helmet: white with red checks, goggles up top
    const h = new THREE.SphereGeometry(.56, 36, 16, 0, TAU, 0, 1.42); paintFn(h, (x, y, z) => { const a = Math.atan2(x, z), ch = (Math.floor(a * 5.1 + 50) + Math.floor(y * 9 + 20)) % 2 === 0; return Math.abs(x) < .17 && y > .1 ? C.red : y > .1 && y < .24 && ch ? C.red : C.helmet; });
    P.push(place(h, 0, .1, -.05, -.22, 0, 0, 1, .92, .98), place(paint(new THREE.TorusGeometry(.548, .035, 8, 44), C.dark), 0, .17, -.05, Math.PI / 2 - .22, 0, 0, 1, .98, 1)); goggles(.5, .42, -.62); P.push(place(paint(new THREE.TorusGeometry(.545, .035, 6, 40), C.leather), 0, .39, -.06, Math.PI / 2 - .22, 0, 0, .93, .93, .8));
  } else if (id === 'gus') { goggles(.42, .3, -.7, srgb('#7fc6ff')); P.push(place(paint(new THREE.TorusGeometry(.47, .03, 6, 36), C.leather), 0, .3, -.06, Math.PI / 2 - .3, 0, 0, 1, .9, .9)); }
  else if (id === 'domino') { // fire helmet
    const h = shell(srgb('#d8281f'), .47, 1.5, .24, 1, .92, 1.02, -.14); P.push(h, place(paint(new THREE.CylinderGeometry(.5, .66, .05, 32), srgb('#d8281f')), 0, .27, -.07, -.14, 0, 0, .92, 1, 1.12), Bx('#b81f18', .05, .1, .7, 0, .66, -.03, -.1), place(paint(new THREE.CircleGeometry(.14, 20), C.gold2), 0, .5, .47, -.42)); P.push(place(pawGeo(.17, .01, .005).clone(), 0, .5, .48, -.42)); paint(P[P.length - 1], '#d8281f'); }
  else if (id === 'kaiser') { const n = srgb('#1f2c57'); P.push(place(paint(new THREE.CylinderGeometry(.43, .36, .2, 28), n), 0, .46, -.05, -.12), place(paint(new THREE.SphereGeometry(.43, 26, 8, 0, TAU, 0, 1.5), n), 0, .55, -.06, -.12, 0, 0, 1, .32, 1), place(paint(new THREE.CylinderGeometry(.375, .375, .075, 28), C.gold2), 0, .385, -.04, -.12), place(sculpt((x, y, z) => Math.max(ell(x, y + .22 * z * z, z, 0, 0, .02, .37, .035, .33), .02 - z), [-.42, -.16, -.05], [.42, .08, .4], .035, () => C.dark), 0, .372, .2, .1), place(paint(new THREE.CylinderGeometry(.08, .08, .04, 6), C.gold2), 0, .5, .35, Math.PI / 2 - .3)); }
  else if (id === 'mochi') { P.push(place(paint(new THREE.TorusGeometry(.475, .05, 8, 40), C.white), 0, .33, -.03, Math.PI / 2 - .2, 0, 0, 1.0, .93, 1.1), place(paint(new THREE.CircleGeometry(.075, 20), C.red), 0, .4, .455, -.3)); for (const s of [-1, 1]) P.push(place(paint(new THREE.ConeGeometry(.075, .26, 10), C.white), s * .1, .22, -.52, 2.3, 0, s * .5)); }
  else if (id === 'sunny') { P.push(place(paint(new THREE.CylinderGeometry(.4, .47, .16, 28, 1, true), srgb('#3fae6a')), 0, .4, -.05, -.1), shell(srgb('#3fae6a'), .4, 1.4, .46, 1, .55, 1, -.1), place(paint(new THREE.SphereGeometry(.36, 20, 6, 0, Math.PI, 0, 1.2), srgb('#2e8c53')), 0, .33, .15, .1, 0, 0, 1, .2, 1.3)); }
  else if (id === 'frank') { P.push(place(paint(new THREE.CylinderGeometry(.3, .33, .24, 28), srgb('#fdf6ec')), 0, .47, -.06, -.12), place(paint(new THREE.CylinderGeometry(.5, .5, .035, 30), srgb('#fdf6ec')), 0, .37, -.04, -.12), place(paint(new THREE.CylinderGeometry(.335, .335, .08, 28), C.red), 0, .41, -.05, -.12)); }
  return P;
}
const BODYFUR = { biscuit: (x, y, z) => z > .1 && Math.abs(x) < .24 ? C.white : C.corgi, gus: (x, y, z) => z > .16 && Math.abs(x) < .2 ? C.white : C.black, dumpling: () => C.pug, sunny: (x, y, z) => z > .16 ? C.goldL : C.gold, kaiser: (x, y, z) => z < .02 ? mixC(C.black, C.brown, .2) : C.tan, domino: (x, y, z) => noise2(x * 7.5 + 31, y * 7.5 + z * 6) > .68 ? C.black : C.white, mochi: (x, y, z) => z > .12 && Math.abs(x) < .24 ? C.white : C.shiba, frank: (x, y, z) => z > .2 ? C.tan : C.brownL };
function dogBody(id) { // seated torso with both paws on the wheel. origin = seat
  const paw = id === 'kaiser' || id === 'sunny' || id === 'dumpling' || id === 'frank' ? BODYFUR[id](.3, .3, .3) : C.white, fat = id === 'dumpling' || id === 'gus' ? 1.12 : 1;
  const f = (x, y, z) => { const ax = Math.abs(x); let d = ell(x, y, z, 0, .22, 0, .36 * fat, .38, .32 * fat); d = smin(d, ell(x, y, z, 0, .52, .02, .29 * fat, .3, .26), .16); d = smin(d, cap(ax, y, z, .27, .55, .06, .34, .38, .34, .12, .1), .06); d = smin(d, cap(ax, y, z, .34, .38, .34, .2, .47, .66, .1, .085), .04); return smin(d, ell(ax, y, z, .2, .49, .7, .11, .095, .115), .03); };
  const parts = [sculpt(f, [-.62, -.22, -.46], [.62, .92, .92], .055, (x, y, z) => z > .55 ? paw : BODYFUR[id](x, y, z))];
  const scarf = { biscuit: '#e8352c', gus: '#e8352c', dumpling: '#d92e2e', sunny: '#e0402f', kaiser: '#2f7fe0', domino: '#d92e2e', mochi: '#3b6fd6', frank: '#f2c22b' }[id];
  if (id === 'biscuit') { const t = new THREE.TorusGeometry(.27, .095, 10, 36); paintFn(t, (x, y) => Math.floor(Math.atan2(y, x) * 4 + 40) % 2 ? C.red : C.white); parts.push(place(t, 0, .78, .02, Math.PI / 2 - .1)); }
  else { parts.push(To(scarf, .27, .06, 0, .78, .02, Math.PI / 2 - .12)); parts.push(Sp(C.gold2, .07, 0, .7, .31)); if (id === 'sunny' || id === 'frank') parts.push(place(paint(new THREE.ConeGeometry(.24, .34, 4), scarf), 0, .62, .26, -2.95, 0, 0, 1, 1, .3)); }
  return merge(parts);
}
function dogTail(id) { // origin at root, points up/back
  const F = BODYFUR[id], c = F(.4, .4, -.2);
  if (id === 'mochi' || id === 'dumpling') { const r = id === 'mochi' ? .2 : .11, t = id === 'mochi' ? .105 : .06; return place(paintFn(new THREE.TorusGeometry(r, t, 10, 22, 5), (x, y) => id === 'mochi' && x > .06 ? C.white : c), 0, r + .06, -.08, 0, Math.PI / 2, -.6); }
  if (id === 'biscuit' || id === 'gus') return place(paint(new THREE.SphereGeometry(.13, 14, 10), c), 0, .06, -.06);
  const w = id === 'sunny' ? .13 : id === 'kaiser' ? .11 : .055; return sculpt((x, y, z) => { const h = clamp(y / .7), cz = -.1 - .28 * Math.sin(h * 2.2); return (Math.hypot(x, z - cz) - w * (id === 'frank' || id === 'domino' ? 1.1 - h * .6 : .55 + Math.sin(h * 2.9) * .75)) * .8 + Math.max(0, y - .7) + Math.max(0, -y); }, [-.32, -.14, -.66], [.32, .98, .22], .06, (x, y) => id === 'sunny' && y > .5 ? C.goldL : c);
}

// ───────── karts ─────────
// each bodywork is a distance field; decals come from a canvas unwrapped over the top and down the sides
const KART_CELL = .064;
const seatCut = (x, y, z, sz = -.25) => ell(x, y, z, 0, 1.05, sz, .47, .56, .62);
const KARTS = {
  biscuit: { wheel: [.44, .52, .3, .34], rim: '#f0a92a', body(x, y, z) { const ax = Math.abs(x), t = clamp((z + .2) / 1.7); let d = rbox(x, y, z, 0, .5 - t * .06, .62, .5 - t * .13, .26 - t * .09, .98, .15); d = smin(d, rbox(x, y, z, 0, .56, -.55, .52, .34, .62, .16), .1); d = smin(d, rbox(ax, y, z, .66, .42, -.28, .22, .19, .46, .09), .05); return smax(d, -seatCut(x, y, z), .05); }, art(x, W, H) { x.fillStyle = '#e8352c'; x.fillRect(0, 0, W, H); x.fillStyle = '#fdf3e2'; x.fillRect(W * .43, 0, W * .045, H); x.fillRect(W * .525, 0, W * .045, H); x.beginPath(); x.arc(W / 2, H * .18, W * .1, 0, TAU); x.fill(); drawPaw(x, W / 2, H * .18, W * .07, '#e8352c'); },
    extra: P => { P.push(Rb('#fdf3e2', 1.75, .14, .34, .06, 0, .28, 1.62), Rb('#e8352c', .62, .15, .36, .06, 0, .285, 1.63), Rb('#fdf3e2', .14, .3, .4, .05, .86, .36, 1.6), Rb('#fdf3e2', .14, .3, .4, .05, -.86, .36, 1.6)); spoiler(P, '#e8352c', '#fdf3e2', 1.02, -1.3, 1.7); lamps(P, .43, .62, 1.12, .14); } },
  gus: { wheel: [.42, .52, .28, .36], rim: '#f3d34a', body(x, y, z) { const ax = Math.abs(x), t = clamp((z) / 1.6); let d = rbox(x, y, z, 0, .47, .72, .56 - t * .05, .22, .92, .12); d = smin(d, rbox(x, y, z, 0, .72, .72, .22, .1, .3, .06), .04); d = smin(d, rbox(x, y, z, 0, .54, -.6, .56, .32, .6, .13), .08); d = smin(d, rbox(ax, y, z, .64, .36, -.2, .12, .13, .7, .06), .05); return smax(d, -seatCut(x, y, z), .05); }, art(x, W, H) { x.fillStyle = '#2a90ea'; x.fillRect(0, 0, W, H); x.fillStyle = '#0f4f9e'; x.fillRect(W * .47, 0, W * .06, H * .36); x.fillStyle = '#bfe6ff'; for (const s of [.18, .78]) { x.beginPath(); x.moveTo(W * s, H * .3); x.lineTo(W * (s + .06), H * .3); x.lineTo(W * (s + .02), H * .75); x.lineTo(W * (s - .02), H * .75); x.fill(); } },
    extra: P => { P.push(Rb('#23262f', 1.7, .1, .36, .04, 0, .22, 1.66), Rb('#23262f', .1, .28, .36, .04, .84, .32, 1.64), Rb('#23262f', .1, .28, .36, .04, -.84, .32, 1.64), Bx('#15171d', .34, .1, .04, 0, .74, 1.05)); spoiler(P, '#2a90ea', '#1c6fc4', 1.12, -1.28, 1.72); lamps(P, .38, .52, 1.56, .1, '#ffe27a'); } },
  dumpling: { wheel: [.58, .6, .42, .44], rim: '#57c25d', mud: 1, body(x, y, z) { const ax = Math.abs(x); let d = rbox(x, y, z, 0, .74, .78, .47, .26, .7, .09); d = smin(d, rbox(x, y, z, 0, .74, -.6, .6, .32, .66, .1), .05); d = smin(d, rbox(ax, y, z, .68, .92, .98, .26, .07, .5, .06), .06); d = smin(d, rbox(ax, y, z, .72, .92, -.92, .26, .07, .5, .06), .06); return smax(d, -ell(x, y, z, 0, 1.22, -.25, .48, .56, .62), .05); }, art(x, W, H) { x.fillStyle = '#43a84b'; x.fillRect(0, 0, W, H); x.fillStyle = '#2e7f38'; x.fillRect(W * .44, H * .1, W * .12, H * .3); drawPaw(x, W * .17, H * .6, W * .06, '#f4e9cf'); drawPaw(x, W * .83, H * .6, W * .06, '#f4e9cf'); },
    extra: P => { P.push(place(paint(boneGeo(1.1, .24, .22, .06), '#f8eed8'), 0, .62, 1.62), Rb('#8c939e', 1.1, .1, .16, .04, 0, .42, 1.6)); for (let i = -3; i <= 3; i++) P.push(Bx('#1d2a20', .055, .26, .04, i * .1, .84, 1.49)); lamps(P, .43, .84, 1.46, .13); for (const s of [-1, 1]) P.push(Cy('#2f7d38', .035, .035, .5, 8, s * .5, 1.24, .28, -.35)); P.push(Cy('#2f7d38', .035, .035, 1.03, 8, 0, 1.46, .2, 0, 0, Math.PI / 2), place(paint(boneGeo(.7, .16, .14, .04), '#f8eed8'), .1, 1.16, -1.3, 0, .2, .6)); } },
  sunny: { wheel: [.44, .48, .3, .32], rim: '#d8ef3c', body(x, y, z) { const ax = Math.abs(x); let d = ell(x, y, z, 0, .62, .88, .62, .56, .8); d = smin(d, rbox(x, y, z, 0, .54, -.5, .5, .32, .74, .2), .16); return smax(d, -seatCut(x, y, z), .05); }, art(x, W, H) { x.fillStyle = '#d4ea2f'; x.fillRect(0, 0, W, H * .52); x.fillStyle = '#f3c01f'; x.fillRect(0, H * .5, W, H * .5); x.strokeStyle = '#fbfbef'; x.lineWidth = W * .028; x.beginPath(); x.ellipse(W * .5, H * .02, W * .24, H * .27, 0, 0, TAU); x.stroke(); x.beginPath(); x.ellipse(W * .5, H * .53, W * .4, H * .13, 0, Math.PI, TAU); x.stroke(); x.globalAlpha = .13; for (let i = 0; i < 1600; i++) { x.fillStyle = i % 2 ? '#fff' : '#7f9a00'; x.fillRect(Math.random() * W, Math.random() * H * .5, 2, 2); } x.globalAlpha = 1; },
    extra: P => { P.push(Rb('#fdf6e2', 1.2, .12, .22, .05, 0, .28, 1.58)); lamps(P, .5, .52, 1.42, .11); spoiler(P, '#f3c01f', '#fdf6e2', .98, -1.18, 1.3); } },
  kaiser: { wheel: [.44, .46, .3, .32], rim: '#e0b040', body(x, y, z) { const ax = Math.abs(x); let d = rbox(x, y, z, 0, .5, .05, .74, .24, 1.62, .16); d = smin(d, rbox(x, y, z, 0, .68, -.75, .6, .16, .7, .1), .08); d = smax(d, -(Math.hypot(y - .4, Math.abs(z - .02) - 1.02) - .5) , .04) ; d = smin(d, rbox(x, y, z, 0, .5, .05, .5, .24, 1.6, .14), .04); return smax(d, -seatCut(x, y, z), .05); }, art(x, W, H) { x.fillStyle = '#232a42'; x.fillRect(0, 0, W, H); x.fillStyle = '#f5f3ec'; x.fillRect(0, H * .4, W * .27, H * .24); x.fillRect(W * .73, H * .4, W * .27, H * .24); drawPaw(x, W * .16, H * .52, W * .045, '#e0a82e'); drawPaw(x, W * .84, H * .52, W * .045, '#e0a82e'); x.fillStyle = '#e0a82e'; x.beginPath(); const cx = W / 2, cy = H * .2, r = W * .09; x.moveTo(cx - r, cy - r); x.lineTo(cx + r, cy - r); x.quadraticCurveTo(cx + r, cy + r * .8, cx, cy + r * 1.3); x.quadraticCurveTo(cx - r, cy + r * .8, cx - r, cy - r); x.fill(); drawPaw(x, cx, cy, r * .6, '#232a42'); },
    extra: P => { P.push(Rb('#1a1d28', 1.3, .2, .16, .06, 0, .36, 1.7), Rb('#4a5060', .1, .34, .12, .04, .35, .48, 1.76), Rb('#4a5060', .1, .34, .12, .04, -.35, .48, 1.76), Rb('#4a5060', .9, .08, .12, .03, 0, .62, 1.76)); for (const s of [-1, 1]) { P.push(Rb('#ffe9a0', .3, .13, .1, .04, s * .5, .56, 1.62, 0, s * .25)); P.push(Cy('#2a2f3e', .05, .05, .42, 8, s * .5, 1.02, -1.02)); } P.push(Rb('#ff3b30', .5, .13, .2, .05, .29, 1.27, -1.02), Rb('#2f7bff', .5, .13, .2, .05, -.29, 1.27, -1.02), Rb('#eef1f7', .14, .12, .2, .04, 0, 1.27, -1.02)); } },
  domino: { wheel: [.44, .5, .26, .3], rim: '#d8281f', body(x, y, z) { const ax = Math.abs(x), t = clamp(z / 1.6); let d = cap(x, y, z, 0, .56, .1, 0, .5, 1.3, .46, .3); d = smin(d, rbox(x, y, z, 0, .55, -.55, .55, .33, .7, .24), .16); d = smin(d, ell(ax, y, z, .5, .5, 1.02, .2, .17, .3), .06); return smax(d, -seatCut(x, y, z), .05); }, art(x, W, H) { x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, W, H); const R = rng(9); x.fillStyle = '#26232b'; for (let i = 0; i < 46; i++) { const a = R() * W, b = R() * H; x.beginPath(); x.ellipse(a, b, W * (.022 + R() * .03), H * (.012 + R() * .016), R() * 3, 0, TAU); x.fill(); } },
    extra: P => { P.push(Cy('#1a1b22', .24, .24, .1, 24, 0, .5, 1.58, Math.PI / 2), To('#d8281f', .25, .045, 0, .5, 1.62), Rb('#c9d1db', 1.3, .08, .14, .03, 0, .3, 1.56)); for (let i = -2; i <= 2; i++) P.push(Bx('#dfe6ee', .025, .4, .03, i * .08, .5, 1.64)); lamps(P, .5, .56, 1.28, .12); spoiler(P, '#fbf7ee', '#d8281f', 1.05, -1.24, 1.4); } },
  mochi: { wheel: [.42, .46, .26, .3], rim: '#f3c24a', body(x, y, z) { const ax = Math.abs(x); let d = ell(x, y, z, 0, .42, .72, .52, .4, .98); d = smin(d, ell(x, y, z, 0, .54, -.6, .56, .42, .86), .12); d = smin(d, ell(ax, y, z, .56, .56, 1.0, .19, .2, .46), .05); d = smin(d, ell(ax, y, z, .58, .58, -.98, .2, .22, .48), .05); d = Math.max(d, .2 - y); return smax(d, -seatCut(x, y, z), .05); }, art(x, W, H) { x.fillStyle = '#f08426'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff2dc'; x.beginPath(); x.ellipse(W / 2, H * .16, W * .13, H * .2, 0, 0, TAU); x.fill(); x.fillStyle = '#d5301f'; x.beginPath(); x.arc(W / 2, H * .24, W * .06, 0, TAU); x.fill(); x.strokeStyle = '#fff2dc'; x.lineWidth = W * .02; x.beginPath(); x.moveTo(W * .24, 0); x.lineTo(W * .24, H); x.moveTo(W * .76, 0); x.lineTo(W * .76, H); x.stroke(); },
    extra: P => { P.push(Rb('#eef1f5', 1.3, .1, .16, .04, 0, .28, 1.6), Rb('#eef1f5', 1.2, .1, .14, .04, 0, .32, -1.44)); lamps(P, .54, .6, 1.42, .14); } },
  frank: { wheel: [.4, .42, .26, .28], rim: '#f2c22b', long: 1, body(x, y, z) { const ax = Math.abs(x); const bend = .06 * Math.cos(z * 1.3); let d = cap(x, y, z, 0, .56 + bend, -1.32, 0, .56 + bend, 1.38, .34); const bun = smax(cap(ax, y, z, .36, .42, -1.24, .36, .42, 1.22, .34), y - .62, .08); d = smin(d, bun, .025); return smax(d, -ell(x, y, z, 0, 1.05, -.3, .44, .56, .6), .05); }, art(x, W, H) { x.fillStyle = '#e3a855'; x.fillRect(0, 0, W, H); x.fillStyle = '#b8472a'; x.fillRect(W * .335, 0, W * .33, H); x.strokeStyle = '#ffd22e'; x.lineWidth = W * .045; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60; x[i ? 'lineTo' : 'moveTo'](W * (.5 + .085 * Math.sin(t * 34)), H * t); } x.stroke(); x.fillStyle = '#f8dda6'; const R = rng(4); for (let i = 0; i < 60; i++) { const a = R(); x.beginPath(); x.ellipse(W * (a < .5 ? a * .6 : .7 + (a - .5) * .6), H * R(), 3, 6, R() * 3, 0, TAU); x.fill(); } },
    extra: P => { lamps(P, .34, .66, 1.42, .1); P.push(Rb('#eef1f5', 1.0, .09, .14, .04, 0, .26, 1.62)); spoiler(P, '#e8352c', '#ffd22e', 1.02, -1.42, 1.2); } }
};
function spoiler(P, a, b, y, z, w) { P.push(Rb(b, w, .08, .36, .035, 0, y + .12, z, -.18), Rb(a, .09, .3, .46, .04, w / 2, y + .14, z), Rb(a, .09, .3, .46, .04, -w / 2, y + .14, z)); for (const s of [-1, 1]) P.push(Bx('#8b929d', .06, .4, .1, s * .34, y - .1, z + .08, -.25)); }
function lamps(P, x, y, z, r, c = '#fff6d8') { for (const s of [-1, 1]) P.push(place(paint(new THREE.SphereGeometry(r, 16, 10), C.chrome), s * x, y, z, 0, 0, 0, 1, 1, .8), place(paint(new THREE.SphereGeometry(r * .84, 16, 8, 0, TAU, 0, 1.2), srgb(c)), s * x, y, z + r * .16, Math.PI / 2)); }
function kartBody(id) {
  const K = KARTS[id], g = sculpt(K.body, [-1.05, .1, -1.75], [1.05, 1.25, 1.95], KART_CELL, () => srgb('#ffffff')), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv[i * 2] = .5 + (x + Math.sign(x) * Math.max(0, .82 - y) * .55) / 2.6; uv[i * 2 + 1] = (z + 1.8) / 3.7; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
function kartTrim(id) {
  const K = KARTS[id], P = [], hy = id === 'dumpling' ? .22 : 0; K.extra(P);
  P.push(Rb('#262932', 1.0, .12, 2.7, .05, 0, .25 + hy, -.02));
  P.push(place(paint(new THREE.SphereGeometry(.44, 18, 12, 0, TAU, 0, 1.6), '#2b2f3a'), 0, .84 + hy, -.62, -1.05, 0, 0, 1, .62, .82));                    // seat back
  P.push(place(paint(new THREE.TorusGeometry(.215, .04, 8, 24), C.dark), 0, 1.0 + hy, .43, -.5), Cy('#8b929d', .03, .03, .4, 8, 0, .84 + hy, .58, .95));      // steering wheel
  P.push(place(paint(new THREE.SphereGeometry(.44, 20, 6, 0, TAU, 0, .95), '#bfe8ff'), 0, .52 + hy, .66, .35, 0, 0, 1, 1.02, .55));                           // little windscreen
  for (const s of [-1, 1]) { P.push(place(paint(boneGeo(.5, .13, .12, .035), '#e4e9f0'), s * .52, .66 + hy, -1.34, .5, Math.PI / 2, 0, 1, 1, 1), Cy('#6f7682', .06, .08, .3, 12, s * .4, .42 + hy, -1.4, 1.2)); }
  for (const z of [.98, -.95]) P.push(Cy('#7d838c', .05, .05, 1.6, 10, 0, .42 + hy * .6, z, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) { const rod = (a, b, r, c) => { const d = new V3().subVectors(b, a), L = d.length(), g = paint(new THREE.CylinderGeometry(r, r, L, 7), c); g.applyQuaternion(new Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); P.push(g); }, y = .42 + hy * .6; // wishbones, coil-overs, steering arms
    for (const z of [.98, -.95]) { for (const o of [-.24, .24]) rod(new V3(s * .4, y + .03, z + o), new V3(s * .78, y, z), .026, '#8b929c'); const a = new V3(s * .42, y + .27, z), b = new V3(s * .74, y + .02, z); rod(a, b, .022, '#c9ced6'); for (let i = 0; i < 6; i++) { const q = a.clone().lerp(b, .18 + i * .12), t = paint(new THREE.TorusGeometry(.052, .012, 5, 12), '#c23a2c'), dr = b.clone().sub(a).normalize(); t.applyQuaternion(new Quaternion().setFromUnitVectors(new V3(0, 0, 1), dr)).translate(q.x, q.y, q.z); P.push(t); } } rod(new V3(s * .16, y + .1, .72), new V3(s * .74, y + .02, .86), .016, '#c9ced6');
    P.push(Rb('#17181b', .07, .035, .3, .015, s * .17, .93 + hy, -.36, .5), Rb('#b4bac3', .05, .04, .04, .01, s * .17, .99 + hy, -.27)); // harness
    if (id !== 'kaiser') P.push(Cy('#8b929c', .012, .012, .2, 6, s * .5, .83 + hy, .56, 0, 0, s * -.5), Rb('#1d1f24', .15, .085, .05, .03, s * .56, .92 + hy, .56, 0, s * -.2), Rb('#cfe0ec', .125, .062, .01, .004, s * .56, .92 + hy, .532, 0, s * -.2)); // mirrors
    for (let i = 0; i < 5; i++) { const t = i / 4, x = s * lerp(.2, .42, t), z = lerp(-1.0, -1.34, t); P.push(Cy('#9aa0a8', .045, .045, .13, 10, x, lerp(.72, .46, t) + hy, z, 1.2 - t * .5, 0, s * .4)); } P.push(place(paint(new THREE.CylinderGeometry(.062, .058, .26, 14, 1, true), '#c9ced6'), s * .42, .46 + hy, -1.5, Math.PI / 2 - .12), Cy('#0c0c0e', .05, .05, .02, 12, s * .42, .47 + hy, -1.58, Math.PI / 2)); }
  P.push(Rb('#3d4249', .36, .24, .34, .04, 0, .66 + hy, -1.14)); for (let i = 0; i < 5; i++) P.push(Rb('#a3a9b1', .42, .022, .36, .01, 0, .72 + hy + i * .045, -1.14)); P.push(Cy('#c9ced6', .1, .1, .07, 16, 0, .97 + hy, -1.14), Cy('#24262b', .075, .085, .09, 14, 0, 1.03 + hy, -1.14)); // finned engine
  return merge(P);
}
function wheelGeo(id, back) {
  const K = KARTS[id], r = K.wheel[back ? 1 : 0], w = K.wheel[back ? 3 : 2], half = [[.60, .40], [.62, .485], [.72, .515], [.80, .505], [.815, .52], [.83, .505], [.91, .47], [.965, .40], [.99, .33], [.99, .25], [.945, .245], [.945, .205], [.995, .20], [1, .08], [.95, .07], [.95, 0]], prof = [...half, ...half.slice(0, -1).reverse().map(([a, b]) => [a, -b])].reverse().map(([a, b]) => new THREE.Vector2(a * r, b * w));
  const tyre = K.mud ? '#241f1d' : '#1b1b1e', P = [paint(new THREE.LatheGeometry(prof, 44), tyre)], n = K.mud ? 18 : 34;
  for (let i = 0; i < n; i++) { const a = i / n * TAU; for (const s of [-1, 1]) { const b = a + (s > 0 ? .5 : 0) / n * TAU; P.push(place(paint(new THREE.BoxGeometry(K.mud ? .13 : .035, w * (K.mud ? .3 : .16), r * TAU / n * .62), K.mud ? '#2b2522' : '#202023'), Math.cos(b) * r * (K.mud ? 1 : .985), s * w * (K.mud ? .24 : .37), Math.sin(b) * r * (K.mud ? 1 : .985), s * .3, -b, s * (K.mud ? -.1 : -.32))); } }
  const rim = srgb(K.rim), rd = mixC(rim, C.dark, .35);
  for (const s of [-1, 1]) { const pr = [[.61, .43], [.635, .47], [.605, .475], [.57, .44], [.53, .30], [.52, .1]].map(([a, b]) => new THREE.Vector2(a * r, b * w * s)); if (s < 0) pr.reverse(); P.push(paint(new THREE.LatheGeometry(pr.reverse(), 36), rim), place(paint(new THREE.CylinderGeometry(r * .36, r * .36, .03, 28), '#8d9299'), 0, s * w * .14, 0), place(paint(new THREE.CylinderGeometry(r * .53, r * .53, .01, 24), '#141417'), 0, s * w * .06, 0));
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; for (const q of [-.13, .13]) P.push(place(Rb(rim, r * .5, .035, r * .085, .014), Math.cos(a + q * .8) * r * .32, s * w * .36, Math.sin(a + q * .8) * r * .32, 0, -a - q * .6, s * .16)); P.push(place(paint(new THREE.CylinderGeometry(.014, .014, .03, 6), '#c9ced6'), Math.cos(a + .6) * r * .12, s * w * .43, Math.sin(a + .6) * r * .12)); }
    P.push(place(paint(new THREE.CylinderGeometry(r * .17, r * .2, .05, 20), rd), 0, s * w * .39, 0), place(paint(new THREE.CylinderGeometry(.045, .055, .05, 6), '#d3d8df'), 0, s * w * .45, 0)); }
  return place(merge(P), 0, 0, 0, 0, 0, Math.PI / 2);
}

// ───────── materials ─────────
const MAT = {};
const rimPatch = () => sh => surfPatch(sh);
MAT.fur = Mat({ vertexColors: true, roughness: .82 }, 'auto', { l: LAY.fur, s: .8, b: .3, a: .42, r: 0, local: 1 });
MAT.face = setKind(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: 1, clearcoatRoughness: .04 }), 'gloss', { local: 1, s: 3, b: .05, a: .1, r: .1 });
MAT.trim = Mat({ vertexColors: true, roughness: .4 }, 'trim', { local: 1 });
MAT.ink = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: .02 }, c: { value: srgb('#1c1418') } }, vertexShader: 'uniform float w; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * normal); p.xyz += n * w * clamp(-p.z * .16, .8, 3.2); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n}' });
// A real coat: the skin is drawn again in thin layers, each one keeping only the strands that reach that high.
const FURU = { fN: { value: 14 }, fW: { value: new V3() } };
MAT.coat = patchWith(Mat({ vertexColors: true, roughness: .74, alphaToCoverage: true }, 'auto', { l: LAY.fur, s: .8, b: 0, a: 0, r: 0, local: 1 }), sh => { Object.assign(sh.uniforms, FURU); return {
  vp: 'attribute float fl; uniform float fN; uniform vec3 fW; varying float vL; varying float vF; varying vec3 vB;\n',
  v: `vec3 transformed = position; { float ly = ( float( gl_InstanceID ) + 1. ) / fN; vL = ly; vF = fl; vB = position; vec3 cb = vec3( 0., -.55, -.85 ); cb -= objectNormal * dot( cb, objectNormal ); transformed += ( objectNormal + ( cb * .8 + fW ) * ly * ly ) * fl * ly; }`,
  fp: 'varying float vL; varying float vF; varying vec3 vB;\n',
  c: `{ vec3 a = abs( normalize( vSN ) ), p = vB * .92; vec2 q = a.y > a.x && a.y > a.z ? p.xz : a.x > a.z ? p.zy + .37 : p.xy + .71; vec4 f = texture( dTex, vec3( q, 7. ) ); float cl = texture( dTex, vec3( q * .31, 9. ) ).b; float hgt = f.a * 1.12 + ( cl - .5 ) * .34; float al = smoothstep( vL - .10, vL + .07, hgt ); if ( al < .16 || vF < .004 ) discard; diffuseColor.a = al; diffuseColor.rgb *= ( .46 + .80 * pow( vL, .8 ) ) * ( .86 + .34 * f.b ) * ( .9 + .24 * cl ); }`,
  e: `{ float rm = pow( 1. - max( dot( normal, normalize( vViewPosition ) ), 0. ), 2.6 ); outgoingLight += diffuseColor.rgb * vL * rm * ( .35 + 1.6 * pow( max( dot( normalize( -vViewPosition ), sunV ) * .5 + .5, 0. ), 3. ) ); outgoingLight *= mix( .72, 1.06, vL ); }` }; }, 'coat');
// how long the hair is, everywhere on the dog
const FURL = { biscuit: .085, gus: .03, dumpling: .034, sunny: .115, kaiser: .08, domino: .03, mochi: .092, frank: .034 };
function furLen(id, part, g) {
  const E = HEADS[id], L = FURL[id], p = g.attributes.position, c = g.attributes.color, A = new Float32Array(p.count), [mw, mh, ml, my, mz] = E.muz, ex = .19 + (E.eye - .125) * .5, ey = .085, ez = E.skull[2] * .775, up = E.ear === 'point' || E.ear === 'bat', hat = { biscuit: .17, domino: .22, kaiser: .34, sunny: .24, frank: .32 }[id] ?? 9;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x); let l = L; if (part === 'head') { const eye = Math.hypot(ax - ex, y - ey, (z - ez) * .8), nose = Math.hypot(x, y - my - mh * .5, z - (mz + ml)); l *= sstep(E.eye * 1.02, E.eye * 1.9, eye); l *= lerp(1, .3, sstep(mz * .75, mz + ml * .5, z)) * sstep(.09, .2, nose); const lip = Math.abs(y - (my - mh * .62)) + Math.max(0, mz - z) * 2; l *= sstep(.0, .07, lip); if (ax < .42 && y > hat) l *= sstep(.05, -.03, y - hat); if (y > hat + .0 && Math.hypot(ax / .55, (y - .1) / .52, (z + .05) / .55) < 1.06) l = 0; if (up && y > .42) l *= z > -.03 ? .22 : .5; { const r = c.getX(i), g1 = c.getY(i), b = c.getZ(i); if (r > .35 && g1 < r * .12 || b > r * 1.25 && b > .12 || g1 > r * 1.12 && g1 > .1) l *= .05; } if (c.getX(i) > .4 && c.getY(i) < c.getX(i) * .52 && c.getZ(i) > c.getY(i) * .85) l *= .2; if (ax > .3 && y < .05 && y > -.36 && z < .3) l *= 1.35; }
    else if (part === 'body') l *= z > .5 ? .45 : y > .68 ? .5 : 1.05; else l *= 1.5 * clamp(.5 + y * 2); A[i] = Math.max(0, l); } return new THREE.BufferAttribute(A, 1);
}
function coatGeo(id, part, g) { const o = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color']) o.setAttribute(k, g.attributes[k]); o.setAttribute('fl', furLen(id, part, g)); { // only the hairy faces
    const f = o.attributes.fl.array, a = g.index.array, k = []; for (let i = 0; i < a.length; i += 3) if (f[a[i]] + f[a[i + 1]] + f[a[i + 2]] > .012) k.push(a[i], a[i + 1], a[i + 2]); o.setIndex(k); } o.instanceCount = 14; g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere.clone(); o.boundingSphere.radius += .15; return o; }
// pelt(geometry, k, length): a giant's fur. k is how many times bigger than a driver it is; length(x, y, z) is in its own units
function pelt(g, k, len, layers = 1) {
  const s = g.clone().scale(1 / k, 1 / k, 1 / k), o = new THREE.InstancedBufferGeometry(), p = g.attributes.position, A = new Float32Array(p.count); for (let i = 0; i < p.count; i++) A[i] = Math.max(0, len(p.getX(i), p.getY(i), p.getZ(i))) / k;
  for (const a of ['position', 'normal', 'color']) o.setAttribute(a, s.attributes[a]); o.setAttribute('fl', new THREE.BufferAttribute(A, 1)); const ix = g.index.array, f = []; for (let i = 0; i < ix.length; i += 3) if (A[ix[i]] + A[ix[i + 1]] + A[ix[i + 2]] > .01) f.push(ix[i], ix[i + 1], ix[i + 2]); o.setIndex(f); o.instanceCount = 8; s.computeBoundingSphere(); o.boundingSphere = s.boundingSphere.clone(); o.boundingSphere.radius += .2;
  const m = new THREE.Mesh(s, MAT.fur), c = new THREE.Mesh(o, MAT.coat); m.castShadow = m.receiveShadow = c.receiveShadow = true; c.onBeforeRender = () => { const n = Math.round((qCfg().fur || 0) * layers); o.instanceCount = n; FURU.fN.value = n || 1; FURU.fW.value.set(0, 0, 0); MAT.coat.uniformsNeedUpdate = true; }; const G2 = new THREE.Group(), q = new THREE.Group(); q.scale.setScalar(k); q.add(m, c); G2.add(q); G2.userData.live = 1; return G2;
}
const dogCache = {};
function simplify(g, cell) { // vertex clustering for the far-away version
  const p = g.attributes.position, keys = ['position', 'normal', 'color', 'uv'].filter(k => g.attributes[k]), M = new Map(), map = new Uint32Array(p.count), acc = keys.map(() => []), cnt = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)}`; let v = M.get(k); if (v === undefined) { v = cnt.length; M.set(k, v); cnt.push(0); keys.forEach((q, n) => { for (let c = 0; c < g.attributes[q].itemSize; c++) acc[n].push(0); }); } map[i] = v; cnt[v]++; keys.forEach((q, n) => { const a = g.attributes[q], z = a.itemSize; for (let c = 0; c < z; c++) if (q === 'color') { if (cnt[v] === 1) acc[n][v * z + c] = a.array[i * z + c]; } else acc[n][v * z + c] += a.array[i * z + c]; }); }
  const o = new THREE.BufferGeometry(); keys.forEach((q, n) => { const z = g.attributes[q].itemSize, A = new Float32Array(acc[n]); for (let v = 0; v < cnt.length; v++) { let l = q === 'color' ? 1 : cnt[v]; if (q === 'normal') l = Math.hypot(A[v * 3], A[v * 3 + 1], A[v * 3 + 2]) || 1; for (let c = 0; c < z; c++) A[v * z + c] /= l; } o.setAttribute(q, new THREE.BufferAttribute(A, z)); });
  const I = [], ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = map[ix[i]], b = map[ix[i + 1]], c = map[ix[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } o.setIndex(I); return o;
}
function racerAssets(id) {
  return dogCache[id] || (dogCache[id] = (() => {
    const tex = canvasTex(512, 768, (x, W, H) => { x.save(); KARTS[id].art(x, W, H); x.restore(); // shut lines, rivets and road grime
      x.strokeStyle = 'rgba(14,12,14,.55)'; x.lineWidth = 2.6; for (const y of [.36, .72]) { x.beginPath(); x.moveTo(0, H * y); x.lineTo(W, H * y); x.stroke(); } for (const a of [.27, .73]) { x.beginPath(); x.moveTo(W * a, H * .36); x.lineTo(W * a, H); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 1.2; for (const y of [.363, .723]) { x.beginPath(); x.moveTo(0, H * y); x.lineTo(W, H * y); x.stroke(); }
      const R = rng(id.length * 7); for (let i = 0; i < 26; i++) for (const y of [.35, .73]) { x.fillStyle = 'rgba(20,18,20,.5)'; x.beginPath(); x.arc(W * (i + .5) / 26, H * y, 2.2, 0, TAU); x.fill(); } for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(60,46,32,${.03 + R() * .08})`; const q = R(); x.fillRect(W * (q < .5 ? q * .36 : 1 - (1 - q) * .36), R() * H, 1 + R() * 3, 3 + R() * 16); } });
    const HD = dogHead(id), G = { head: HD.fur, face: HD.face, gear: HD.gear, body: dogBody(id), tail: dogTail(id), hull: kartBody(id), trim: kartTrim(id), wf: wheelGeo(id, 0), wb: wheelGeo(id, 1) };
    G.lo = {}; for (const k of ['head', 'body', 'tail']) G['c_' + k] = coatGeo(id, k, G[k]); for (const k of ['head', 'face', 'gear', 'body', 'tail', 'hull', 'trim', 'wf', 'wb']) if (G[k]) G.lo[k] = simplify(G[k], k === 'head' ? .085 : k === 'face' || k === 'gear' ? .07 : .12);
    return Object.assign(G, {
      paint: setKind(new THREE.MeshPhysicalMaterial({ map: tex, roughness: .42, metalness: .12, clearcoat: id === 'sunny' ? .5 : 1, clearcoatRoughness: .07 }), 'paint', { local: 1, s: .7, b: .04, a: .12, r: .2 }) });
  })());
}
function makeRacer(id) {
  const A = racerAssets(id), K = KARTS[id], root = new THREE.Group(), chassis = new THREE.Group(), dog = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), hy = id === 'dumpling' ? .22 : 0; root.add(chassis); const solids = [], coats = [];
  const add = (g, m, parent) => { if (!A[g]) return; const o = new THREE.Mesh(A[g], m); o.castShadow = o.receiveShadow = true; parent.add(o); solids.push([o, A[g], A.lo[g]]); if (A['c_' + g]) { const k = new THREE.Mesh(A['c_' + g], MAT.coat); k.receiveShadow = true; parent.add(k); coats.push(k); } return o; };
  add('hull', A.paint, chassis); add('trim', MAT.trim, chassis);
  dog.position.set(0, .55 + hy, -.34); chassis.add(dog); add('body', MAT.fur, dog); head.position.set(0, 1.2, .1); head.scale.setScalar(1.22); dog.add(head); add('head', MAT.fur, head); add('face', MAT.face, head); add('gear', MAT.trim, head); tail.position.set(0, .2, -.34); dog.add(tail); add('tail', MAT.fur, tail);
  const tw = K.wheel, tx = K.long ? .72 : .86, zf = K.long ? 1.2 : 1.0, zb = K.long ? -1.18 : -.98, wheels = [];
  for (const [x, z, b] of [[-tx, zf, 0], [tx, zf, 0], [-tx - .03, zb, 1], [tx + .03, zb, 1]]) { const piv = new THREE.Group(); piv.position.set(x, tw[b], z); root.add(piv); const spin = new THREE.Group(); piv.add(spin); add(b ? 'wb' : 'wf', MAT.trim, spin); wheels.push({ piv, spin, r: tw[b] }); }
  let near = true; const setLod = n => { if (n === near) return; near = n; for (const [o, hi, lo] of solids) o.geometry = n ? hi : lo; };
  const setFur = n => { for (const k of coats) { k.visible = n > 0; k.geometry.instanceCount = n; k.userData.n = n; } }; for (const k of coats) k.onBeforeRender = () => { FURU.fN.value = k.userData.n || 14; FURU.fW.value.set(k.userData.wx || 0, 0, k.userData.wz || 0); MAT.coat.uniformsNeedUpdate = true; };
  return { id, root, chassis, dog, head, tail, wheels, setLod, setFur, coats };
}
