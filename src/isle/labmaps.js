/* ---------- the Winter ice lab: maps and rules (Leon, 2026-11-28 22:45: movement and height are the core; one stacking
   mechanic per island, taught, mixed, tested, mastered) ----------
   Each lab area is a 20 x 20 grid of metre cells (5 x 5 squares). This file holds the maps and the pure rules of moving
   on them, shared by the game (lab.js) and by the solver that checks every layout (tools: scratchpad pz/lab.js).
   Cells, one letter each (row 0 is north, col 0 is west):
     ' ' snow            '.' open ice        '-' ice lane, east-west only     '|' ice lane, north-south only
     '+' crossing        '>' '<' '^' 'v' one-way slope: carries on that way, a wall from the far side
     '#' rock (stops a slide)   'w' snowbank (a wall)   'O' open water: a pushed block sinks in it and it freezes over
     'B' ice block on ice  'b' ice block on snow  'P' snowflake plate  'S' stairs (one level up, toward the higher side)
     'F' frozen fall: a stair only with crampons   'G' the bell   'C' bonus chest   'R' reset stone (blocks go home)
     'K' the crampons   'Z' the summit star   'T' tree   'Q' rock to mine   'y' berry bush   '*' crystal
   Heights: a second grid of digits, 0 to 3 (one level = LAB_LH metres); a stair or frozen fall cell has the lower height.
   Rules: on ice Pip slides straight on until something stops him; a lane cannot be entered or left from the side; a slope
   turns the slide its way; sliding off a ledge drops to the level below (and slides on if that is ice); snow stops a
   slide on it. On snow Pip walks; he cannot walk off or up a ledge except by stairs. With the ice pick (state 'cramp') frozen falls climb;
   ice is still slid (Leon, 2026-11-29: the gear opens routes, it never skips the sliding). Blocks slide by the same rules (they wear no crampons); a block
   pushed on snow moves one cell. */
const LAB_LH = 1.1, LAB_N = 20;
const LAB_D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; /* N E S W as (dc, dr) */
const labIce = (t) => '.-|+><^v'.indexOf(t) >= 0;
const labWalk = (t) => ' SFPGRKZ'.indexOf(t) >= 0; /* snow-like ground Pip stands on */
const labArrow = (t) => ({ '^': 0, '>': 1, v: 2, '<': 3 }[t]);
const labLaneOk = (t, d) => (t === '-' ? d % 2 === 1 : t === '|' ? d % 2 === 0 : labArrow(t) === undefined ? true : labArrow(t) !== (d + 2) % 4);

