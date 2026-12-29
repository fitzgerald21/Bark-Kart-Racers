// ───────────────────────── controllers, and menus without a mouse ─────────────────────────
// Buttons use the standard layout: 0 bottom, 1 right, 2 left, 3 top, 4/5 shoulders, 6/7 triggers, 8/9 minus/plus, 12-15 d-pad.
const GP = { st: new Map(), last: null, by: null, lost: null }, DIRS = ['up', 'down', 'left', 'right'];
const NEUTRAL = { steer: 0, drift: false, brake: false, look: false };
let inputMode = matchMedia('(pointer:fine)').matches ? 'mouse' : 'touch'; document.body.dataset.input = inputMode; // touch, mouse, keys or pad
 function setInput(m) { if (m === inputMode) return; inputMode = m; document.body.dataset.input = m; paintFocus(); }
// Nintendo-style pads have A on the right, Xbox-style pads have it at the bottom. Guess from the name, then trust what the player presses for A.
const aOnRight = st => SAVE.lay[st.id] ?? /057e|nintendo|switch|joy-?con|pro controller/i.test(st.id);
const deadzone = v => { const a = Math.abs(v || 0); return a < .16 ? 0 : Math.sign(v) * Math.min(1, ((a - .16) / .76) ** 1.15); };

function readPad(st, g) { // raw gamepad → buttons and sticks, coping with pads the browser has no layout for
  const A = g.axes, B = st.now; for (let i = 0; i < 17; i++) { const b = g.buttons[i]; B[i] = !!b && (b.pressed || b.value > .4); }
  if (g.mapping !== 'standard') { // the d-pad often arrives as one "hat" axis (resting outside -1..1) or as axes 6 and 7
    const h = A[9]; if (h !== undefined && Math.abs(h) > 1.05) st.hat = true; if (st.hat) { const on = Math.abs(h) <= 1.05, d = Math.round((h + 1) * 3.5); B[12] = on && (d === 0 || d === 1 || d === 7); B[15] = on && d >= 1 && d <= 3; B[13] = on && d >= 3 && d <= 5; B[14] = on && d >= 5 && d <= 7; }
    else if (A.length === 8) { B[14] ||= A[6] < -.6; B[15] ||= A[6] > .6; B[12] ||= A[7] < -.6; B[13] ||= A[7] > .6; } }
  for (let i = 0; i < 17; i++) if (!B[i]) st.mute[i] = false; else if (st.mute[i]) B[i] = false;
  st.x = deadzone(A[0]); st.y = deadzone(A[1]); st.ry = g.mapping === 'standard' ? deadzone(A[3]) : 0;
}
function padRead(i) { const st = GP.st.get(i); if (!st || !st.awake) return NEUTRAL; const B = st.now, r = aOnRight(st), A = B[r ? 1 : 0], X = B[r ? 0 : 1]; return { steer: (B[15] ? 1 : 0) - (B[14] ? 1 : 0) || st.x, drift: A || B[5] || B[7], brake: X, look: st.ry > .6 || B[11] }; }
const muteHeld = () => { for (const st of GP.st.values()) for (let i = 0; i < 17; i++) if (st.now[i]) { st.mute[i] = true; st.now[i] = false; } }; // so the A that picks "Resume" is not also a hop

