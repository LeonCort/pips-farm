/* ---------- the Stone climbing wing: maps and rules (Leon, 2026-11-29: the next puzzle wing after the Winter ice lab) ----------
   One rule carries the whole wing: Pip can always hop down one step, but he only gets up where the rock has handholds
   (or onto a boulder). Five areas of 5 x 5 squares, each a 20 x 20 grid of metre cells, taught, mixed, tested, mastered,
   then the grapple run. This file holds the maps and the pure rules, shared by the game (climb.js) and by the solver
   that checks every layout (tools/climbsolve.js).
   Cells, one letter each (row 0 is north, col 0 is west):
     ' ' ground      ',' gravel: the only level ground a boulder rolls on      'H' handholds: climb up the face beside it (toward its highest neighbour) and back down
     'h' cracked holds: the same, once; then they crumble      'b' a boulder (on ground)      'X' gorge (no way in)
     'J' an iron ring for the grapple (ground)      '#' a big rock (a wall)      'G' a bell      'C' bonus chest
     'R' reset stone (the boulders go home, the cracked holds come back)      'K' the grapple      'Z' the peak star
     'T' tree   'Q' rock to mine   'y' berry bush   '*' crystal
   Heights: a second grid of digits 0 to 4 (one level = CL_LH metres); a holds cell has the lower height.
   Rules: Pip walks on level ground and hops down one level; a drop of two or more stops him (a rim of stones shows it).
   He goes up only by holds, or onto a boulder that will not move any further. A boulder rolls one cell along gravel,
   falls off an edge and lies where it lands, is lost in a gorge, and stands one level tall. The grapple pulls Pip in a
   straight line to a ring at his own height or lower, over gorges and lower ground, never up. */
const CL_LH = 1.1, CL_N = 20;
const CL_D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; /* N E S W as (dc, dr) */
const clGround = (t) => ' ,HhJGRKZ'.indexOf(t) >= 0; /* ground Pip stands on */
const clHolds = (t) => t === 'H' || t === 'h';
function clNext(i, d) { const c = i % CL_N + CL_D[d][0], r = Math.floor(i / CL_N) + CL_D[d][1]; return c < 0 || r < 0 || c >= CL_N || r >= CL_N ? -1 : r * CL_N + c; }
function clParse(id, D) {
  const n = CL_N, tile = [], lv = [], start = [], up = [], top = [];
  const M = { id, D, tile, lv, start, up, top, goals: [], chests: [], reset: [], rings: [], nodes: [], kit: -1, summit: -1 };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let t = (D.rows[r] || '')[c] || ' '; const h = +((D.h && D.h[r] || '')[c] || 0) || 0, i = r * n + c;
    if (t === 'b') { start.push(i); t = ' '; }
    else if (t === 'G') M.goals.push(i); else if (t === 'C') M.chests.push(i); else if (t === 'R') M.reset.push(i); else if (t === 'J') M.rings.push(i);
    else if (t === 'K') M.kit = i; else if (t === 'Z') M.summit = i;
    else if ('TQy*'.indexOf(t) >= 0) M.nodes.push([i, { T: 'tree', Q: 'rock', y: 'bush', '*': 'crystal' }[t]]);
    tile.push(t); lv.push(h);
  }
  /* holds climb the whole face toward the highest neighbour */
  for (let i = 0; i < n * n; i++) { up.push(-1); top.push(lv[i]);
    if (clHolds(tile[i])) for (let d = 0; d < 4; d++) { const j = clNext(i, d); if (j >= 0 && lv[j] > top[i] && clGround(tile[j])) { up[i] = d; top[i] = lv[j]; } } }
  return M;
}
function clState(M) { return { blocks: M.start.slice(), broken: [] }; }
const clTile = (M, S, i) => (S.broken.indexOf(i) >= 0 ? ' ' : M.tile[i]);
const clHasBlock = (S, i) => S.blocks.indexOf(i) >= 0;
const clHt = (M, S, i) => M.lv[i] + (clHasBlock(S, i) ? 1 : 0); /* the height Pip stands at on a cell */
/* where a boulder at b goes when pushed heading d: { to, fall, lost } or null */
function clPushBlock(M, S, b, d) {
  const m = clNext(b, d); if (m < 0 || clHasBlock(S, m)) return null; const t = clTile(M, S, m);
  if (t === 'X') return { to: -1, fall: true, lost: true };
  if (M.lv[m] < M.lv[b] && ' ,Hh'.indexOf(t) >= 0) return { to: m, fall: true, lost: false }; /* off an edge: it lies where it lands */
  if (M.lv[m] === M.lv[b] && t === ',') return { to: m, fall: false, lost: false }; /* on the level it only rolls along gravel */
  return null;
}
function clApplyPush(S, b, R) { const k = S.blocks.indexOf(b); S.blocks.splice(k, 1); if (!R.lost) S.blocks.push(R.to); }
/* the grapple from cell a heading d: the ring it pulls Pip to, or -1 */
function clGrapple(M, S, a, d) {
  const ha = clHt(M, S, a); let c = a;
  for (let k = 1; k <= 8; k++) { c = clNext(c, d); if (c < 0 || clHasBlock(S, c)) return -1; const t = clTile(M, S, c);
    if (t === 'J') return k >= 2 && M.lv[c] <= ha ? c : -1;
    if (t === 'X') continue;
    if (M.lv[c] < ha && 'TQy*#'.indexOf(t) < 0) continue;
    return -1; }
  return -1;
}
/* one move of Pip from cell a heading d. Returns null, { push: b, R }, or { to, kind, crumble } where kind is
   walk, hop (down one level), climb (up or down a face), mount (up onto a boulder) or grapple */
