/* Jobs: work that would hold up one frame for too long is written as a generator that stops (yield) every little while,
   and runs here a few milliseconds a frame (Leon 2026-11-30: a new region rising out of the sea always stuttered).
   jobAdd(gen) queues one; jobRun(gen) runs one to the end at once (loading, where nobody is watching). The queue runs in
   order, so the next frame's work starts where the last one stopped. */
const JOBS = { q: [], ms: 6 };
function jobAdd(gen) { if (gen) JOBS.q.push(gen); }
function jobRun(gen) { if (gen) while (!gen.next().done); }
function jobBusy() { return JOBS.q.length > 0; }
function jobStep() {
  if (JOBS.rest) { JOBS.rest = 0; return; } /* the frame that did other big work (the end of a rise) leaves the jobs till the next */
  const t0 = performance.now();
  while (JOBS.q.length && performance.now() - t0 < JOBS.ms) { const g = JOBS.q[0]; let r; try { r = g.next(); } catch (e) { console.error(e); r = { done: true }; } if (r.done) JOBS.q.shift(); }
}
