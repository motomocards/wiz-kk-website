(function () {
'use strict';
const R = window.Rules, { parts: PARTS, done: DONE } = window.GD_DATA, pl = window.planck;
const $ = id => document.getElementById(id);
const W = 11.24, H = 18.3, EDGE = .12, WALL = 5.48, DT = 1 / 120, TAU = Math.PI * 2;
const FONT = 'ui-rounded,"Hiragino Maru Gothic ProN","M PLUS Rounded 1c","Yu Gothic UI","Segoe UI",system-ui,sans-serif';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = u => u * u * (3 - 2 * u);
const rand = (a, b) => a + Math.random() * (b - a);
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  play: icon('M6 3.5v17a1 1 0 0 0 1.5.9l14-8.5a1 1 0 0 0 0-1.8l-14-8.5A1 1 0 0 0 6 3.5z'),
  pause: icon('M6 4h4v16H6zM14 4h4v16h-4z'),
  turn: icon('M12 4a8 8 0 1 0 7.7 10.2l-2.9-.8A5 5 0 1 1 12 7c1.4 0 2.600.6 3.500 1.500L13 11h8V3l-3.400 3.400A8 8 0 0 0 12 4z'),
  cup: icon('M7 3h10v2h4v3a5 5 0 0 1-4.500 5A5 5 0 0 1 13.500 15.800V18H17v3H7v-3h3.500v-2.200A5 5 0 0 1 7.500 13 5 5 0 0 1 3 8V5h4zm0 4.500H5.300A2.800 2.800 0 0 0 7 10.500zm10 3a2.800 2.800 0 0 0 1.700-3H17z'),
  help: icon('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.400 15.800h-2.800v-2.600h2.800zm0-4.300h-2.800c0-3 2.700-3 2.700-4.700 0-1.700-2.900-1.600-3 .4H7.500C7.700 4.300 16.200 4.400 16.200 8.700c0 2.700-2.800 2.900-2.800 4.800z'),
  note: icon('M9 4l11-2v14.500a3.500 3.500 0 1 1-2.500-3.300V7L11.500 8.200v10.300A3.500 3.500 0 1 1 9 15.200z'),
  horn: icon('M3 9v6h4l6 5V4L7 9zM15.500 8a5 5 0 0 1 0 8zM15.500 3.500v2.300a7 7 0 0 1 0 12.400v2.300a9 9 0 0 0 0-17z'),
  down: icon('M9 3h6v8h5l-8 10-8-10h5z'),
  box: icon('M8 7V5.500A2.500 2.500 0 0 1 10.500 3h3A2.500 2.500 0 0 1 16 5.500V7h4a2 2 0 0 1 2 2v3h-7v-1.500H9V12H2V9a2 2 0 0 1 2-2zm2 0h4V5.500a.5.5 0 0 0-.5-.5h-3a.5.5 0 0 0-.5.5zM2 14h7v1.500h6V14h7v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z'),
  shake: icon('M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm.500 3v11h7V6zM3 8h2v8H3zM0 10h2v4H0zM19 8h2v8h-2zM22 10h2v4h-2z'),
};

const GEAR = {
  wrench: 'M21.500 6.200a6 6 0 0 1-8 7.200L6.800 20.100a2.200 2.200 0 0 1-3.100-3.100l6.700-6.700a6 6 0 0 1 7.400-7.900L14.200 6l.8 3 3 .8z',
  crane: 'M10.800 1h2.400v7.300a2.700 2.700 0 0 1 1.100 4.200l-.7.900a4.700 4.700 0 1 1-6.300 4.500H10a2.100 2.100 0 1 0 2.100-2.100h-1.400v-3.100l1.800-2.200-.6-.5h-1.100z',
  box: 'M12 1.500l9.500 4.700v11.600L12 22.500l-9.500-4.700V6.200zm0 2.700L6.500 6.900 12 9.600l5.500-2.700zM4.700 8.600v7.800l6.200 3.100v-7.800zm14.600 0l-6.200 3.100v7.800l6.200-3.100z',
  weld: 'M14.500 1L4 13.500h6.500L8.500 23 20 9.800h-7z' };
const SND = { wrench: 'Ratchet', crane: 'Lift', box: 'Case', weld: 'Arc' };

// ---- 画像 ----
const img = {};
const names = [...PARTS.map((_, i) => 'p' + i), 'b0', 'b1', 'b2'];
const haloCache = {};
function halo(k, assisted) {
  const key = k + (assisted ? 'a' : 'd');
  if (haloCache[key]) return haloCache[key];
  const p = PARTS[k], q = 80, pad = 26, w = p.w * q, h = p.h * q, ink = assisted ? '#ffbf28' : '#19f4ff';
  const mk = (a, b) => Object.assign(document.createElement('canvas'), { width: Math.ceil(a), height: Math.ceil(b) });
  const tint = mk(w, h), t = tint.getContext('2d');
  t.drawImage(img['p' + k], 0, 0, w, h); t.globalCompositeOperation = 'source-in'; t.fillStyle = ink; t.fillRect(0, 0, w, h);
  const c = mk(w + 2 * pad, h + 2 * pad), g = c.getContext('2d');
  g.shadowColor = ink; g.shadowBlur = 16; for (let i = 0; i < 3; i++) g.drawImage(tint, pad, pad);
  g.shadowBlur = 0;
  for (let i = 0; i < 16; i++) g.drawImage(tint, pad + 6 * Math.cos(i * TAU / 16), pad + 6 * Math.sin(i * TAU / 16));
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .79; g.drawImage(tint, pad, pad);
  return haloCache[key] = { c, w: c.width / q, h: c.height / q };
}
const rays = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), g = c.getContext('2d');
  g.translate(512, 512);
  const glow = (rgb, o) => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 510); [[0, o], [.46, o * .72], [1, 0]].forEach(([s, a]) => r.addColorStop(s, `rgba(${rgb},${a})`)); g.fillStyle = r; };
  glow('255,107,13', .84); g.fillRect(-512, -512, 1024, 1024);
  glow('255,235,118', 1); g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16, P = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    for (const [u, v] of [[-46, 46], [64, 72]]) { g.moveTo(0, 0); g.lineTo(...P(520, u)); g.lineTo(...P(520, v)); g.closePath(); }
  }
  g.fill(); return c;
})();

// ---- パーツの形 ----
const SIZE = [1.28, 1.34];
const FORM = SIZE.map(s => PARTS.map(p => ({
  s, shapes: p.shapes.map(q => q[2] ? [q[0] * s, q[1] * s, q[2] * s] : [q[0] * s, q[1] * s, 0, q[3] * s, q[4] * s, q[5]]),
  hull: p.hull.map(([x, y]) => [x * s, y * s]), radius: Math.max(...p.hull.map(([x, y]) => Math.hypot(x, y))) * s, w: p.w * s, h: p.h * s })));

// ---- 状態 ----
let data = {}, T = TEXT.ja, g = null, world = null;
let mode = 'title', dialog = null;
const holds = new Set();   // 'system' YouTubeの一時停止、'ad' 広告の表示中
let fx = [], timers = [], asm = null, press = null, inspect = null, lastBoard = null, aim = null;
let acc = 0, tickAcc = 0, clock = 0, spin = 0;
const pointers = new Map();
const monitor = new R.FillMonitor();
const motion = { old: new Map(), pairs: new Set() };
const after = (t, f) => timers.push({ t, f });
const level = () => R.levelFor(g.bikes);
const limitY = () => H - 4.22 - (level() >= 4 ? (level() === 6 ? 1.2 : .7) : 0);
const bigNow = () => level() >= 2 ? 1 : 0;
const ghostY = k => H - Math.max(2.13, FORM[bigNow()][k].radius + .04);
const paired = () => g.shop.reserved == null && R.doubleDrop(g.shift, level());
const newExtras = () => ({ continued: false, shake: false, power: false });
const ready = () => g && !g.over && mode === 'play' && !dialog && !aim && !asm && !g.busy && !inspect && g.ghost && g.wait === 0;