function clMove(M, S, a, d, grap) {
  const n = clNext(a, d), ha = clHt(M, S, a), onB = clHasBlock(S, a);
  if (n < 0) return null; const tn = clTile(M, S, n);
  if (!clGround(tn)) return grap && tn === 'X' ? clGrap(M, S, a, d) : null;
  if (clHasBlock(S, n)) {
    const hb = M.lv[n] + 1;
    if (M.lv[n] === ha && !onB) { const R = clPushBlock(M, S, n, d); if (R) return { push: n, R }; return { to: n, kind: 'mount', crumble: -1 }; }
    if (hb === ha) return { to: n, kind: 'walk', crumble: -1 };
    if (hb === ha - 1) return { to: n, kind: 'hop', crumble: -1 };
    const ta0 = clTile(M, S, a); /* a boulder resting at the top of the holds: Pip climbs up onto it (Leon, 2026-11-29: the holds must still work after a boulder moved) */
    if (!onB && clHolds(ta0) && M.up[a] === d && M.lv[n] === M.top[a]) return { to: n, kind: 'climb', crumble: ta0 === 'h' ? a : -1 };
    return null;
  }
  const hb = M.lv[n], ta = clTile(M, S, a);
  if (hb === ha) return { to: n, kind: 'walk', crumble: -1 };
  if (hb === ha - 1) return { to: n, kind: 'hop', crumble: -1 };
  if (!onB && clHolds(ta) && M.up[a] === d && hb === M.top[a]) return { to: n, kind: 'climb', crumble: ta === 'h' ? a : -1 };
  if (clHolds(tn) && M.up[n] === (d + 2) % 4 && (ha === M.top[n] || (onB && M.lv[a] === M.top[n]))) return { to: n, kind: 'climb', crumble: tn === 'h' ? n : -1 };
  return grap && hb < ha ? clGrap(M, S, a, d) : null;
}
function clGrap(M, S, a, d) { const j = clGrapple(M, S, a, d); return j < 0 ? null : { to: j, kind: 'grapple', crumble: -1 }; }

/* ---- the maps ---- */
const CL_MAPS = {};
/* ---- generated maps ---- */
CL_MAPS.ka = { loot: [{ coin: 20, iron: 2 }], entry: [19, 4], rows: [
  'T####T####T####T####',
  '#                  #',
  '#   G              #',
  '#            y   T  ',
  '#   H               ',
  'T                   ',
  '#y          #      #',
  '#     H         Q  #',
  '#                  #',
  '# T            H   T',
  'T      #           #',
  '#                  #',
  '#                  #',
  '        T          #',
  '               C   T',
  '    Q              #',
  '           T       #',
  '#               H  #',
  '#                  #',
  '####T####T####T####T'],
  h: ['00000000000000000000', '00000000000000000000', '00033322221111100000', '00033322221111100000', '00022222221111100000', '00022222221111100000', '00022222221111100000', '00011111111111100000', '00011111111111100000', '00011111111111100000', '00011111111111100000', '00011111111111100000', '00000000000000000000', '00000000000000000000', '00000000000000222200', '00000000000000222200', '00000000000000222200'] };