function pollPads(dt) {
  let list = []; try { list = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 3); } catch {}
  for (const [i, st] of GP.st) if (!list.some(g => g.index === i && g.id === st.id)) { GP.st.delete(i); padGone(i, st); }
  for (const g of list) {
    let st = GP.st.get(g.index); if (!st) { st = { i: g.index, id: g.id, now: [], was: [], mute: Array(17).fill(true), x: 0, y: 0, ry: 0, dir: null, rep: 0, awake: false, hat: false }; GP.st.set(g.index, st); GP.last ??= st; paintPads(); if (screenName !== 'title' && screenName !== 'join') note('Controller connected'); }
    st.raw = g; const was = st.was; for (let i = 0; i < 17; i++) was[i] = st.now[i]; readPad(st, g); const hit = i => st.now[i] && !was[i];
    let any = false; for (let i = 0; i < 17; i++) if (hit(i)) any = true; if (Math.abs(st.x) > .5 || Math.abs(st.y) > .5) any = true; if (any) { st.awake = true; if (GP.last !== st) { GP.last = st; paintPads(); } setInput('pad'); } if (!st.awake) continue;
    if (any && GP.lost !== null && MP && !MP.dev.includes(st.i)) { MP.dev[GP.lost] = st.i; note(`Player ${GP.lost + 1} is back`); GP.lost = null; }
    const racing = screenName === 'hud'; if (racing) {
      if (hit(8) || hit(9) || hit(16)) { if (playerOf(st.i)) { pause(); continue; } } if (hit(2) || hit(3) || hit(4) || hit(6)) { const k = playerOf(st.i); if (k) useItem(st.now[13] || st.y > .55 || st.ry > .6 ? 1 : st.now[12] || st.y < -.7 || st.ry < -.6 ? -1 : 0, k); } st.dir = null; continue; }
    // menus: A, B and Plus, then the d-pad or stick with auto-repeat
    if (hit(0) || hit(1)) { const b = hit(1); if ((screenName === 'title' || screenName === 'join') && !(st.id in SAVE.lay)) { SAVE.lay[st.id] = b; store(); } if (b === aOnRight(st)) menuDo('ok', st.i); else menuDo('back', st.i); muteHeld(); continue; }
    if (hit(9)) { menuDo('start', st.i); muteHeld(); continue; }
    const d = st.now[12] ? 'up' : st.now[13] ? 'down' : st.now[14] ? 'left' : st.now[15] ? 'right' : Math.max(Math.abs(st.x), Math.abs(st.y)) < .5 ? null : Math.abs(st.x) > Math.abs(st.y) ? st.x < 0 ? 'left' : 'right' : st.y < 0 ? 'up' : 'down';
    if (d !== st.dir) { st.dir = d; st.rep = .38; if (d) menuDo(d, st.i); } else if (d && (st.rep -= dt) <= 0) { st.rep = .13; menuDo(d, st.i); }
  }
}
function padGone(i, st) { // a flat battery should not cost anyone the race
  if (GP.last === st) GP.last = [...GP.st.values()][0] || null; paintPads(); const p = MP ? MP.dev.indexOf(i) : -1; if (screenName === 'join') { if (p >= 0) { MP.dev.splice(p, 1); paintJoin(); } return; }
  if (p >= 0) { GP.lost = p; note(`Player ${p + 1}'s controller disconnected`); } else if (!MP && inputMode === 'pad') note('Controller disconnected'); else return; pause();
}
function rumble(ms, k) { // true when a controller took it, so the phone need not buzz as well
  const L = MP ? G.players.map((p, i) => !k || p === k ? GP.st.get(MP.dev[i]) : null) : inputMode === 'pad' ? [GP.last] : []; for (const st of L) try { st?.raw.vibrationActuator?.playEffect?.('dual-rumble', { duration: clamp(ms, 20, 200), strongMagnitude: clamp(ms / 120, .2, .8), weakMagnitude: clamp(ms / 90, .2, .8) })?.catch?.(() => {}); } catch {}
  return !!MP || inputMode === 'pad';
}
let noteT; function note(m) { const e = $('note'); e.textContent = m; e.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => e.classList.remove('on'), 2800); }