function makeWorld() {
  world = new pl.World({ gravity: { x: 0, y: -17 } });
  const st = world.createBody();
  for (const [w, h, x, y] of [[6, .2, 0, -.2], [.2, 40, -5.7, 10], [.2, 40, 5.7, 10]])
    st.createFixture({ shape: new pl.Box(w, h, { x, y }, 0), friction: .5, restitution: .5 });
  // iOS版の物理は、摩擦と反発を掛け算で合わせる。
  world.on('pre-solve', c => {
    const a = c.getFixtureA(), b = c.getFixtureB();
    c.setFriction(a.getFriction() * b.getFriction()); c.setRestitution(a.getRestitution() * b.getRestitution());
  });
}
function addBody(kind, big, x, y, a, v) {
  const f = FORM[big][kind], tire = R.tire(kind), m = PARTS[kind].mass;
  const body = world.createBody({ type: 'dynamic', position: { x, y }, angle: a, angularDamping: tire ? 1.1 : .545, linearDamping: .105,
    linearVelocity: v ? { x: v[0], y: v[1] } : { x: 0, y: 0 }, angularVelocity: v ? v[2] : 0 });
  for (const q of f.shapes)
    body.createFixture({ shape: q[2] ? new pl.Circle({ x: q[0], y: q[1] }, q[2]) : new pl.Box(q[3], q[4], { x: q[0], y: q[1] }, q[5]), density: 1, friction: tire ? .85 : .52, restitution: tire ? .29 : .09 });
  body.setMassData({ mass: m, center: { x: 0, y: 0 }, I: tire ? .4 * m * f.radius ** 2 : m / 12 * (f.w ** 2 + f.h ** 2) });
  const part = { kind, big, body }; g.parts.push(part); return part;
}
const pose = p => { const t = p.body.getPosition(); return { x: t.x, y: t.y, a: p.body.getAngle() }; };
const wake = () => g.parts.forEach(p => p.body.setAwake(true));
function removeParts(list) { for (const p of list) world.destroyBody(p.body); g.parts = g.parts.filter(p => !list.includes(p)); g.links = g.links.filter(l => !l.some(p => list.includes(p))); }

