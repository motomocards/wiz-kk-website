// iOS版 Game.swift / GameSave.swift のルールを移植したもの。画面には依存しない。
(function (root) {
  const MINI = [0, 1, 1, 2, 3, 4, 5], SINGLE = [6, 7, 8, 9, 9, 10, 11, 12, 13];
  const VTWIN = [14, 15, 16, 17, 18, 19, 20, 21];
  const recipes = [MINI, SINGLE, VTWIN];
  const model = k => k >= 22 ? 3 : k >= 14 ? 2 : k >= 6 ? 1 : 0;
  const tire = k => k === 1 || k === 9 || k === 14 || k === 15 || k === 24;
  const recipe = k => k >= 22 ? [] : recipes[model(k)];
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];

  function draw(bag) {
    if (!bag.length) {
      bag.push(...recipes.flat());
      for (let i = bag.length - 1; i > 0; i--) { const j = rnd(i + 1); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    return bag.pop();
  }
  function selection(kinds) {
    if (!kinds.length) return [];
    const left = recipe(kinds[0]).slice(), out = [];
    for (let i = 0; i < kinds.length && left.length; i++) {
      const j = left.indexOf(kinds[i]);
      if (j >= 0) { left.splice(j, 1); out.push(i); }
    }
    return out;
  }
  function triple(kinds, contacts) {
    for (let i = 0; i < kinds.length; i++) {
      if (!(kinds[i] < 22 || kinds[i] === 24)) continue;
      const same = [...new Set(contacts[i])].filter(j => j !== i && kinds[j] === kinds[i]);
      if (same.length > 1) return [same[0], i, same[1]];
    }
    return null;
  }
  const points = (parts, chain) => parts === 3 ? 150 * Math.min(chain, 4) : parts * 100 * chain;

  // 1台目だけは、別の車種のパーツ1点をはさんでもつながる。
  function bestMatch(kinds, contacts, completed, focus) {
    let best = { indices: [], members: [], direct: [], total: 1, assisted: false };
    const full = () => best.indices.length === best.total;
    const consider = (members, assisted) => {
      if (focus != null && !members.includes(focus)) return;
      const ordered = members.slice().sort((a, b) => a - b);
      const total = recipe(kinds[ordered[0]]).length;
      const chosen = selection(ordered.map(i => kinds[i]));
      if (chosen.length * best.total <= best.indices.length * total) return;
      best = { indices: chosen.map(i => ordered[i]), members: ordered, direct: assisted ? best.direct : ordered, total, assisted };
    };
    const groupOf = kinds.map(() => -1), groups = [];
    for (let s = 0; s < kinds.length; s++) {
      if (kinds[s] >= 22 || groupOf[s] >= 0) continue;
      const bike = model(kinds[s]), pending = [s], members = [];
      groupOf[s] = groups.length;
      while (pending.length) {
        const i = pending.pop(); members.push(i);
        for (const j of contacts[i]) if (groupOf[j] < 0 && model(kinds[j]) === bike) { groupOf[j] = groups.length; pending.push(j); }
      }
      groups.push(members); consider(members, false);
      if (full()) return { ...best, complete: true };
    }
    if (completed === 0) {
      for (let b = 0; b < kinds.length; b++) {
        if (kinds[b] >= 22 || contacts[b].length < 2) continue;
        for (let bike = 0; bike < 3; bike++) {
          if (bike === model(kinds[b])) continue;
          const ids = new Set(contacts[b].filter(j => model(kinds[j]) === bike).map(j => groupOf[j]));
          if (ids.size < 2) continue;
          consider([...ids].flatMap(g => groups[g]), true);
          if (full()) return { ...best, complete: true };
        }
      }
    }
    return { ...best, complete: full() };
  }

  // 形と形のふれあい。[x,y,半径] または [x,y,0,半幅,半高,角度]
  function placed(shape, x, y, c, s) {
    const a = shape[5] || 0, ca = Math.cos(a), sa = Math.sin(a);
    return { x: x + shape[0] * c - shape[1] * s, y: y + shape[0] * s + shape[1] * c,
      ux: ca * c - sa * s, uy: ca * s + sa * c, hx: shape[2] ? 0 : shape[3], hy: shape[2] ? 0 : shape[4], r: shape[2] };
  }
  const extent = (p, dx, dy) => p.r + Math.abs(p.ux * dx + p.uy * dy) * p.hx + Math.abs(-p.uy * dx + p.ux * dy) * p.hy;
  function distance(p, x, y) {
    const dx = x - p.x, dy = y - p.y;
    const a = Math.max(0, Math.abs(dx * p.ux + dy * p.uy) - p.hx), b = Math.max(0, Math.abs(-dx * p.uy + dy * p.ux) - p.hy);
    return Math.max(0, Math.hypot(a, b) - p.r);
  }
  const GAP = 0.045;
  function touches(a, b) {
    const vx = b.x - a.x, vy = b.y - a.y;
    if (a.r > 0 && b.r > 0) return Math.hypot(vx, vy) <= a.r + b.r + GAP;
    if (a.r > 0) return distance(b, a.x, a.y) <= a.r + GAP;
    if (b.r > 0) return distance(a, b.x, b.y) <= b.r + GAP;
    for (const [x, y] of [[a.ux, a.uy], [-a.uy, a.ux], [b.ux, b.uy], [-b.uy, b.ux]])
      if (Math.abs(vx * x + vy * y) > extent(a, x, y) + extent(b, x, y) + GAP) return false;
    return true;
  }

  // 線を越えて止まったパーツだけを数える。揺れ続けても5秒で終了。
  class FillMonitor {
    constructor() { this.m = new Map(); }
    clear() { this.m.clear(); }
    check(high, supported, moving, time) {
      const now = new Map(); let full = false;
      for (const [k, y] of high) {
        if (!supported.has(k)) continue;
        const b = this.m.get(k), first = b ? b.first : time;
        if (b && Math.abs(y - b.y) < 0.09 && !moving.has(k)) { now.set(k, b); if (time - b.began >= 0.65) full = true; }
        else now.set(k, { y, began: time, first });
        if (time - first >= 5) full = true;
      }
      this.m = now; return full;
    }
  }

  const levelFor = bikes => 1 + [2, 4, 6, 9, 13].filter(n => bikes >= n).length;
  const JOBS = ['single', 'tires', 'combo', 'clean', 'mini', 'twin', 'twoMini'];
  const newShift = () => ({ job: null, remaining: 0, cooldown: 5, deliveries: 0, mini: 0, drops: 0, usedTool: false, fever: 0, focus: 0 });
  // 工具箱。パワーは最初2、最大5。
  const TOOLS = { wrench: 1, crane: 2, box: 2, weld: 3 };
  const newShop = () => ({ power: 2, drops: 0, reserved: null });
  const charge = (s, n) => { s.power = Math.min(5, s.power + n); };
  function shopDrop(s, roll) {
    if (++s.drops === 10) { s.drops = 0; charge(s, 1); }
    if (roll < 8 && s.power < 5) { charge(s, 2); return true; }
    return false;
  }
  const doubleDrop = (s, level) => level >= 5 && s.fever === 0 && (s.drops + 1) % (level === 5 ? 7 : 5) === 0 && !(s.job && s.remaining === 1);
  function startJob(s, job) { s.job = job; s.remaining = 15; s.mini = 0; s.usedTool = false; s.deliveries++; }
  function endJob(s) { s.job = null; s.cooldown = 5; s.remaining = 0; s.mini = 0; s.usedTool = false; }
  function countDrop(s, n) { s.drops += n; if (s.job) s.remaining = Math.max(0, s.remaining - n); else s.cooldown = Math.max(0, s.cooldown - n); }
  function checkJob(s, bike, isTire, combo) {
    if (!s.job) return false;
    if (s.job === 'twoMini' && bike === 0) s.mini++;
    const ok = { single: bike === 1, mini: bike === 0, twin: bike === 2, tires: isTire, combo: combo >= 2, clean: bike != null && !s.usedTool, twoMini: s.mini >= 2 }[s.job];
    if (ok) endJob(s);
    return ok;
  }
  function nextDelivery(g, level) {
    if (g.shift.fever > 0) { if (rnd(100) < 75) return pick(recipes[g.shift.focus]); }
    else if (level >= 3 && g.kind < 22 && rnd(100) < [0, 0, 9, 11, 13, 16][level - 1]) return pick([22, 23, 24, 24, 25]);
    return draw(g.bag);
  }
  // 全画面広告は、コンティニューしていないゲームを3回以上終えてから、5ゲームに1回（iOS版は3ゲームに1回）、2分以上あけて。
  const FREE_GAMES = 2, AD_EVERY = 5, AD_GAP = 120;
  const adDue = (ads, rewarded, seconds) => !rewarded && ads.games > FREE_GAMES && ads.since >= AD_EVERY && seconds >= AD_GAP;
  // コンティニューで片付けるパーツ。上の方にあるもの、少なくとも4個。
  function toClear(ys, limit) {
    const order = ys.map((_, i) => i).sort((a, b) => ys[b] - ys[a]), high = order.filter(i => ys[i] > limit * .55);
    return high.length < 4 ? order.slice(0, 4) : high;
  }
  function insertScore(rows, row) {
    let i = rows.findIndex(r => r.score < row.score || (r.score === row.score && r.bikes < row.bikes));
    if (i < 0) i = rows.length;
    if (i >= 10) return null;
    rows.splice(i, 0, row); rows.length = Math.min(10, rows.length);
    return i + 1;
  }
  const api = { recipes, model, tire, recipe, draw, triple, points, bestMatch, placed, extent, distance, touches, FillMonitor,
    levelFor, JOBS, TOOLS, newShop, charge, shopDrop, newShift, doubleDrop, startJob, endJob, countDrop, checkJob, nextDelivery, insertScore, adDue, toClear, rnd, pick };
  if (typeof module === 'object') module.exports = api; else root.Rules = api;
})(this);