function labParse(id, D) {
  const n = LAB_N, tile = [], lv = [], start = [], plates = [], holes = [], up = [];
  const M = { id, D, tile, lv, start, plates, holes, up, goal: -1, goals: [], chests: [], reset: [], nodes: [], crampons: -1, summit: -1 };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let t = (D.rows[r] || '')[c] || ' '; const h = +((D.h && D.h[r] || '')[c] || 0) || 0, i = r * n + c;
    if (t === 'B') { start.push(i); t = '.'; } else if (t === 'b') { start.push(i); t = ' '; }
    else if (t === 'P') plates.push(i); else if (t === 'O') holes.push(i); else if (t === 'G') { M.goals.push(i); if (M.goal < 0) M.goal = i; } else if (t === 'C') M.chests.push(i);
    else if (t === 'R') M.reset.push(i); else if (t === 'K') M.crampons = i; else if (t === 'Z') M.summit = i;
    else if ('TQy*'.indexOf(t) >= 0) M.nodes.push([i, { T: 'tree', Q: 'rock', y: 'bush', '*': 'crystal' }[t]]);
    tile.push(t); lv.push(h);
  }
  /* a stair or frozen fall climbs toward its higher neighbour */
  M.top = [];
  for (let i = 0; i < n * n; i++) { up.push(-1); M.top.push(lv[i] + 1);
    if (tile[i] === 'S') for (let d = 0; d < 4; d++) { const j = labNext(i, d); if (j >= 0 && lv[j] === lv[i] + 1) { up[i] = d; break; } }
    if (tile[i] === 'F') for (let d = 0; d < 4; d++) { const j = labNext(i, d); if (j >= 0 && lv[j] > lv[i] && (up[i] < 0 || lv[j] > M.top[i])) { up[i] = d; M.top[i] = lv[j]; } } } /* a frozen fall climbs the whole cliff */
  return M;
}
function labNext(i, d) { const c = i % LAB_N + LAB_D[d][0], r = Math.floor(i / LAB_N) + LAB_D[d][1]; return c < 0 || r < 0 || c >= LAB_N || r >= LAB_N ? -1 : r * LAB_N + c; }
/* the state of one area: where its blocks are and which holes froze over */
function labState(M) { return { blocks: M.start.slice(), filled: [] }; }
const labTile = (M, S, i) => (M.tile[i] === 'O' && S.filled.indexOf(i) >= 0 ? '.' : M.tile[i]);
const labHasBlock = (S, i) => S.blocks.indexOf(i) >= 0;
/* the levels a cell lets Pip stand at (a stair: both of its ends) */
function labLevels(M, i, cramp) { const t = M.tile[i], h = M.lv[i]; return t === 'S' || (t === 'F' && cramp) ? [h, M.top[i]] : [h]; }
const labMeet = (a, b) => a.some((x) => b.indexOf(x) >= 0);
/* may Pip walk from cell a straight into its neighbour b (direction d)? */
function labCanWalk(M, S, a, b, d, cramp) {
  if (b < 0 || labHasBlock(S, b)) return false; const t = labTile(M, S, b);
  if (!labWalk(t) && !labIce(t)) return false;
  if (labIce(t)) { if (!labLaneOk(t, d)) return false; return labLevels(M, a, cramp).indexOf(M.lv[b]) >= 0; }
  if (labIce(labTile(M, S, a))) return false; /* off the ice only by sliding */
  return labMeet(labLevels(M, a, cramp), labLevels(M, b, cramp)) && labStairOk(M, a, b, d, cramp);
}
/* a stair is climbed and left only along its own way up */
function labStairOk(M, a, b, d, cramp) {
  const st = (i) => M.tile[i] === 'S' || (M.tile[i] === 'F' && cramp);
  if (st(a) && M.lv[b] === M.top[a] && M.up[a] !== d) return false;
  if (st(b) && M.lv[a] === M.top[b] && M.up[b] !== (d + 2) % 4) return false;
  /* stairs are walked up and down along their length only, never stepped on or off from the side (Leon, 2026-11-29: it looked unclear) */
  if (M.tile[a] === 'S' && M.up[a] >= 0 && d % 2 !== M.up[a] % 2) return false;
  if (M.tile[b] === 'S' && M.up[b] >= 0 && d % 2 !== M.up[b] % 2) return false;
  return true;
}
/* a slide from cell c heading d (Pip, or a block when blk): the cells passed, where it ends, what it bumped, a hole filled */
function labRun(M, S, c, d, blk) {
  const path = [c]; let bump = -1, fill = -1, drop = 0;
  for (let k = 0; k < 400; k++) {
    const n = labNext(c, d); if (n < 0) break;
    if (labHasBlock(S, n)) { bump = n; break; }
    const t = labTile(M, S, n);
    if (t === 'O') { if (blk) { fill = n; path.push(n); } else bump = n; break; }
    if (!labIce(t) && !labWalk(t)) { bump = n; break; }
    if (M.lv[n] > M.lv[c]) { bump = n; break; }
    const fell = M.lv[n] < M.lv[c];
    if (labIce(t)) {
      if (!labLaneOk(t, d)) { if (!fell) { bump = n; break; } c = n; path.push(n); drop++; break; } /* dropped onto a lane the wrong way: lands and stops */
      c = n; path.push(n); if (fell) drop++; const a = labArrow(t); if (a !== undefined) d = a; continue;
    }
    c = n; path.push(n); if (fell) drop++; break; /* onto snow: stops there */
  }
  return { path, end: path[path.length - 1], bump, fill, drop, d };
}
/* push the block at b heading d: the result, or null when it will not move */
function labPushBlock(M, S, b, d) {
  const tb = labTile(M, S, b);
  if (labIce(tb)) { if (!labLaneOk(tb, d)) return null; const R = labRun(M, S, b, d, true); return R.end === b ? null : R; }
  const m = labNext(b, d); if (m < 0 || labHasBlock(S, m)) return null; const tm = labTile(M, S, m);
  if (tm === 'O') return { path: [b, m], end: m, bump: -1, fill: m, drop: 0, d };
  if (!labIce(tm) && !labWalk(tm)) return null;
  if (M.lv[m] > M.lv[b] || (M.lv[m] === M.lv[b] && (tm === 'S' || tm === 'F') && false)) return null;
  if (labIce(tm)) { if (!labLaneOk(tm, d) && M.lv[m] === M.lv[b]) return null; const R = labRun(M, S, m, d, true); R.path.unshift(b); return R; }
  return { path: [b, m], end: m, bump: -1, fill: -1, drop: M.lv[m] < M.lv[b] ? 1 : 0, d };
}
function labApplyPush(S, b, R) { const k = S.blocks.indexOf(b); S.blocks.splice(k, 1); if (R.fill >= 0) S.filled.push(R.fill); else S.blocks.push(R.end); }
/* one move of Pip from cell a heading d. Returns null (nothing happens), { push: b, R } (a block moves, Pip stays),
   or { to, path, slide } */