// ---- 進行 ----
function newGame() {
  makeWorld();
  g = { parts: [], links: [], shop: R.newShop(), extras: newExtras(), bag: [], kind: 0, next: 0, ghost: null, score: 0, bikes: 0, combo: 0, peak: 0, wait: 0, shakes: 2, shift: R.newShift(), busy: false, over: false, cool: false, need: '', notice: '', noticeT: 0, toast: '', saveT: 0 };
  clearRun(); g.next = R.draw(g.bag); spawn(); openGame(); checkpoint();
}
function clearRun() { endAim(); fx = []; timers = []; asm = null; press = null; inspect = null; lastBoard = null; pointers.clear(); monitor.clear(); motion.old.clear(); motion.pairs.clear(); acc = tickAcc = 0; }
function openGame() {
  mode = 'play'; $('title').hidden = true; $('game').hidden = false;
  $('hint').style.opacity = g.parts.length ? 0 : 1; layout(); refresh(); showNeed([]);
}
function spawn() {
  g.kind = g.next; g.next = g.shop.reserved ?? R.nextDelivery(g, level()); g.shop.reserved = null;
  g.ghost = { x: 0, a: 0 }; g.pop = clock; slide(0); refresh();
}
function slide(dx) {
  const f = FORM[bigNow()][g.kind], c = Math.cos(g.ghost.a), s = Math.sin(g.ghost.a);
  let lo = 0, hi = 0;
  for (const [x, y] of f.hull) { const v = x * c - y * s; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (const q of f.shapes) { const p = R.placed(q, 0, 0, c, s), e = R.extent(p, 1, 0); lo = Math.min(lo, p.x - e); hi = Math.max(hi, p.x + e); }
  g.ghost.x = clamp(g.ghost.x + dx, -WALL - lo, WALL - hi);
}
function rotate(a) { if (ready()) { g.ghost.a += a; slide(0); } }
function drop() {
  if (!ready()) return;
  $('hint').style.opacity = 0;
  const two = paired(), b = bigNow();
  slide(0); addBody(g.kind, b, g.ghost.x, ghostY(g.kind), g.ghost.a);
  if (two) {
    const r = FORM[b][g.next].radius;
    addBody(g.next, b, (g.ghost.x > 0 ? -1 : 1) * (5.43 - r), ghostY(g.next), 0);
    g.next = R.nextDelivery(g, level());
  }
  const n = two ? 2 : 1;
  R.countDrop(g.shift, n); g.ghost = null; g.combo = 0; g.wait = 14;
  const before = g.shop.power; let bonus = false;
  for (let i = 0; i < n; i++) if (R.shopDrop(g.shop, R.rnd(100))) bonus = true;
  g.score += 10 * mult() * n; refresh(); if (bonus) reward(g.shop.power - before); checkpoint();
}
const mult = () => g.shift.fever > 0 ? 2 : 1;
function notice(t, ticks = 24) { g.notice = t; g.noticeT = ticks; }
function award(count, id) {
  g.combo++; if (g.combo >= 2) g.peak = Math.max(g.peak, g.combo);
  if (g.combo === 3 && g.shift.fever === 0) { g.shift.fever = 150; g.shift.focus = id < 22 ? R.model(id) : R.rnd(3); g.toast = T.fever; }
  if (R.checkJob(g.shift, count === 3 ? null : R.model(id), count === 3 && R.tire(id), g.combo)) { g.score += 2000; R.charge(g.shop, 5); notice(T.orderDone, 33); }
  const n = R.points(count, g.combo) * mult(); g.score += n; return n;
}
function shake() {
  if (ADS && g && g.shakes === 0) return claimShake();
  if (!g || mode !== 'play' || dialog || aim || asm || g.busy || g.over || g.cool || !g.parts.length || g.shakes < 1) return;
  g.shakes--; g.score = Math.max(0, g.score - 100); endInspect(); g.cool = true; monitor.clear();
  for (const p of g.parts) {
    const v = p.body.getLinearVelocity(); p.body.setAwake(true);
    p.body.setLinearVelocity({ x: rand(2.1, 4.5) * (Math.random() < .5 ? -1 : 1), y: clamp(v.y + rand(3.6, 5.7), -6, 5.8) });
    p.body.setAngularVelocity(rand(-3.8, 3.8));
  }
  Sound.hit(false, 20); after(.7, () => { g.cool = false; refresh(); }); refresh(); checkpoint();
}

function tick() {
  clock += .1;
  tickShift();
  if (g.wait > 0) g.wait--;
  const list = g.parts, n = list.length, contacts = list.map(() => []), info = [];
  const grounded = new Set(), high = new Map(), near = new Set(), lim = limitY(), pairs = new Set(), moves = new Map();
  const peak = [0, 0];
  const speedOf = p => Math.max(moves.get(p)?.v || 0, (motion.old.get(p)?.v || 0) * .85);
  const hit = (key, ps, rubber) => { pairs.add(key); if (!motion.pairs.has(key)) { const v = Math.max(...ps.map(speedOf)); if (v > .7) peak[rubber ? 1 : 0] = Math.max(peak[rubber ? 1 : 0], v); } };
  list.forEach((p, i) => {
    p.id ||= ++spin;
    const q = pose(p), c = Math.cos(q.a), s = Math.sin(q.a), f = FORM[p.big][p.kind];
    const boxes = f.shapes.map(sh => R.placed(sh, q.x, q.y, c, s)), o = motion.old.get(p);
    moves.set(p, { x: q.x, y: q.y, c, s, v: o ? (Math.hypot(q.x - o.x, q.y - o.y) + Math.hypot(c - o.c, s - o.s) * .7) / .1 : 0 });
    const floor = boxes.some(b => b.y - R.extent(b, 0, 1) <= .075);
    if (floor) grounded.add(i);
    if (floor || boxes.some(b => Math.abs(b.x) + R.extent(b, 1, 0) >= 5.43)) hit(p.id + '', [p], R.tire(p.kind));
    if (q.y + f.radius >= lim - .85) {
      const top = q.y + Math.max(...f.hull.map(([x, y]) => x * s + y * c));
      if (top >= lim - .85) near.add(i);
      if (top >= lim) high.set(p, top);
    }
    info.forEach((b, j) => {
      const o2 = list[j];
      if (Math.hypot(q.x - b.q.x, q.y - b.q.y) > f.radius + FORM[o2.big][o2.kind].radius + .2) return;
      if (!boxes.some(u => b.boxes.some(v => R.touches(u, v)))) return;
      hit(o2.id + '-' + p.id, [p, o2], R.tire(p.kind) || R.tire(o2.kind));
      contacts[i].push(j); contacts[j].push(i);
    });
    info.push({ q, boxes });
  });
  motion.old = moves; motion.pairs = pairs;
  if (peak[0]) Sound.hit(false, peak[0]);
  if (peak[1]) Sound.hit(true, peak[1]);

  const kinds = list.map(p => p.kind);
  const broken = list.filter((p, i) => p.kind === 25 && contacts[i].some(j => [3, 8, 17].includes(kinds[j]) && info[j].q.y > info[i].q.y + .3));
  if (broken.length) { discard(broken); checkpoint(); return; }
  const physical = contacts.map(c => c.slice());
  for (const [a, b] of g.links) { const i = list.indexOf(a), j = list.indexOf(b); contacts[i].push(j); contacts[j].push(i); }
  const match = R.bestMatch(kinds, contacts, g.bikes);
  if (match.complete) {
    endInspect(); lastBoard = null;
    const used = match.indices.map(i => list[i]), id = used[0].kind;
    const drums = [...new Set(match.indices.flatMap(i => physical[i]))].filter(i => kinds[i] === 22).map(i => list[i]);
    if (drums.length) discard(drums);
    const old = level(); g.bikes++;
    if (level() !== old) { g.toast = T.levelUp(level(), T.periods[level() - 1]); if (g.ghost) slide(0); }
    R.charge(g.shop, g.combo >= 1 ? 2 : 1);
    const earned = award(used.length, id);
    monitor.clear(); assemble(used, match.assisted, earned); refresh(); checkpoint(); return;
  }
  const three = R.triple(kinds, contacts);
  if (three) { clearTriple(three.map(i => list[i])); return; }

  const todo = [...grounded];
  while (todo.length) for (const j of physical[todo.pop()]) if (!grounded.has(j)) { grounded.add(j); todo.push(j); }
  g.warn = [...near].some(i => grounded.has(i));
  lastBoard = { list: list.slice(), kinds, contacts };
  if (inspect) showLinks(); else showNeed(match.indices.map(i => kinds[i]), match.assisted);
  const moving = new Set([...high.keys()].filter(p => { const v = p.body.getLinearVelocity(); return v.x ** 2 + v.y ** 2 > .09 || Math.abs(p.body.getAngularVelocity()) > .5; }));
  if (monitor.check(high, new Set([...grounded].map(i => list[i])), moving, clock)) return gameOver();
  if (g.wait === 0 && !g.ghost && !high.size) spawn();
  if (++g.saveT >= 30) { g.saveT = 0; checkpoint(); }
}
function tickShift() {
  const s = g.shift;
  if (g.toast) { toast(g.toast, s.fever > 0 ? '#5cffe7' : '#ffce53'); g.toast = ''; }
  if (s.fever > 0) s.fever--;
  if (g.noticeT > 0) g.noticeT--;
  if (g.wait === 0 && g.ghost) {
    if (s.job && (s.remaining === 0 || s.usedTool)) { R.endJob(s); notice(T.orderEnd, 14); }
    else if (!s.job && s.cooldown === 0) {
      const job = s.deliveries === 0 ? 'clean' : R.pick(level() < 3 ? R.JOBS.slice(0, 6) : R.JOBS);
      R.startJob(s, job); notice(T.orderNew(T.jobs[job]), 19);
    }
  }
  Sound.track(s.fever > 0 ? 'Fever' : 'Run'); refreshShift();
}
function gameOver() {
  endInspect(); g.warn = false; g.shift.fever = 0; g.over = true;
  const row = { score: g.score, bikes: g.bikes, peak: g.peak };
  if (g.extras.continued) row.cont = true; else { data.ads.games++; data.ads.since++; }
  data.scores ||= []; g.rank = R.insertScore(data.scores, row);
  data.run = null; Platform.save(data); Platform.score(data.scores[0].score);   // YouTubeの決まりで、セーブ内のベストと同じ値を送る
  Sound.play('Spill', .59); Sound.track('Result'); refresh(); showOver();
}
function discard(list) {
  endInspect(); lastBoard = null;
  for (const p of list) { const q = pose(p); flash(q.x, q.y); }
  removeParts(list); Sound.play('Ratchet', .58); wake(); monitor.clear();
}

// ---- 工具箱 ----
const linked = (a, b) => g.links.some(l => l.includes(a) && l.includes(b));
function reward(n) {
  Sound.play('Bonus', .58);
  fx.push({ t: 0, d: 1.13, top: 1, draw(c, t) { const z = calm.matches ? 1 : spring(t / .52); c.globalAlpha = clamp((1.13 - t) / .28, 0, 1); pill(c, `${T.tools}  +${n}`, view.w / 2, view.h * .41 * z, 22 * view.u, '#b12b19', '#ffdb57', view.w * .8); } });
}
function openTools() {
  if (!ready()) return;
  const s = g.shop, held = s.reserved != null, any = g.parts.length > 0;
  const pair = [0, 1, 2].some(m => g.parts.filter(p => R.model(p.kind) === m).length > 1);
  const why = { wrench: any ? '' : T.needPart, crane: held ? T.needHand : any ? '' : T.needPart, box: held ? T.needHand : '', weld: pair ? '' : T.needPair };
  open(`<h2>${T.tools} &nbsp; ${s.power} / 5</h2><p>${T.toolInfo(10 - s.drops)}</p>`, [
    ...Object.keys(R.TOOLS).map(t => ({ cls: 'tool', off: !!why[t] || s.power < R.TOOLS[t], f: () => t === 'box' ? pickBike() : startAim(t),
      html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GEAR[t]}"/></svg>${T.tool[t][0]}<em aria-label="${T.power(R.TOOLS[t])}">${'●'.repeat(R.TOOLS[t])}</em><small>${why[t] || T.tool[t][1]}</small>` })),
    ...(ADS && !g.extras.power && s.power < 5 ? [{ cls: 'ad', html: `${I.play}${T.watchPower}<small>${T.oncePer}</small>`, f: claimPower }] : []),
    key(T.cancel, shut)], shut, 'tools');
}
function pickBike() {
  open(`<h2>${T.pickBike}</h2>`, [...[0, 1, 2].map(m => ({ cls: 'tool', f: () => pickPart(m), html: `<img src="img/b${m}.webp" alt="">${T.bikes[m]}` })), key(T.cancel, shut)], shut, 'tools');
}
function pickPart(m) {
  open(`<h2>${T.bikes[m]}</h2><div class="picks"></div>`, [...[...new Set(R.recipes[m])].map(k => ({ cls: 'tool', into: '.picks', html: `<img src="img/p${k}.webp" alt="">${T.parts[k]}`,
    f: () => { shut(); insertHand(k); useTool('box', 0, H / 2); } })), key(T.cancel, shut)], shut, 'tools');
}
function insertHand(k) {
  g.shop.reserved = g.next; g.next = g.kind; g.kind = k; g.ghost = { x: 0, a: 0 }; slide(0); $('hint').style.opacity = 0;
}
function startAim(tool) { shut(); aim = { tool, first: null }; aimText(T.tool[tool][1]); aimView(true); refresh(); }
function aimText(t) { $('aim').textContent = t; }
function aimView(v) { $('aim').hidden = !v; $('stop').hidden = !v; for (const i of ['shake', 'box', 'turn', 'fall']) $(i).hidden = v; }
function endAim() { if (aim) { aim = null; aimView(false); if (g) refresh(); } }
function aimAt(x, y) {
  const p = partAt(x, y); if (!p) return aimText(T.tapPart);
  const { tool, first } = aim, m = R.model(p.kind), q = pose(p);
  if (tool === 'weld') {
    if (p.kind >= 22) return aimText(T.tapBike);
    if (!first) {
      if (!g.parts.some(o => o !== p && R.model(o.kind) === m && !linked(o, p))) return aimText(T.noWeld);
      aim.first = p; aimText(T.tapPair(T.bikes[m])); return stamp('weld', x, y);
    }
    if (p === first || R.model(first.kind) !== m || linked(p, first)) return aimText(T.tapOther);
    g.links.push([first, p]); flash(x, y);
  } else {
    fly(p, q, tool === 'crane'); removeParts([p]);
    if (tool === 'crane') insertHand(p.kind);
    wake();
  }
  useTool(tool, x, y);
}
function useTool(tool, x, y) {
  if (g.shift.job === 'clean') g.shift.usedTool = true;
  g.shop.power -= R.TOOLS[tool]; lastBoard = null; monitor.clear(); endAim(); refresh(); checkpoint();
  Sound.play(SND[tool], .58); if (tool !== 'crane' || calm.matches) stamp(tool, x, y);
}
function stamp(tool, x, y) {
  const path = new Path2D(GEAR[tool]);
  fx.push({ t: 0, d: .74, top: 1, draw(c, t) {
    const s = 58 * view.u, up = calm.matches ? 0 : 28 * ease(Math.min(1, t / .33)) + 35 * clamp((t - .38) / .36, 0, 1);
    c.globalAlpha = clamp((.74 - t) / .36, 0, 1); c.translate(clamp(X(x), s / 2, view.w - s / 2), Math.min(view.h - s / 2, Y(y)) - up * view.u);
    if (tool === 'wrench' && !calm.matches) c.rotate(TAU * Math.min(1, t / .51));
    c.scale(s / 24, s / 24); c.translate(-12, -12); c.lineJoin = 'round'; c.lineWidth = 2.6; c.strokeStyle = '#10263b'; c.stroke(path); c.fillStyle = tool === 'weld' ? '#7df3ff' : '#ffda54'; c.fill(path, 'evenodd');
  } });
}
function fly(p, q, crane) {
  if (calm.matches) return;
  const f = FORM[p.big][p.kind], hook = new Path2D(GEAR.crane);
  fx.push({ t: 0, d: crane ? .59 : .46, draw(c, t) {
    if (!crane) { const u = ease(t / .46), z = 1 - .94 * u; c.globalAlpha = 1 - u; return sprite(c, 'p' + p.kind, q.x, q.y, q.a - TAU * t / .47, f.w * z, f.h * z); }
    const down = Math.min(1, t / .17), v = clamp((t - .18) / .41, 0, 1), y = q.y + (H + 2 - q.y) * v * v, end = Y(y) * down, s = 34 * view.u;
    sprite(c, 'p' + p.kind, q.x, y, q.a, f.w, f.h);
    c.strokeStyle = '#fff'; c.lineWidth = 5.5 * view.u; c.beginPath(); c.moveTo(X(q.x), 0); c.lineTo(X(q.x), Math.max(0, end - s * .6)); c.stroke(); c.strokeStyle = '#25344a'; c.lineWidth = 4 * view.u; c.stroke();
    c.translate(X(q.x) - s / 2, end - s * .75); c.scale(s / 24, s / 24); c.lineWidth = 2.4; c.strokeStyle = '#10263b'; c.stroke(hook); c.fillStyle = '#ffda54'; c.fill(hook);
  } });
}
function drawLinks(c) {
  if (!g.links.length) return; const u = view.u;
  c.save(); c.strokeStyle = '#66faff'; c.lineWidth = 3.4 * u; c.lineCap = 'round'; c.setLineDash([6 * u, 6 * u]); c.shadowColor = '#0030ff'; c.shadowBlur = 5 * u;
  for (const [a, b] of g.links) { const p = pose(a), q = pose(b); c.beginPath(); c.moveTo(X(p.x), Y(p.y)); c.lineTo(X(q.x), Y(q.y)); c.stroke(); }
  c.restore();
}

// ---- 広告と特典 ----
const ADS = Platform.ads !== false;   // 体験版では広告と特典を出さない
let adBusy = false, lastAd = -Infinity;
function hold(why, on) {
  if (on) holds.add(why); else holds.delete(why);
  const stop = holds.size > 0;
  run(!stop); Sound.halt(stop); document.getAnimations?.().forEach(a => stop ? a.pause() : a.play());
}
async function showAd(ask) {
  if (adBusy) return null;
  adBusy = true; if (g && !g.over) checkpoint(); hold('ad', true);
  try { return await ask(); } finally { adBusy = false; hold('ad', false); }
}
async function claim(id, give, back) {
  const game = g, result = await showAd(() => Platform.rewarded(id));
  if (game !== g || !result) return;
  if (result === 'granted') give();
  else if (result === 'unavailable') open(`<h2>${T.adFail}</h2><p>${T.adFailNote}</p>`, [key(T.ok, back || shut, 1)], back || shut);
}
function claimShake() {
  if (mode !== 'play' || dialog || aim || asm || g.busy || g.over || g.cool || g.extras.shake || !g.parts.length) return;
  monitor.clear();
  claim('shake-plus-1', () => { g.extras.shake = true; g.shakes = Math.min(2, g.shakes + 1); notice(T.shakeAdded, 16); refresh(); checkpoint(); });
}
function claimPower() {
  const back = () => { shut(); openTools(); };
  claim('tool-power-plus-2', () => { if (g.extras.power) return; g.extras.power = true; R.charge(g.shop, 2); refresh(); checkpoint(); Sound.play('Bonus', .58); back(); }, back);
}
function claimContinue() {
  claim('continue-game', () => {
    if (!g.over || g.extras.continued) return;
    shut(); g.extras.continued = true; g.over = false; g.rank = null;
    discard(R.toClear(g.parts.map(p => pose(p).y), limitY()).map(i => g.parts[i]));
    g.wait = Math.max(g.wait, 4); notice(T.contStart); refresh(); checkpoint();
  }, showOver);
}
// 結果画面から次へ進むとき。条件がそろわなければ、何も出さずに進む。
async function leaveResult(next) {
  if (adBusy) return;
  const e = g.extras, now = performance.now() / 1000;
  if (ADS && R.adDue(data.ads, e.continued || e.shake || e.power, now - lastAd)) {
    lastAd = now;
    if (await showAd(() => Platform.interstitial())) { data.ads.since = 0; Platform.save(data); }
  }
  next();
}

// ---- 完成の演出 ----
const SPOT = { 0: [-1.5, .76, 0, 0, 2.18, 2.45, 0], 2: [-1.63, -2.14, .85, -.06, 1.47, 1.38, .52], 3: [-.13, -1.88, .19, 0, 1.16, 1.23, .18], 4: [1.05, -.75, .58, 0, 1.42, 1.93, .42],
  5: [2.62, -.93, .18, .32, .85, 1.22, .1], 6: [-1.12, .5, 0, 0, 2.21, 2.39, 0], 7: [.43, .74, .4, 0, 1.19, 1.14, .42], 8: [-.1, -1.06, .24, 0, 1.19, 1.27, .18],
  10: [2.42, .12, .2, .22, 1.35, 1.78, .1], 11: [-1.35, -1.81, .73, 0, 1.94, 1.58, .52], 12: [-3.03, -.39, -.19, 0, 1.48, 1.43, .38], 13: [2.68, -.76, -.19, 0, 1.38, 1.54, .46],
  14: [-3.29, -1.92, -.53, 0, 1.35, 1.35, .24], 15: [3.16, -1.79, -.53, 0, 1.35, 1.35, .32], 16: [-1.45, .06, 0, 0, 1.84, 2.07, 0], 17: [-.97, -1.44, .24, 0, 1.33, 1.31, .18],
  18: [-3.28, -.99, -.19, -.19, 1.26, 1.49, .36], 19: [2.59, -.99, -.19, .3, 1.21, 1.27, .38], 20: [-.23, .46, .4, .1, .88, .96, .42], 21: [1.93, -.32, .23, 0, 1.06, 1.15, .1] };
const REAR = { 1: [-2.72, -1.91, -.53, 0, 1.73, 1.73, .24], 9: [-2.97, -1.85, -.53, 0, 1.55, 1.55, .24] };
const FRONT = { 1: [3.04, -2.05, -.53, 0, 1.73, 1.73, .32], 9: [3.11, -1.85, -.53, 0, 1.55, 1.55, .32] };
function assemble(list, assisted, earned) {
  const bike = R.model(list[0].kind), name = T.bikes[bike];
  const wheels = list.filter(p => R.tire(p.kind)).sort((a, b) => pose(a).x - pose(b).x);
  const items = list.map(p => {
    const q = pose(p), to = p.kind === 1 || p.kind === 9 ? (p === wheels[0] ? REAR : FRONT)[p.kind] : SPOT[p.kind];
    let d = (to[3] - q.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    return { p, q, to, d };
  }).sort((a, b) => a.to[2] - b.to[2]);
  removeParts(list); g.busy = true; g.warn = false;
  asm = { t: 0, bike, items };
  g.need = assisted ? T.assistBuild(name) : T.building(name);
  after(1.1, () => {
    Sound.complete(); if (g.combo >= 2) celebrate(g.combo);
    g.need = T.done(name, g.combo); refresh();
    for (const x of [-2.92, 3.08]) burst(x, H / 2 - 1.86, list.length);
    label(`+${earned.toLocaleString('en')} PT`, 0, H / 2 + 5.2, '#56ffde', 1.5);
  });
  after(3.01, () => { asm = null; resumePlay(); });
}
function resumePlay() { g.busy = false; wake(); if (!g.ghost) g.wait = 4; refresh(); }
function clearTriple(list) {
  endInspect(); lastBoard = null; monitor.clear(); g.busy = true;
  const id = list[0].kind, qs = list.map(pose), big = list[0].big;
  const cx = qs.reduce((s, q) => s + q.x, 0) / 3, cy = qs.reduce((s, q) => s + q.y, 0) / 3;
  removeParts(list);
  for (const q of qs) fx.push({ t: 0, d: .41, draw(c, t) {
    const u = t / .41, a = Math.min(1, u / .36), b = ease(clamp((u - .36) / .64, 0, 1)), z = (1 + .2 * a) * (1 - b) + .12 * b;
    c.globalAlpha = 1 - b; c.shadowColor = '#00ffed'; c.shadowBlur = 9 * view.u;
    sprite(c, 'p' + id, q.x + (cx - q.x) * b, q.y + (cy - q.y) * b, q.a * (1 - b), FORM[big][id].w * z, FORM[big][id].h * z);
  } });
  const earned = award(3, id); g.need = T.triple(T.bikes[R.model(id)], T.parts[id]);
  refresh(); checkpoint(); Sound.play('Triple', .58);
  label(`TRIPLE!  +${earned.toLocaleString('en')} PT`, clamp(cx, -2.6, 2.6), Math.min(H - 2, cy + 1.1), '#56ffde', g.combo >= 2 ? 1.75 : .83, .18);
  after(.32, () => { flash(cx, cy); if (g.combo >= 2) celebrate(g.combo); });
  after(g.combo >= 2 ? 1.93 : 1.01, resumePlay);
}
function flash(x, y) { fx.push({ t: 0, d: .35, draw(c, t) { const u = t / .35, r = (.4 + u * 1.9) * view.s; c.globalAlpha = 1 - u; c.lineWidth = 5 * view.u * (1 - u) + 1; c.strokeStyle = '#fff4be'; c.beginPath(); c.arc(X(x), Y(y), r, 0, TAU); c.stroke(); } }); }
function burst(x, y, count) {
  const lv = Math.min(g.combo - 1, 3);
  const puff = (dx, dy, size, rgb, d, grow, al) => fx.push({ t: 0, d, draw(c, t) {
    const u = t / d, r = size / 2 * view.u * (.25 + (grow - .25) * u), px = X(x) + dx * u * view.u, py = Y(y) - dy * u * view.u;
    const a = al * (u < .08 ? u / .08 : u < .46 ? 1 - .2 * (u - .08) / .38 : .8 * (1 - (u - .46) / .54));
    const gr = c.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.45, `rgba(${rgb},${a * .48})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = gr; c.fillRect(px - r, py - r, 2 * r, 2 * r);
  } });
  for (let i = 0; i < 4; i++) puff(rand(-30, 30), rand(26, 65), rand(36, 58), '191,201,210', rand(.43, .68), 1.65, .31);
  puff(0, 1, 92, '255,150,40', .19, 1.3, .9);
  for (let i = 0, n = Math.min(15 + lv * 5, 150 / count); i < n; i++) {
    const a = rand(0, TAU), r = rand(35, 80) * (1 + lv * .18), dx = Math.cos(a) * r, dy = Math.sin(a) * r - 21, w = rand(7, 16), d = rand(.24, .46), col = ['#ff7720', '#ffbc39', '#fff4be'][i % 3];
    fx.push({ t: 0, d, draw(c, t) {
      const u = t / d, at = v => [X(x) + dx * v * view.u, Y(y) + (dy * v + 45 * v * v) * view.u], p = at(u), q = at(Math.max(0, u - .12));
      c.globalAlpha = 1 - u * .6; c.strokeStyle = col; c.lineWidth = 2.4 * view.u; c.lineCap = 'round'; c.beginPath(); c.moveTo(...q); c.lineTo(p[0] + .1, p[1]); c.stroke();
    } });
  }
}
const spring = u => 1 - Math.exp(-6 * u) * Math.cos(9 * u);
function celebrate(n) {
  Sound.play('Combo', .78, 1 + Math.min(6, n - 2) * .06);
  fx.push({ t: 0, d: 1.6, top: 1, draw(c, t) {
    const z = calm.matches ? 1 : .1 + .9 * spring(t / .4), up = calm.matches ? 0 : ease(clamp((t - .5) / .32, 0, 1)) * view.w * .44;
    c.globalAlpha = Math.min(1, t / .1) * clamp((1.6 - t) / .22, 0, 1);
    c.translate(view.w / 2, view.h / 2 - up); c.rotate(calm.matches ? 0 : -.12); c.scale(z, z);
    c.font = `italic 900 ${view.w * .2}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const s = `${n} combo`;
    for (const [w, ink, o] of [[.19, '#111835', 5], [.13, '#fff', 0], [.06, '#261a44', 0]]) { c.lineWidth = view.w * .2 * w * 1.5; c.strokeStyle = ink; c.strokeText(s, 0, o * view.u); }
    c.fillStyle = '#ffce21'; c.fillText(s, 0, 0);
  } });
}
function pill(c, s, x, y, size, bg, ink, maxW) {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = Math.min(maxW, c.measureText(s).width + size * 1.5), h = size * 2;
  c.fillStyle = bg; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, size * .7); c.fill(); c.fillStyle = ink; c.fillText(s, x, y + size * .04, w - size * .8);
}
function label(s, x, y, bg, d, delay = 0) { fx.push({ t: -delay, d: d + .18, top: 1, draw(c, t) { const z = calm.matches ? 1 : spring(t / .27); c.globalAlpha = Math.min(1, t / .1) * clamp((d + .18 - t) / .18, 0, 1); c.translate(X(x), Y(y) - 12 * view.u * z); c.rotate(calm.matches ? 0 : -.06 * z); pill(c, s, 0, 0, 20 * view.u, bg, '#152444', view.w * .9); } }); }
function toast(s, bg) { fx.push({ t: 0, d: 1.42, top: 1, draw(c, t) { c.globalAlpha = clamp((1.42 - t) / .32, 0, 1); pill(c, s, view.w / 2, view.h * .37, 20 * view.u, bg, '#15253d', view.w * .92); } }); }

// ---- 長押しでつながりを見る ----
function partAt(x, y) {
  let best = W / view.cssW * 9, found = null;
  for (const p of g.parts) { const q = pose(p), c = Math.cos(q.a), s = Math.sin(q.a); for (const sh of FORM[p.big][p.kind].shapes) { const d = R.distance(R.placed(sh, q.x, q.y, c, s), x, y); if (d < best) { best = d; found = p; } } }
  return found;
}
function showLinks() {
  const b = lastBoard, i = b ? b.list.indexOf(inspect.part) : -1;
  if (i < 0) return;
  if (b.kinds[i] >= 22) { inspect.glow = new Map([[inspect.part, false]]); return showNeed([b.kinds[i]]); }
  const m = R.bestMatch(b.kinds, b.contacts, g.bikes, i), direct = new Set(m.direct);
  inspect.glow = new Map(m.members.map(j => [b.list[j], !direct.has(j)])); inspect.assist = m.assisted;
  showNeed(m.indices.map(j => b.kinds[j]), m.assisted);
}
function endInspect() { inspect = null; }

// ---- 表示 ----
const view = { w: 0, h: 0, s: 1, u: 1, cssW: 1 };
const X = x => (x + W / 2) * view.s, Y = y => (H - EDGE - y) * view.s;
const cv = $('cv'), ctx = cv.getContext('2d');
// iPhoneのSafariは、バーの出入りで見える範囲がずれたり、少し拡大されたままになることがある。
// 拡大中でも、実際に見えている範囲（visualViewport）を測って、その中にぴったり収める。
const seen = { left: 0, top: 0, width: 0, height: 0 };
function measure() {
  const v = window.visualViewport;
  if (scrollY || scrollX) scrollTo(0, 0);
  const now = v ? { left: v.offsetLeft, top: v.offsetTop, width: v.width, height: v.height } : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  if (!(now.width > 0 && now.height > 0) || Object.keys(now).every(k => Math.abs(now[k] - seen[k]) < .5)) return false;
  Object.assign(seen, now);
  const css = document.documentElement.style;
  for (const [k, n] of [['--vl', now.left], ['--vt', now.top], ['--vw', now.width], ['--vh', now.height]]) css.setProperty(k, n + 'px');
  return true;
}
function layout() {
  measure();
  const vw = seen.width || innerWidth, vh = seen.height || innerHeight, wide = vw > vh * 1.02, asp = W / H;
  document.documentElement.classList.toggle('wide', wide);
  let bh = wide ? vh - 12 : vh - 104 - 52 - 14 - 14, bw = bh * asp;
  const max = wide ? vw * .46 : vw - 20;
  if (bw > max) { bw = max; bh = bw / asp; }
  bw = Math.floor(bw); bh = Math.round(bw / asp);
  document.documentElement.style.setProperty('--bw', bw + 'px'); document.documentElement.style.setProperty('--bh', bh + 'px');
  document.documentElement.classList.toggle('slim', !wide && bw < 335);
  const r = Math.min(3, window.devicePixelRatio || 1);
  cv.width = Math.round(bw * r); cv.height = Math.round(bh * r);
  Object.assign(view, { w: cv.width, h: cv.height, s: cv.width / W, u: cv.width / 390, cssW: bw });
  if (g) { $('hint').style.top = (H - EDGE - limitY()) / H * 100 + 3 + '%'; fitAll(); }
}
function fit(box) { const s = box.firstElementChild; s.style.zoom = 1; if (getComputedStyle(s).whiteSpace !== 'nowrap') return; const a = box.clientWidth - 8, b = s.offsetWidth; s.style.zoom = b > a && a > 0 ? Math.max(.6, a / b) : 1; }
function fitAll() { ['need', 'phase', 'mission'].forEach(i => fit($(i))); }
const shown = {};
function put(id, text) { if (shown[id] === text) return; shown[id] = text; $(id).firstElementChild.textContent = text; fit($(id)); }
// 同じパーツはまとめ、長いときは残り数で省く。
function needed(left) {
  const all = [...new Set(left)].map(i => { const n = left.filter(j => j === i).length; return T.parts[i] + (n > 1 ? '×' + n : ''); });
  const max = data.lang === 'ja' ? 4 : 3;
  return all.length > max ? [...all.slice(0, max - 1), T.more(all.length - max + 1)] : all;
}
function showNeed(kinds, assisted) {
  if (g.busy) return;
  const k = kinds.length ? kinds[0] : g.kind;
  if (k >= 22) g.need = `${T.parts[k]} · ${T.junk[k - 22]}`;
  else {
    const left = R.recipe(k).slice(); for (const i of kinds) { const j = left.indexOf(i); if (j >= 0) left.splice(j, 1); }
    g.need = (assisted ? T.assist : '') + T.need(T.bikes[R.model(k)], R.recipe(k).length - left.length, R.recipe(k).length, needed(left));
  }
  put('need', g.need);
}
// 背景はレベルごとの絵（朝・昼・夕方・夜・深夜・夜明け）。前の絵を重ねて薄くしながら切り替える。
let sceneNow = 0;
function scene(lv) {
  const url = n => `url(img/yard${n}.webp)`, old = sceneNow; sceneNow = lv;
  document.documentElement.style.setProperty('--scene', url(lv));
  document.querySelectorAll('.fade').forEach(f => f.remove());
  if (!old || old === lv) return;
  for (const e of [$('yard'), $('board')]) {
    const f = document.createElement('div'); f.className = 'fade'; f.style.backgroundImage = url(old); e.prepend(f);
    f.animate([{ opacity: 1 }, { opacity: 0 }], 900).onfinish = () => f.remove();
  }
}
// 上の文字を読みやすくする影。朝と夜明けは空が明るいので少し濃い。
const shade = lv => `linear-gradient(rgba(23,39,82,.71),rgba(23,39,82,${lv === 1 || lv === 6 ? .32 : .17}) 17%,rgba(23,39,82,.12) 50%,rgba(23,39,82,.08) 83%,rgba(23,39,82,.29))`;
function refreshShift() {
  const s = g.shift, hot = s.fever > 0, lv = level();
  put('phase', hot ? T.feverLeft(Math.floor((s.fever + 9) / 10)) : `Lv.${lv} ${T.periods[lv - 1]}`); $('phase').className = hot ? 'hot' : '';
  put('mission', g.noticeT > 0 ? g.notice : s.job ? T.order((s.job === 'twoMini' ? s.mini + '/2 ' : '') + T.jobs[s.job], s.remaining) : T.orderWait(s.cooldown));
  $('mission').className = g.noticeT > 0 ? 'on' : '';
  if (shown.tone !== lv) { shown.tone = lv; scene(lv); $('tone').style.background = shade(lv); layout(); }
}
function refresh() {
  if (!g) return;
  $('score').firstChild.data = String(g.score).padStart(4, '0');
  const best = Math.max(g.score, (data.scores || [])[0]?.score || 0);
  $('stats').innerHTML = `${T.bikesDone(g.bikes)} · ${g.peak} combo<br>BEST ${best}`;
  put('need', g.need); refreshShift();
  [...$('meter').children].forEach((e, i) => e.className = i < g.shop.power ? 'on' : ''); $('meter').setAttribute('aria-label', T.power(g.shop.power));
  const bonus = ADS && !g.shakes && !g.extras.shake;
  $('shake').innerHTML = bonus ? I.play + T.watchShake : I.shake + T.shake(g.shakes); $('shake').setAttribute('aria-label', bonus ? T.shakeAd : T.shakeName + ' ' + T.shake(g.shakes));
  $('shake').disabled = (!g.shakes && !bonus) || g.over || g.busy || g.cool || !g.parts.length;
  $('box').disabled = $('turn').disabled = $('fall').disabled = !g.ghost || g.busy || g.over;
  $('pause').disabled = g.over || g.busy || !!aim;
}
function sprite(c, name, x, y, a, w, h) { c.save(); c.translate(X(x), Y(y)); c.rotate(-a); c.drawImage(img[name], -w / 2 * view.s, -h / 2 * view.s, w * view.s, h * view.s); c.restore(); }
function drawPart(c, kind, big, x, y, a) { const f = FORM[big][kind]; sprite(c, 'p' + kind, x, y, a, f.w, f.h); }
function drawLimit(c) {
  const y = Y(limitY()), u = view.u, x0 = X(-WALL), x1 = X(WALL), hot = g.warn;
  c.save(); if (hot && !calm.matches) c.globalAlpha = .81 + .19 * Math.cos(performance.now() / 121);
  c.lineCap = 'round'; c.setLineDash([9 * u, 7 * u]); c.beginPath(); c.moveTo(x0 + 2 * u, y); c.lineTo(x1 - 3 * u, y);
  c.shadowColor = '#2e1930aa'; c.shadowBlur = 2 * u; c.shadowOffsetY = u; c.strokeStyle = '#fffffff2'; c.lineWidth = (hot ? 5.4 : 4) * u; c.stroke();
  c.shadowColor = 'transparent'; const red = hot ? '#f82739' : '#e3464e'; c.strokeStyle = red; c.lineWidth = (hot ? 3.6 : 2.2) * u; c.stroke(); c.setLineDash([]);
  const flag = p => { c.beginPath(); p.forEach(([x, v]) => c.lineTo(x, y + v * u)); c.closePath(); c.fillStyle = red; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.4 * u; c.lineJoin = 'round'; c.stroke(); };
  flag([[x0 + u, -9], [x0 + 40 * u, -9], [x0 + 49 * u, 0], [x0 + 40 * u, 9], [x0 + u, 9]]); flag([[x1 - u, -9], [x1 - 14 * u, 0], [x1 - u, 9]]);
  c.font = `900 ${11 * u}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('LIMIT', x0 + 21 * u, y + .5 * u); c.restore();
}
function drawNext(c) {
  const u = view.u, side = 88 * u, x = X(WALL) - side - 6 * u, y = Math.max(5 * u, Y(limitY()) - side - 17 * u), two = paired(), k = g.next, p = PARTS[k];
  c.save(); c.fillStyle = '#15283dc7'; c.strokeStyle = two ? '#ff7a4d' : '#ffcf68'; c.lineWidth = 1.6 * u; c.beginPath(); c.roundRect(x, y, side, side, 12 * u); c.fill(); c.stroke();
  c.font = `900 ${12 * u}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = two ? '#ff8a5c' : '#ffda71'; c.fillText(two ? T.pair : T.next, x + side / 2, y + 11 * u);
  const z = Math.min((side - 14 * u) / p.w, (side - 26 * u) / p.h); c.drawImage(img['p' + k], x + side / 2 - p.w * z / 2, y + 20 * u + (side - 26 * u - p.h * z) / 2, p.w * z, p.h * z); c.restore();
}
function render() {
  const c = ctx, u = view.u;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, view.w, view.h); if (!g) return;
  c.imageSmoothingQuality = 'high';
  c.fillStyle = '#ffffff2e'; c.fillRect(0, 0, view.w, view.h);
  if (!g.over) { if (!asm) drawLimit(c); drawNext(c); }
  for (const p of g.parts) {
    const q = pose(p), w = aim && aim.first; c.globalAlpha = w ? (p === w || (R.model(p.kind) === R.model(w.kind) && !linked(p, w)) ? 1 : .25) : inspect && inspect.glow && !inspect.glow.has(p) ? .43 : 1; drawPart(c, p.kind, p.big, q.x, q.y, q.a);
  }
  if (inspect && inspect.glow) for (const [p, as] of inspect.glow) {
    const q = pose(p), h = halo(p.kind, as), s = SIZE[p.big] * view.s; c.save(); c.globalAlpha = calm.matches ? 1 : .83 + .17 * Math.cos(performance.now() / 150);
    c.translate(X(q.x), Y(q.y)); c.rotate(-q.a); c.drawImage(h.c, -h.w / 2 * s, -h.h / 2 * s, h.w * s, h.h * s); c.restore();
  }
  c.globalAlpha = 1; drawLinks(c);
  if (g.ghost && !g.busy && !g.over && !aim) drawPart(c, g.kind, bigNow(), g.ghost.x, ghostY(g.kind), g.ghost.a);
  if (asm) drawAssembly(c);
  for (const layer of [0, 1]) for (const f of fx) if ((f.top || 0) === layer && f.t >= 0) { c.save(); f.draw(c, f.t); c.restore(); }
  const e = EDGE * view.s; c.fillStyle = '#8de7ff75'; c.fillRect(0, 0, e, view.h); c.fillRect(view.w - e, 0, e, view.h); c.fillRect(0, view.h - e, view.w, e);
  c.strokeStyle = '#ffffffc7'; c.lineWidth = 1.5 * u; c.strokeRect(.75 * u, .75 * u, view.w - 1.5 * u, view.h - 1.5 * u);
  if (g.shift.fever > 0) { c.save(); const hue = calm.matches ? 48 : performance.now() / 6 % 360; c.strokeStyle = `hsl(${hue} 100% 60%)`; c.shadowColor = '#00fbff'; c.shadowBlur = 10 * u; c.lineWidth = 4 * u; c.strokeRect(2 * u, 2 * u, view.w - 4 * u, view.h - 4 * u); c.restore(); }
}
function drawAssembly(c) {
  const t = asm.t, out = clamp((t - 2.65) / .32, 0, 1);
  c.save(); c.globalAlpha = .82 * Math.min(1, t / .28) * (1 - out); c.fillStyle = '#06101b'; c.fillRect(0, 0, view.w, view.h);
  c.globalAlpha = clamp((t - .78) / .26, 0, 1) * (1 - out); c.translate(X(0), Y(H / 2)); c.rotate(calm.matches ? 0 : -1.75 * t / 3);
  const r = 10.5 * view.s; c.drawImage(rays, -r, -r, 2 * r, 2 * r); c.restore();
  const fade = 1 - clamp((t - .91) / .19, 0, 1);
  if (fade > 0) for (const { p, q, to, d } of asm.items) {
    const v = clamp((t - to[6]) / .48, 0, 1), f = ease(v), F = FORM[p.big][p.kind]; c.globalAlpha = fade;
    sprite(c, 'p' + p.kind, q.x + (to[0] - q.x) * f, q.y + (H / 2 + to[1] - q.y) * f + Math.sin(v * Math.PI) * .56, q.a + d * f, F.w * (1 + (to[4] / 1.28 - 1) * f), F.h * (1 + (to[5] / 1.28 - 1) * f));
  }
  c.globalAlpha = clamp((t - .9) / .2, 0, 1) * (1 - out); sprite(c, 'b' + asm.bike, 0, H / 2 - .2 + .24 * out, 0, DONE[asm.bike].w, DONE[asm.bike].h); c.globalAlpha = 1;
}

// ---- ループ ----
let last = 0;
function advance(dt) {
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d);
  if (asm) asm.t += dt;
  for (const t of timers.slice()) if ((t.t -= dt) <= 0) { timers.splice(timers.indexOf(t), 1); t.f(); }
  if (aim) return;
  if (press && press.hold != null && (press.hold -= dt) <= 0) {
    press.hold = null; const p = partAt(press.wx, press.wy);
    if (p && !g.busy && !g.over) { press.used = true; inspect = { part: p, glow: null }; showLinks(); }
  }
  if (g.over) return;
  if (!g.busy) { acc += dt; while (acc >= DT) { world.step(DT, 8, 4); acc -= DT; } }
  if (!g.busy) { tickAcc += dt; while (tickAcc >= .1 && !g.busy && !g.over) { tickAcc -= .1; tick(); } }
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  if (measure()) layout();
  const dt = Math.min(1 / 15, Math.max(0, (now - last) / 1000)); last = now;
  if (mode !== 'play' || !g) return;
  if (!dialog) { advance(dt); if (keys.x) keyMove(dt); }
  else if (g.over) advance(dt);
  render();
}
let raf = 0;
const run = on => { cancelAnimationFrame(raf); raf = 0; if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } };

// ---- 操作 ----
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W - W / 2, H - EDGE - (e.clientY - r.top) / r.height * H]; };
cv.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  Sound.unlock(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size > 1) { press = { twist: angleOf(), used: true }; endInspect(); return; }
  const [wx, wy] = at(e); press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, wx, wy, hold: .32, moved: false, own: ready() && g.ghost };
});
const angleOf = () => { const [a, b] = [...pointers.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
cv.addEventListener('pointermove', e => {
  if (!press || !pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (press.twist != null) { if (pointers.size > 1) { const a = angleOf(); let d = a - press.twist; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; press.twist = a; rotate(-d); } return; }
  if (press.id !== e.pointerId || inspect) return;
  if (!press.moved && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 8) { press.moved = true; press.hold = null; press.x = e.clientX; }
  if (press.moved && press.own && ready() && press.own === g.ghost) slide((e.clientX - press.x) / view.cssW * W);
  press.x = e.clientX;
});
function release(e, cancel) {
  if (!pointers.delete(e.pointerId)) return;
  const p = press; if (pointers.size) return; press = null;
  if (inspect) { endInspect(); return; }
  if (!p || p.used || cancel) return;
  if (aim) { if (!p.moved) aimAt(p.wx, p.wy); return; }
  if (!p.moved) return rotate(-Math.PI / 6);
  const dx = e.clientX - p.x0, dy = e.clientY - p.y0;
  if (p.own && g.ghost === p.own && dy > 42 && dy > Math.abs(dx) * .85) drop();
}
cv.addEventListener('pointerup', e => release(e)); cv.addEventListener('pointercancel', e => release(e, true));
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > 3) rotate(clamp(-e.deltaY, -60, 60) * .0035); }, { passive: false });
const keys = { x: 0 };
function keyMove(dt) { if (ready()) slide(keys.x * dt * 9); }
addEventListener('keydown', e => {
  if (adBusy) return;
  if (e.key === 'Escape') { if (dialog) dialog.escape && dialog.escape(); else if (aim) endAim(); else if (mode === 'play') pauseGame(); return; }
  if (mode !== 'play' || dialog) return;
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'ArrowRight') { const d = k === 'ArrowLeft' ? -1 : 1; if (!e.repeat && ready()) slide(d * .25); keys.x = d; }
  else if (k === 'ArrowUp') rotate(-Math.PI / (e.repeat ? 36 : 6));
  else if (k === 'ArrowDown' || (k === ' ' && document.activeElement.tagName !== 'BUTTON')) { if (!e.repeat) drop(); }
  else return;
  Sound.unlock(); e.preventDefault();
});
addEventListener('keyup', e => { if ((e.key === 'ArrowLeft' && keys.x < 0) || (e.key === 'ArrowRight' && keys.x > 0)) keys.x = 0; });

