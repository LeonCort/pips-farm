// Fails when any WebGL shader does not compile. smoke.js can miss this: a broken shader often just draws nothing.
//   python3 tools/build.py && node tests/glsl.js [bondgard.html|isle.html|zoo.html] [low|full|ultra]
// Wraps compileShader before the page loads and prints the failing line with its neighbours.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const page = process.argv[2] || 'bondgard.html', lv = process.argv[3] || 'ultra';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const terrain = page === 'isle.html' && new URLSearchParams(process.env.Q).has('terrain');
  const bad = [];
  if (terrain) p.on('pageerror', e => bad.push(e.message));
  p.on('console', (m) => { if (m.text().startsWith('GLSL-FAIL')) bad.push(m.text()); });
  await p.addInitScript((lv) => {
    window.__farmTest = 1;
    window.shaderCount = 0;
    try { localStorage.setItem('pips-gfx', lv); localStorage.setItem('pips-gfx-by', 'hand'); localStorage.setItem('pips-q', lv === 'low' ? 'norm' : 'hi'); } catch (e) {}
    for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      if (!C) continue; const orig = C.prototype.compileShader;
      C.prototype.compileShader = function (s) {
        orig.call(this, s);
        window.shaderCount++;
        if (this.getShaderParameter(s, this.COMPILE_STATUS)) return;
        const log = this.getShaderInfoLog(s) || '', m = /ERROR: \d+:(\d+)/.exec(log), ln = m ? +m[1] : 0;
        console.log('GLSL-FAIL ' + log.trim() + '\n  near: ' + this.getShaderSource(s).split('\n').slice(Math.max(0, ln - 3), ln + 1).join('\n        '));
      };
    }
  }, lv);
  await p.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', 'build', 'test-' + page)) + (page === 'bondgard.html' ? '?sandbox=1' : '') + (process.env.Q || '')); /* Q='?open=1&grotto=1' checks the Whale Grotto's shaders too */
  if (terrain) {
    // No wardrobe in the terrain lab. Require actual shader compilation,
    // a loaded world and several rendered frames without new programs.
    await p.waitForFunction(() => {
      if (!window.__farmTest?.terrain?.meadow || !window.shaderCount) return false;
      window.stableFrames = window.lastCount === window.shaderCount ? window.stableFrames + 1 : 0;
      window.lastCount = window.shaderCount;
      return window.stableFrames >= 6;
    }, null, {timeout: 90000});
  } else {
    await p.waitForTimeout(15000);
    try { await p.getByText('OK', { exact: true }).first().click({ timeout: 2000 }); } catch (e) {} /* close the wardrobe so the whole world draws */
    await p.waitForTimeout(process.env.Q ? 30000 : 8000);
  }
  await b.close();
  bad.forEach((t) => console.log(t));
  console.log(page, lv, bad.length ? bad.length + ' shader(s) failed' : 'all shaders compiled');
  process.exit(bad.length ? 1 : 0);
})();