function labMove(M, S, a, d, cramp) {
  const ta = labTile(M, S, a), n = labNext(a, d);
  if (labIce(ta)) {
    if (!labLaneOk(ta, d) && labArrow(ta) === undefined) return null;
    if (n >= 0 && labHasBlock(S, n)) { const R = labPushBlock(M, S, n, d); return R ? { push: n, R } : null; }
    const R = labRun(M, S, a, d, false); return R.end === a ? null : { to: R.end, path: R.path, slide: true, bump: R.bump, drop: R.drop };
  }
  if (n < 0) return null;
  if (labHasBlock(S, n)) { if (!labMeet(labLevels(M, a, cramp), [M.lv[n]])) return null; const R = labPushBlock(M, S, n, d); return R ? { push: n, R } : null; }
  if (!labCanWalk(M, S, a, n, d, cramp)) return null;
  const tn = labTile(M, S, n);
  if (labIce(tn)) { const a2 = labArrow(tn), R = labRun(M, S, n, a2 === undefined ? d : a2, false); R.path.unshift(a); return { to: R.end, path: R.path, slide: true, bump: R.bump, drop: R.drop }; }
  return { to: n, path: [a, n], slide: false };
}

/* ---- the maps ---- */
const LAB_MAPS = {};
/* Area 1: learn. A pond (stop on a rock to turn), a yard of lanes and crossings, stairs up to the bell on the ledge. */
LAB_MAPS.wa = { loot: [{ coin: 20, crystal: 2 }], entry: [10, 19], rows: [
  'TT  T   y    T   TTT',
  'T      G            ',
  'y                   ',
  '  Q       T         ',
  '   T wwwwwwwwSwww T ',
  '  wwwwwwwwwww|www   ',
  '  w+--+---#--+--w   ',
  '  w|ww|wwwwww|www   ',
  '  w|ww|wwwwww|www  y',
  '  w+--+------+#ww   ',
  '  wwww|wwwwww|www   ',
  '  wwww|wwwwwwwwww   ',
  '  wwww wwwwwwwwwww T',
  ' w ..#......#.... w ',
  ' w ........C..... w ',
  ' w .......#  #... w ',
  ' w ..........#... w ',
  ' w ........##.... w ',
  ' Q wwwwww  wwwwww Q ',
  'TT                TT'],
  h: ['11111111111111111111', '11111111111111111111', '11111111111111111111', '11111111111111111111'] };
/* Area 2: mix. Blocks: one fills the hole in the long lane, the next rides it to the far crossing and becomes the stop
   Pip needs, then fills the hole below the bell. */
LAB_MAPS.wb = { loot: [{ coin: 40, crystal: 4 }], entry: [0, 2], rows: [
  'T  T wwwwwwTTwwww Tw',
  '  y  wwwwwwwwwwww G ',
  '     wwwwwwwwwwww|ww',
  ' T   wwwwwwwwwwww|ww',
  '   T wwwwwwwwwwwwOww',
  ' wSwwwwwwwwwwwwww|ww',
  '     b----O------+# ',
  '   b   wwwwwwwwww|w ',
  ' R    |wwwwwwwwww|w ',
  '     w|wwwwwwwwww|w ',
  ' Q   w|wwwwwwwwww|wT',
  '     w|wwwwwwwwww|w ',
  '  T   +----------+w ',
  '     wwwwwwwwwwww w ',
  ' y   w.C...#.....  Q',
  '   T w...........   ',
  'T    w.#.........   ',
  '  Q  w.......#...   ',
  'T            Q   T T',
  'TT  T   TT  T    TTT'],
  h: ['11111', '11111', '11111', '11111', '11111'] };