CL_MAPS.kb = { loot: [{ coin: 40, iron: 3 }], entry: [19, 14], rows: [
  'T####T####T####T####',
  '#       CX         #',
  '# G   X  X b Q     #',
  '#   ,,,,,X ,    T  #',
  '#     ,  ,,,H      T',
  'T R   b            #',
  '#                 y#',
  '#             T    #',
  '#      *           #',
  '# y  T             T',
  'T         #  ,,b,  #',
  '#                  #',
  '#      #         T #',
  '#   Q      T        ',
  '#        T          ',
  'T  T             R  ',
  '#                   ',
  '#              #   #',
  '#                  #',
  '####T####T####    #T'],
  h: ['00000000000000000000', '02222222312220000000', '02332222312220000000', '02332222212220000000', '02222222211110000000', '02222222211110000000', '02222222211110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000', '01111111111110000000'] };
CL_MAPS.kc = { loot: [{ coin: 50, iron: 4 }], entry: [15, 0], rows: [
  'T####T####T###    ##',
  '# G       T      R #',
  '#         X        #',
  '# H  X  h        G #',
  '#           X   *  T',
  'T                  #',
  '#    ,         h   #',
  '# y  ,             #',
  '#    ,       G     #',
  '#   ,b,,,,,,    T yT',
  'T   ,              #',
  '#   , #            #',
  '#   ,    T  ,,b,   #',
  '# R ,            T #',
  '#   ,       h      T',
  'T  C   T       #    ',
  '#        Q          ',
  '#            T      ',
  '#                  #',
  '####T####T####T####T'],
  h: ['00000000000000000000', '03332222000000000000', '03332222000000222220', '02222222000000222220', '02222222000000222220', '02222222000000222220', '01111111111100000110', '01111111111122200000', '01111111111122200000', '01111111111122200000', '01111111111122200000', '01111111111100000000', '01111111111100000000', '01111111111100000000', '01111111111100000000', '01122111111100000000', '01122111111100000000', '01111111111100000000'] };
CL_MAPS.kd = { loot: [{ coin: 60, iron: 5 }], entry: [0, 16], rows: [
  'T####T####T####T####',
  '#                  #',
  '#                  #',
  '#    ,,,,,,,,,     #',
  '#         X  ,     T',
  'T  T      X  b  #  #',
  '#        *X  ,     #',
  '#     K   X  ,     #',
  '#    ,    X   C    #',
  '#    ,  , X        T',
  'T    ,  b X     R  #',
  '#    ,    X        #',
  '#  # ,    X    Q   #',
  '#   ,,,b, X        #',
  '#         X        T',
  '             h     #',
  '           y  T    #',
  ' R   H             #',
  '#  T           T   #',
  '####T###    ##T####T'],
  h: ['00000000000000000000', '00000000000000000000', '00111111111111111100', '00111111111111111100', '00112222222222221100', '00112222222222221100', '00112333332222221100', '00112344332222221100', '00112344332223321100', '00112344332223321100', '00112333332222221100', '00112333332222221100', '00112222222222221100', '00112222222222221100', '00112222222222221100', '00111111111111111100', '00111111111111111100'] };
CL_MAPS.ke = { loot: [{ coin: 80, crystal: 8 }], entry: [9, 0], grap: 1, rows: [
  'T####T##    ###T####',
  '#  T               #',
  '#          y H  *  #',
  '#     J            #',
  '#XXXXXXXXXXXXXXXXXXT',
  'TXXXXXXXXXXXXXXXXXX#',
  '#                  #',
  '#         Q    J   #',
  '#     H            #',
  '#                T T',
  'T       T          #',
  '#   J              #',
  '#XXXXXXXXXXXXC XXXX#',
  '#XXXXXXXXXXXX  XXXX#',
  '#  J      XX       T',
  'T      * JXX       #',
  '#         XX H  Z  #',
  '# T  H    XXJ      #',
  '#         XX      T#',
  '####T####T####T####T'],
  h: ['00000000000000000000', '00000000000000222000', '00000000000000222000', '00000000000000222000', '00000000000000000000', '00000000000000000000', '01111111111111111110', '01333311111111111110', '01333311111111111110', '01333311111111111110', '01111111111111111110', '01111111111111111110', '00000000000002200000', '00000000000002200000', '02222222220033333330', '02222222220033444430', '02222233330033444430', '02222233330033444430', '02222233330033333330'] };
