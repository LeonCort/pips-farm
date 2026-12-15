  /* ---------- the island's part of each frame (inside step(), between the engine's loop.js and loop-end.js) ---------- */
  skyStep(dt); dogStep(dt); weatherStep(dt); rainLate(); petsStep(dt); storeStep(dt);
  if (ISLE_AT && !ISLE_AT.done && !inCave) { ISLE_AT.done = 1; pip.position.set(ISLE_AT.x, 0, ISLE_AT.z); target.set(ISLE_AT.x, 0, ISLE_AT.z); camFocus.set(ISLE_AT.x, 0, ISLE_AT.z); } /* ?at=x,z (rules.js) */
  if (ISLE_MINE && ISLE_MINE.t >= 0 && !inCave && (ISLE_MINE.t += dt) > 1.5) { ISLE_MINE.t = -1; enGo(CAVE_IN); }
  if (ISLE_GROTTO && !HAS.l8 && !rising && typeof secretOpen === 'function') secretOpen('l8');
  isleStep(dt); slStep(dt); hud2Step(dt);
  if(cottageVillage) cottageVillage.frame(nightAmt);
  campArtStep(); campContactStep(); woodlandStep(); if (islandCinema) cinemaStep(); sandStep(); grotStep(dt); mineArtStep(dt);