/* Area 3: test. A raised rink with three ways off it: off its west edge at the right row to the first bell, up the stairs
   on its far side to the tower bell, off its east edge across the slopes to the third. (Rocks laid by a search that
   kept the layout with the longest shortest ways and no dead ends.) */
LAB_MAPS.wc = { loot: [{ coin: 40, crystal: 6 }], entry: [17, 19], rows: [
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwww     wwwwwww',
  'wwwwwwww T   wwwwwww',
  'wwwwwwww  G  wwwwwww',
  'wwwwwwww   y wwwwwww',
  'wwwwwwww     wwwwwww',
  'ww.......#S....v..ww',
  'wG...#.........v..ww',
  '  ..........##.v..ww',
  'ww......#......v..ww',
  'ww......C...#..v..ww',
  'ww...#.#.......+.. G',
  'ww.........#...v..ww',
  '         S          ',
  'T  y              Q ',
  '  Q    T     y      ',
  'T    y     T     T  ',
  '   T      Q     y  T',
  'T     T  y          ',
  'TTQ T    TT TT     T'],
  h: ['', '00000000222220000000', '00000000222220000000', '00000000222220000000', '00000000222220000000', '00000000222220000000', '00000111111111000000', '00000111111111000000', '00000111111111000000', '00000111111111000000', '00000111111111000000', '00000111111111000000', '00000111111111000000'] };
/* Area 4: master. The frozen falls: two ice terraces climbing west, each to be crossed to the stairs up to the next, and
   the crampons waiting on the summit. Frozen falls stand on the cliffs all the way: with crampons they are a quick way
   up (rocks laid by a search: 12 slides at the least, no dead ends). */
LAB_MAPS.wd = { loot: [{ coin: 60, crystal: 8 }], entry: [19, 8], rows: [
  'wwwwwwwwwwwwwwwwwwww',
  ' T    wwwwwwwwwwwwww',
  '      ..........   T',
  '  K   C.........    ',
  ' y    ..#.......F  Q',
  '      ..........    ',
  '      S..#......    ',
  'T     ..........   T',
  '      .#...S....    ',
  '  F   .....#....  y ',
  '      .......#..    ',
  'T  y  ..........   T',
  '      ..#.......    ',
  ' Q    ..........  Q ',
  '      ...#......    ',
  'y     ......#...S   ',
  '   T  ..........  T ',
  ' T    ..........    ',
  'T                   ',
  'TT T  TT  TTT  T  TT'],
  h: ['33333300000000000000', '33333300000000000000', '33333322222111110000', '33333322222111110000', '33333322222111110000', '33333322222111110000', '33333322222111110000', '33333322222111110000', '33333322222111110000',
    '00000022222111110000', '00000022222111110000', '00000022222111110000', '00000022222111110000', '00000022222111110000', '00000022222111110000', '00000022222111110000', '00000022222111110000', '00000022222111110000'],
  goals: [[2, 3]] };
/* Area 5: the climb (Leon, 2026-11-29: the ice pick climbs frozen falls, nothing else). Ice terraces one to four: slide to
   the foot of a frozen fall, climb it, and land sliding on the terrace above (falls and rocks laid by a search, no dead ends). */
LAB_MAPS.we = { loot: [{ coin: 80, crystal: 10 }], entry: [19, 14], cramp: 1, goals: ['summit'], extra: [188], rows: [
  ' wwwwwwwwwwwwwwwwww ',
  '                    ',
  ' T....C.......     ',
  '  .............  T  ',
  '  .............     ',
  '  ............. *   ',
  '  ..#..#.......     ',
  '  .........F...   Q ',
  '  ....F   .....     ',
  '  ...F. Z #....     ',
  '  .....   ..... y   ',
  '  .....   .....   T ',
  '  ...........F.     ',
  '  .F...........F    ',
  '  #............     ',
  '  ...#..#......     ',
  ' Q.....##..#...     ',
  '  .............  T  ',
  '    y     T         ',
  'T                   '],
  h: ['00000000000000000000', '00000000000000000000', '00111111111111100000', '00111111111111100000', '00112222222221100000', '00112222222221100000', '00112233333221100000', '00112233333221100000', '00112234443221100000', '00112234443221100000', '00112234443221100000', '00112234443221100000', '00112233333221100000', '00112233333221100000', '00112222222221100000', '00112222222221100000', '00111111111111100000', '00111111111111100000', '00000000000000000000', '00000000000000000000'] };