// ---- 保存 ----
function checkpoint() {
  if (!g || g.over) return;
  data.run = { v: 1, parts: g.parts.map(p => { const q = pose(p), v = p.body.getLinearVelocity(); return [p.kind, p.big, ...[q.x, q.y, q.a, v.x, v.y, p.body.getAngularVelocity()].map(n => +n.toFixed(4))]; }),
    bag: g.bag, kind: g.kind, next: g.next, ghost: g.ghost, score: g.score, bikes: g.bikes, combo: g.combo, peak: g.peak, wait: g.wait, shakes: g.shakes, shift: g.shift, shop: g.shop, extras: g.extras, links: g.links.map(l => l.map(p => g.parts.indexOf(p))) };
  Platform.save(data);
}
function restore() {
  const s = data.run; makeWorld(); clearRun();
  // 工具箱が入る前の保存データも読み込めるようにする。
  g = { ...JSON.parse(JSON.stringify(s)), shop: { ...R.newShop(), ...s.shop }, extras: { ...newExtras(), ...s.extras }, links: [], parts: [], busy: false, over: false, cool: false, need: '', notice: '', noticeT: 0, toast: '', saveT: 0 };
  for (const [k, b, x, y, a, vx, vy, w] of s.parts) addBody(k, b, x, y, a, [vx, vy, w]);
  g.links = (s.links || []).map(l => l.map(i => g.parts[i])).filter(l => l.length === 2 && l[0] && l[1]);
  openGame();
}
const validRun = r => r && r.v === 1 && Array.isArray(r.parts) && r.parts.every(p => PARTS[p[0]] && p.every(Number.isFinite)) && Array.isArray(r.bag) && PARTS[r.kind] && PARTS[r.next] && r.shift && Number.isFinite(r.score);

