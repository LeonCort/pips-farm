// Solver for the Stone climbing wing maps (src/isle/climbmaps.js): node tools/climbsolve.js [areaId] [--path] [--raw]
// For every goal (bells, the grapple, the peak star, each chest from the cell south of it) it finds the route with the
// fewest pushes, climbs and grapples, and counts traps: states that can still be reached but from which that goal can't.
// Every layout must keep 0 traps. Moves: lower case = walk/hop one cell, upper case = climb (C), mount (M), grapple (G),
// push (*) with the direction letter.
const fs = require('fs'), vm = require('vm'), path = require('path');
function load() {
  const src = fs.readFileSync(path.join(__dirname, '../src/isle/climbmaps.js'), 'utf8') + '\n;this.out={CL_MAPS,clParse,clState,clMove,clApplyPush,clNext,CL_N,clTile,clHt};';
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src, ctx); return ctx.out;
}
const DN = 'NESW';
function solve(L, id, D, opt = {}) {
  const N = L.CL_N, M = L.clParse(id, D), grap = !!D.grap, limit = opt.limit || 400000;
  const goals = [];
  M.goals.forEach((g) => goals.push(['bell', g]));
  if (M.kit >= 0) goals.push(['grapple', M.kit]); if (M.summit >= 0) goals.push(['star', M.summit]);
  M.chests.forEach((c) => goals.push(['chest', c + N]));
  goals.push(['home', D.entry[1] * N + D.entry[0]]); /* Pip can always get back out */
  const key = (p, S) => p + '|' + S.blocks.slice().sort((a, b) => a - b).join(',') + '|' + S.broken.slice().sort((a, b) => a - b).join(',');
  const p0 = D.entry[1] * N + D.entry[0], s0 = { p: p0, S: L.clState(M) }, k0 = key(p0, s0.S);
  const nb = (st) => { const out = [];
    for (let d = 0; d < 4; d++) { const R = L.clMove(M, st.S, st.p, d, grap); if (!R) continue;
      if (R.push !== undefined) { const S = { blocks: st.S.blocks.slice(), broken: st.S.broken.slice() }; L.clApplyPush(S, R.push, R.R); out.push([{ p: st.p, S }, 1, DN[d] + '*']); continue; }
      let S = st.S; if (R.crumble >= 0) S = { blocks: S.blocks.slice(), broken: S.broken.concat([R.crumble]) };
      if (M.reset.includes(R.to)) S = L.clState(M);
      const w = R.kind === 'walk' || R.kind === 'hop' ? 0 : 1, lab = R.kind === 'walk' || R.kind === 'hop' ? DN[d].toLowerCase() : DN[d] + { climb: 'C', mount: 'M', grapple: 'G' }[R.kind];
      out.push([{ p: R.to, S }, w, lab]); }
    return out; };
  const dist = new Map([[k0, 0]]), prev = new Map(), states = new Map([[k0, s0]]), buckets = [[k0]];
  for (let c = 0; c < buckets.length; c++) { const B = buckets[c] || []; for (let q = 0; q < B.length; q++) { const k = B[q]; if (dist.get(k) !== c) continue; const st = states.get(k);
      for (const [ns, w, lab] of nb(st)) { const nk = key(ns.p, ns.S), nc = c + w; if (!dist.has(nk) || dist.get(nk) > nc) { dist.set(nk, nc); prev.set(nk, [k, lab]); states.set(nk, ns); (buckets[nc] || (buckets[nc] = [])).push(nk); } }
      if (states.size > limit) return { states: states.size, over: true }; } }
  const rev = new Map(); for (const [k, st] of states) for (const [ns] of nb(st)) { const nk = key(ns.p, ns.S); if (!rev.has(nk)) rev.set(nk, []); rev.get(nk).push(k); }
  const res = { states: states.size, goals: [], traps: 0 };
  for (const [kind, g] of goals) {
    let best = null; for (const [k, st] of states) if (st.p === g && (best === null || dist.get(k) < dist.get(best))) best = k;
    if (best === null) { res.goals.push({ kind, cell: [g % N, Math.floor(g / N)], unreachable: true }); res.traps += 1e6; continue; }
    const good = new Set(), qq = []; for (const [k, st] of states) if (st.p === g) { good.add(k); qq.push(k); }
    while (qq.length) { const k = qq.pop(); for (const pk of rev.get(k) || []) if (!good.has(pk)) { good.add(pk); qq.push(pk); } }
    const traps = [...states.keys()].filter((k) => !good.has(k));
    const steps = []; let x = best; while (prev.has(x)) { const [pk, lab] = prev.get(x); steps.push(lab); x = pk; } steps.reverse();
    const tr = traps.length ? states.get(traps[0]) : null;
    res.traps += traps.length;
    res.goals.push({ kind, cell: [g % N, Math.floor(g / N)], cost: dist.get(best), moves: steps.length, steps, traps: traps.length, trap: tr && { p: [tr.p % N, Math.floor(tr.p / N)], blocks: tr.S.blocks.map((b) => [b % N, Math.floor(b / N)]), broken: tr.S.broken.map((b) => [b % N, Math.floor(b / N)]) } });
  }
  return res;
}
module.exports = { load, solve };
if (require.main === module) {
  const L = load(), only = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2] : null, showPath = process.argv.includes('--path'), raw = process.argv.includes('--raw');
  let bad = 0;
  for (const id of Object.keys(L.CL_MAPS)) { if (only && id !== only) continue;
    const r = solve(L, id, L.CL_MAPS[id]); if (r.over) { console.log(id + ': over the state limit'); bad++; continue; }
    console.log(`${id}: ${r.states} states, ${r.traps} traps`); if (r.traps) bad++;
    r.goals.forEach((g) => { if (g.unreachable) { console.log(`  ${g.kind} (${g.cell}) UNREACHABLE`); return; }
      console.log(`  ${g.kind} (${g.cell}): ${g.cost} climbs/pushes, ${g.moves} moves, ${g.traps} traps` + (raw ? '  RAW ' + JSON.stringify(g.steps) : '') + (showPath ? '  ' + g.steps.join(' ').replace(/\b([nesw])( \1)*/g, (m) => m[0] + (m.length > 1 ? (m.length + 1) / 2 : '')) : '') + (g.trap && showPath ? '\n    trap e.g. ' + JSON.stringify(g.trap) : '')); });
  }
  process.exit(bad ? 1 : 0);
}
