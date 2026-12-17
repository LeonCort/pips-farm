/* Wooden sign loader. Frame readiness controls dismissal, even on a slow tablet. */
(function () {
  var el = document.getElementById('boot');
  if (!el) return;
  var frames = 0, ending = false, started = performance.now();
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var signs = [].slice.call(el.querySelectorAll('.bSg'));
  var help = document.createElement('div');
  help.className = 'bHelp';
  help.hidden = true;
  help.innerHTML = '<p>Det tar lite längre tid att ladda.</p><button type="button">Försök igen</button> <a href="index.html">Till startmenyn</a>';
  el.setAttribute('role','region');
  el.setAttribute('aria-label','Laddar spelet');
  el.appendChild(help);
  help.querySelector('button').onclick = function(){ location.reload(); };
  function finish() {
    el.classList.add('out');
    setTimeout(function(){ el.remove(); }, reduced ? 0 : 400);
  }
  function done() {
    if (ending) return;
    ending = true;
    clearInterval(check);
    help.hidden = true;
    if (reduced) return finish();
    var elapsed = (performance.now() - started) / 1000, delay = 0;
    signs.forEach(function(sign) {
      if (!sign.classList.contains('bWait') && parseFloat(sign.style.getPropertyValue('--d')) <= elapsed) return;
      sign.style.setProperty('--d2',delay+'ms');
      sign.classList.remove('bWait');
      sign.classList.add('bNow');
      delay += 85;
    });
    setTimeout(function(){
      var sun = el.querySelector('.bSun');
      if (sun) sun.classList.add('bLit');
      setTimeout(finish,220);
    },delay + 400);
  }
  window.PipsBoot = {frame:function(){ if (!ending && ++frames >= 3) done(); },done:done};
  var check = setInterval(function(){
    var nogl = document.getElementById('nogl');
    if (nogl && !nogl.hidden) return done();
    if (performance.now()-started > 30000) help.hidden=false;
  },1000);
})();