// ---- メニュー ----
const key = (label, f, main) => ({ label, f, main });
function open(html, buttons, escape, cls = '') {
  press = null; pointers.clear(); endInspect(); keys.x = 0;
  const card = $('card'); card.innerHTML = html; card.className = cls;
  for (const b of buttons) { if (b.note) { const n = document.createElement('p'); n.className = 'aqua'; n.textContent = b.note; n.style.cssText = 'font-size:12px;margin-top:-4px'; card.append(n); continue; } const e = document.createElement('button'); e.className = 'key' + (b.main ? ' main' : '') + (b.cls ? ' ' + b.cls : ''); e.disabled = !!b.off; if (b.html) e.innerHTML = b.html; else e.textContent = b.label; e.onclick = () => { if (adBusy) return; Sound.unlock(); b.f(); }; (b.into ? card.querySelector(b.into) : card).append(e); }
  dialog = { escape }; $('veil').hidden = false; card.scrollTop = 0; card.style.animation = 'none'; card.offsetWidth; card.style.animation = '';
  card.querySelector('button:enabled').focus({ preventScroll: true });
}
function shut() { dialog = null; $('veil').hidden = true; document.activeElement.blur(); last = performance.now(); }
function pauseGame() {
  if (!g || g.over || g.busy || dialog || aim) return;
  monitor.clear(); checkpoint();
  open(`<h2>${T.paused}</h2><p>${g.score} PT · ${T.bikesDone(g.bikes)}<br>${T.pausedNote}</p>`, [key(T.back, shut, 1), key(T.home, home)], shut);
}
function showOver() {
  open(`<h2 class="over">GAME OVER</h2><p>${g.extras.continued ? T.contDone : T.overNote}</p><div class="big">${g.score} PT</div><p class="aqua">${T.overStats(g.bikes, g.peak)}</p>`,
    [...(ADS && !g.extras.continued && g.parts.length ? [{ cls: 'ad', html: I.play + T.watchContinue, f: claimContinue }, { note: T.contNote }] : []),
      key(T.again, () => leaveResult(() => { shut(); newGame(); }), 1), key(g.rank ? T.rankNow(g.rank) : T.ranks, () => showRanks(showOver, g.rank)), key(T.home, () => leaveResult(home))]);
}
function showRanks(back, me) {
  const rows = data.scores || [];
  open(`<h2>${T.ranks}</h2>${rows.length ? rows.some(r => r.cont) ? `<p>${T.contMark}</p>` : '' : `<p>${T.noRanks}</p>`}<table><tr><th>${T.thRank}<th>${T.thScore}<th>${T.thBikes}<th>${T.thCombo}</tr>${Array.from({ length: 10 }, (_, i) => { const r = rows[i]; return `<tr class="${r ? i + 1 === me ? 'me' : '' : 'no'}"><td>${i + 1}<td>${r ? (r.cont ? '↻ ' : '') + +r.score : '—'}<td>${r ? +r.bikes : '—'}<td>${r ? +r.peak : '—'}</tr>`; }).join('')}</table>`, [key(T.close, back || shut, 1)], back || shut);
}
function showHelp() { open(`<h2>${T.help}</h2><dl>${T.how.map(([a, b], i) => `<div><dt>${a}</dt><dd>${b}${ADS && i === 3 ? ' ' + T.howAd : ''}</dd></div>`).join('')}</dl>`, [key(T.close, shut, 1)], shut); }
function home() { shut(); endAim(); if (g && !g.over) checkpoint(); g = null; mode = 'title'; $('game').hidden = true; $('title').hidden = false; $('tone').style.background = ''; shown.tone = 0; scene(1); Sound.track('Yard'); texts(); }
function texts() {
  document.documentElement.lang = data.lang; T = TEXT[data.lang];
  const r = validRun(data.run) ? data.run : null;
  $('go').innerHTML = I.play + T.play; $('cont').innerHTML = I.turn + T.resume + (r ? `<small>${T.saved(r.score, r.bikes)}</small>` : ''); $('cont').disabled = !r;
  $('ranks').innerHTML = I.cup + T.ranks; $('help').innerHTML = I.help + T.help;
  const chip = (id, ic, label, on) => { $(id).innerHTML = `${ic}${label}<b>${on ? T.on : T.off}</b>`; $(id).setAttribute('aria-pressed', on); };
  chip('music', I.note, T.music, data.music); chip('sound', I.horn, T.sound, data.fx); $('lang').textContent = T.lang;
  $('pause').innerHTML = I.pause; $('pause').setAttribute('aria-label', T.pauseLabel); $('box').innerHTML = I.box + T.tools; $('stop').textContent = T.cancel; $('turn').innerHTML = I.turn + T.rotate; $('fall').innerHTML = I.down + T.drop;
  $('hint').textContent = matchMedia('(pointer:fine)').matches ? T.hintMouse : T.hint; cv.setAttribute('aria-label', T.board);
  Sound.set(data.music, data.fx);
}
const on = (id, f) => $(id).addEventListener('click', () => { Sound.unlock(); f(); });
on('go', () => validRun(data.run) ? open(`<h2>${T.confirm}</h2><p>${T.confirmNote}</p>`, [key(T.fresh, () => { shut(); newGame(); }, 1), key(T.cancel, shut)], shut) : newGame());
on('cont', () => validRun(data.run) && restore());
on('ranks', () => showRanks()); on('help', showHelp);
on('music', () => { data.music = !data.music; texts(); Platform.save(data); });
on('sound', () => { data.fx = !data.fx; texts(); Sound.play('Metal', .38); Platform.save(data); });
on('lang', () => { data.lang = data.pick = data.lang === 'ja' ? 'en' : 'ja'; texts(); Platform.save(data); });
on('pause', pauseGame); on('shake', shake); on('box', openTools); on('stop', endAim); on('turn', () => rotate(-Math.PI / 6)); on('fall', drop);
$('ctl').addEventListener('pointerup', () => setTimeout(() => $('ctl').contains(document.activeElement) && document.activeElement.blur()));
addEventListener('resize', layout);
for (const k of ['resize', 'scroll']) window.visualViewport?.addEventListener(k, () => { if (measure()) layout(); });
// iPhoneは拡大禁止の指定を無視するので、連打とピンチによる拡大をここで止める。
// 連打の2回目以降はブラウザのクリックも止まるため、ボタンは代わりに押す。
let lastTap = 0;
document.addEventListener('touchend', e => {
  const quick = e.timeStamp - lastTap < 400; lastTap = e.timeStamp;
  if (!quick || !e.cancelable) return;
  e.preventDefault();
  const t = e.changedTouches[0], b = e.target.closest('button');
  if (b && !b.disabled && b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click();
}, { passive: false });
for (const k of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(k, e => e.preventDefault(), { passive: false });

async function boot() {
  layout(); Platform.firstFrame();
  let n = 0;
  const one = (src, name) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { if (name) img[name] = i; $('bar').firstElementChild.style.width = ++n / (names.length + 7) * 100 + '%'; ok(); }; i.onerror = () => no(new Error(src)); i.src = src; });
  const [saved, lang] = await Promise.all([Platform.load(), Platform.language(), one('img/title.webp'), ...[1, 2, 3, 4, 5, 6].map(n => one(`img/yard${n}.webp`)), ...names.map(k => one(`img/${k}.webp`, k))]);
  data = saved && typeof saved === 'object' ? saved : {};
  addEventListener('error', () => Platform.error());
  data.music ??= true; data.fx ??= true; data.lang = TEXT[data.pick] ? data.pick : /^ja/i.test(lang) ? 'ja' : 'en';   // 自分で選んだ言語を優先 if (!Array.isArray(data.scores)) data.scores = [];
  data.ads = { games: +data.ads?.games || 0, since: +data.ads?.since || 0 };
  Sound.allow(Platform.audioOn()); texts(); Sound.track('Yard');
  Platform.listen({
    pause() { if (g && !g.over) checkpoint(); hold('system', true); },
    resume() { hold('system', false); },
    audio(v) { Sound.allow(v); }
  });
  $('title').hidden = false; $('load').hidden = true; if (!holds.size) run(true); Platform.ready();
}
boot().catch(e => { $('loadText').textContent = 'Load error: ' + e.message; console.error(e); });

})();