// ───────── moving around menus ─────────
const HOME = { title: '#bplay', help: '#hback', opts: '#oresume', results: '#results .big:not([hidden])', join: '#jback', pick: '#dogs [aria-pressed=true]', maps: '#mapcards [aria-pressed=true]' }, BACK = { help: 'hback', opts: 'oresume', join: 'jback', pick: 'pback', maps: 'mback' }, START = { title: 'bplay', help: 'hback', opts: 'oresume', results: 'rnext', pick: 'bgo', maps: 'mgo' };
let focused = null, shownAt = 0;
const targets = () => [...document.querySelectorAll(`#${screenName} button, #${screenName} input`)].filter(e => !e.disabled && e.offsetParent !== null);
function currentFocus() { if (focused && focused.isConnected && !focused.disabled && focused.offsetParent !== null && focused.closest('.screen')?.id === screenName) return focused; return focused = HOME[screenName] ? document.querySelector(HOME[screenName]) : null; }
function paintFocus() { for (const e of document.querySelectorAll('.pf')) e.classList.remove('pf'); if (inputMode === 'touch' || inputMode === 'mouse') return; const e = currentFocus(); if (e) e.classList.add('pf'); }
function focusOn(e) { focused = e; paintFocus(); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); try { e.focus({ preventScroll: true }); } catch {} }
function step(dir) {
  const cur = currentFocus(); if (!cur) return; const up = dir === 'up', vert = up || dir === 'down', sg = up || dir === 'left' ? -1 : 1;
  if (screenName === 'help' && vert) { document.querySelector('#help .scroll').scrollBy({ top: sg * 130, behavior: 'smooth' }); return; }
  if (cur.type === 'range' && !vert) { cur.value = +cur.value + sg * cur.step; cur.dispatchEvent(new Event('input')); return; }
  const box = e => { const r = e.getBoundingClientRect(); return vert ? { a: r.top, b: r.bottom, c: r.left, d: r.right } : { a: r.left, b: r.right, c: r.top, d: r.bottom }; }, o = box(cur); let best = null, bs = 1e9;
  for (const e of targets()) { if (e === cur) continue; const r = box(e), ahead = sg * ((r.a + r.b) / 2 - (o.a + o.b) / 2); if (ahead < 6 || (sg > 0 ? r.a < o.b - 8 : r.b > o.a + 8)) continue; const gap = Math.max(0, r.c - o.d, o.c - r.d); if (!vert && gap > 0) continue; const s = ahead + gap * 2.2 + Math.abs((r.c + r.d) - (o.c + o.d)) * .08; if (s < bs) { bs = s; best = e; } }
  if (!best) return; const g = best.closest('#dogs, #mapcards, .seg'); if (g && g !== cur.closest('#dogs, #mapcards, .seg')) best = g.querySelector('[aria-pressed=true]:not([disabled])') || best; // enter a group at its current choice
  focusOn(best); if (best.getAttribute('aria-pressed') !== 'true' && best.closest('#dogs, #mapcards, #cls')) { best.click(); paintFocus(); } else AUDIO.play('tick');
}
function menuDo(what, dev) { // one action from a controller or the keyboard
  if (screenName === 'load') return; if (screenName === 'intro') { if (introT > .4 && !DIRS.includes(what)) introT = 9; return; }
  if (screenName === 'join') { if (what === 'back') $('jback').click(); else if (!DIRS.includes(what)) joinRace(dev); return; }
  if (MP && screenName === 'pick' && GP.lost === null && MP.dev[MP.turn] !== dev && !(isKeys(dev) && isKeys(MP.dev[MP.turn]))) { note(`Player ${MP.turn + 1} is choosing`); return; } // wait your turn
  if (DIRS.includes(what)) return step(what); if (screenName === 'results' && performance.now() - shownAt < 900) return; // someone was still drifting
  wakeSound(); GP.by = dev; try {
    if (what === 'back') { if (BACK[screenName]) $(BACK[screenName]).click(); }
    else if (what === 'start') $(START[screenName])?.click();
    else { const e = currentFocus(); if (!e) return; if (e.closest('#dogs')) $('bgo').click(); else if (e.closest('#mapcards')) $('mgo').click(); else if (e.closest('#cls')) focusOn($('bgo')); else if (e.type !== 'range') { e.click(); paintFocus(); } }
  } finally { GP.by = null; }
}
function wakeSound() { AUDIO.init(); if (GP.told || !(SAVE.mv || SAVE.sv)) return; setTimeout(() => { if (AUDIO.ctx && AUDIO.ctx.state !== 'running' && !GP.told && !document.hidden) { GP.told = true; note('Tap the screen once to turn on sound'); } }, 700); } // some browsers only trust a touch
function menuKey(e) { // true when a menu used the key
  if (['hud', 'intro', 'load'].includes(screenName)) return false; const what = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyE: 'ok' }[e.code], half = /^(Key|Space)/.test(e.code) ? 'keysL' : 'keysR';
  if (screenName === 'join' && what !== 'back' && (what || e.code === 'Slash')) { e.preventDefault(); if (!e.repeat) { setInput('keys'); joinRace(half); } return true; } if (!what) return false;
  e.preventDefault(); if (e.repeat && !DIRS.includes(what)) return true; setInput('keys'); menuDo(what, half); return true;
}
let lock = null; async function keepAwake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch {} } // no touches means the phone would dim mid-race

// ───────── two players: who is holding what ─────────
function toJoin() { const by = GP.by; MP = { dev: [], dog: [SAVE.dog, SAVE.dog2], turn: 0 }; GP.lost = null; show('join'); if (by !== null) joinRace(by); else paintJoin(); }
function joinRace(dev) {
  if (!MP || MP.dev.length > 1 || MP.dev.includes(dev)) return; wakeSound(); MP.dev.push(dev); AUDIO.play('got', { def: RACERS.find(r => r.id === MP.dog[MP.dev.length - 1]), isPlayer: true }); paintJoin();
  if (MP.dev.length > 1) setTimeout(() => { if (screenName === 'join' && MP && MP.dev.length > 1) { if (MP.dev.filter(isKeys).length === 1) MP.dev = MP.dev.map(d => isKeys(d) ? 'keys' : d); toPick(); } }, 800); // alone on the keyboard, you get all of it
}
function paintJoin() { for (const i of [0, 1]) { const d = MP.dev[i], e = $('j' + i); e.classList.toggle('in', d !== undefined); e.querySelector('span').textContent = d === undefined ? i && !MP.dev.length ? 'Waiting' : 'Press A to join' : d === 'keysL' ? 'WASD steers, Space drifts, E uses a treat' : d === 'keysR' ? 'Arrows steer, / drifts, Enter uses a treat' : 'Ready'; } }
function paintPads() {
  const n = GP.st.size; $('padhint').textContent = n > 1 ? 'Two controllers ready. Try 2 players!' : n ? 'Controller ready. Press A to race.' : ''; $('b2p').classList.toggle('hot', n > 1);
  $('lay').hidden = !n; if (GP.last) for (const b of $('lay').children) b.setAttribute('aria-pressed', (b.dataset.lay === '1') === aOnRight(GP.last));
}
