/* pollen: tiny warm specks drifting in the sunlight round Pip */
const POL_N = 70, polPos = new Float32Array(POL_N * 3), polS = [];
for (let i = 0; i < POL_N; i++) polS.push({ x: (hash(i, 71) - 0.5) * 18, z: (hash(i, 73) - 0.5) * 13, y: 0.25 + hash(i, 79) * 2.4, a: hash(i, 83) * 6.28, s: 0.25 + hash(i, 89) * 0.5 });
const polGeo = new T.BufferGeometry(); polGeo.setAttribute('position', new T.BufferAttribute(polPos, 3));
const polMat = new T.PointsMaterial({ color: '#fff0b8', size: 0.085, map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 });
const pollen = new T.Points(polGeo, polMat); pollen.frustumCulled = false; sc.add(pollen);
function pollenStep(dt,camFocus,cozyT,warm,heightAt){
  polMat.opacity = warm * 0.75; pollen.visible = warm > 0.02;
  if (pollen.visible) { const cx = camFocus.x, cz = camFocus.z, wx = (WIND.x || 0) * (0.3 + WIND.g), wz = (WIND.z || 0) * (0.3 + WIND.g);
    for (let i = 0; i < POL_N; i++) { const p = polS[i]; p.x += (wx * 0.6 + Math.sin(cozyT * p.s + p.a) * 0.12) * dt; p.z += (wz * 0.6 + Math.cos(cozyT * p.s * 0.8 + p.a) * 0.1) * dt;
      let x = ((p.x % 18) + 27) % 18 - 9, z = ((p.z % 13) + 19.5) % 13 - 6.5; polPos[i * 3] = cx + x; polPos[i * 3 + 1] = (heightAt ? heightAt(cx+x,cz+z) : 0) + p.y + Math.sin(cozyT * 0.7 * p.s + p.a * 2) * 0.25; polPos[i * 3 + 2] = cz + z; }
    polGeo.attributes.position.needsUpdate = true; }
}
