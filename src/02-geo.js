// ───────────────────────── geometry toolkit ─────────────────────────
// Characters are sculpted as signed distance fields and skinned with surface nets,
// so muzzles, cheeks, ears and bodywork blend into one smooth form.
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r1, r2 = r1) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - lerp(r1, r2, h); };
const rbox = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };

function sculpt(f, min, max, cell, colorFn) {
  min = min.map(v => v - cell); max = max.map(v => v + cell); // a spare layer all round, or shapes near the edge of their box come out with holes
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; }
    vid[id(i, j, k)] = pos.length / 3; pos.push(min[0] + (i + x / n) * cell, min[1] + (j + y / n) * cell, min[2] + (k + z / n) * cell);
  }
  const quad = (a, b, c2, d, flip) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; flip ? idx.push(a, c2, b, a, d, c2) : idx.push(a, b, c2, a, c2, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s);
  }
  const N = pos.length / 3, nor = new Float32Array(pos.length), col = new Float32Array(pos.length), e = cell * .4, C = new Color();
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], gx, gy, gz, l;
    for (let it = 0; it < 2; it++) {
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (!it) { const d = clamp(f(x, y, z), -cell * .5, cell * .5); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz;
    const cc = colorFn ? colorFn(x, y, z, gx, gy, gz) : C; col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const paint = (g, c) => { c = c.isColor ? c : srgb(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const paintFn = (g, fn) => { const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const c = fn(p.getX(i), p.getY(i), p.getZ(i), g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler();
const place = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(_m.compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz)));
function merge(list, keep = ['position', 'normal', 'color']) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry(), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const k of keep) { const sz = k === 'uv' ? 2 : 3, A = new Float32Array(nv * sz); let o = 0; for (const g of list) { const a = g.attributes[k]; if (a) A.set(a.array, o); else if (k === 'color') A.fill(1, o, o + g.attributes.position.count * 3); o += g.attributes.position.count * sz; } out.setAttribute(k, new THREE.BufferAttribute(A, sz)); }
  let vo = 0, io = 0; for (const g of list) { const n = g.attributes.position.count; if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[io++] = a[i] + vo; } else for (let i = 0; i < n; i++) I[io++] = i + vo; vo += n; }
  out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}
// painted primitives
const Bx = (c, w, h, d, ...p) => place(paint(new THREE.BoxGeometry(w, h, d), c), ...p);
const Sp = (c, r, ...p) => place(paint(new THREE.SphereGeometry(r, 14, 9), c), ...p);
const SpL = (c, r, ...p) => place(paint(new THREE.SphereGeometry(r, 8, 6), c), ...p);
const Cy = (c, r1, r2, h, seg, ...p) => place(paint(new THREE.CylinderGeometry(r1, r2, h, seg), c), ...p);
const To = (c, r, t, ...p) => place(paint(new THREE.TorusGeometry(r, t, 8, 24), c), ...p);
const Rb = (c, w, h, d, r, ...p) => { const g = sculptBox(w, h, d, r); return place(paint(g, c), ...p); };
function sculptBox(w, h, d, r) { // rounded box from a subdivided cube
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  const ring = v => { const s = Math.sign(v), a = Math.abs(v) * 4; return [s, a > 2.5 ? 1 : a > 1.5 ? .5 : 0, a <= 1.5 ? a : 9]; };
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0], b = [0, 0, 0]; for (let k = 0; k < 3; k++) { const a = Math.abs(v[k]) * 2, s = Math.sign(v[k]), core = Math.max(H[k] - r, 0); if (a > .9) { b[k] = s * core; o[k] = s; } else if (a > .4) { b[k] = s * core; o[k] = s * .5; } }
    const l = Math.hypot(...o) || 1; for (let k = 0; k < 3; k++) o[k] /= l; p.setXYZ(i, b[0] + o[0] * r, b[1] + o[1] * r, b[2] + o[2] * r); n.setXYZ(i, ...o); }
  return g;
}
// bone silhouette, extruded: used on arches, bumpers, treats and signs
function boneGeo(len = 1, thick = .28, depth = .26, bevel = .08) {
  const s = new THREE.Shape(), h = len / 2, r = thick * .78, t = thick * .5;
  s.moveTo(-h + r * .6, t); s.lineTo(h - r * .6, t); s.absarc(h, t + r * .28, r, Math.PI * .95, -Math.PI * .28, true); s.absarc(h, -t - r * .28, r, Math.PI * .28, -Math.PI * .95, true);
  s.lineTo(-h + r * .6, -t); s.absarc(-h, -t - r * .28, r, -Math.PI * .05, -Math.PI * 1.28, true); s.absarc(-h, t + r * .28, r, Math.PI * 1.28, Math.PI * .05, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(depth - bevel * 2, .01), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 7, steps: 1 });
  g.translate(0, 0, -(depth - bevel * 2) / 2); return smoothNormals(g);
}
function smoothNormals(g, limit = .35) { // weld by position, average normals that roughly agree
  g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Map(), out = new Float32Array(n.array.length);
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; (M.get(k) || M.set(k, []).get(k)).push(i); }
  for (const L of M.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > limit) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); } const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
function pawShape(s = 1) { const mk = (x, y, rx, ry, rot = 0) => { const S = new THREE.Shape(); S.absellipse(x * s, y * s, rx * s, ry * s, 0, TAU, false, rot); return S; }; return [mk(0, -.2, .34, .27), mk(-.4, .12, .125, .17, .4), mk(-.15, .36, .13, .19, .1), mk(.15, .36, .13, .19, -.1), mk(.4, .12, .125, .17, -.4)]; }
const pawGeo = (s, depth, bevel = .03) => smoothNormals(new THREE.ExtrudeGeometry(pawShape(s), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 }));
function canvasTex(w, h, draw, opt = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (opt.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function drawPaw(x, cx, cy, r, col) { x.fillStyle = col; const e = (a, b, c, d, q) => { x.beginPath(); x.ellipse(cx + a * r, cy + b * r, c * r, d * r, q, 0, TAU); x.fill(); }; e(0, .28, .46, .37, 0); e(-.55, -.14, .17, .23, -.4); e(-.21, -.48, .18, .26, -.1); e(.21, -.48, .18, .26, .1); e(.55, -.14, .17, .23, .4); }
