/* Loading screen: wooden signs pop out of the ground while the game loads. The first four rise on a CSS timetable,
   so they keep popping while the big game script runs. The game calls PipsBoot.frame() after each drawn frame (and
   PipsBoot.done() when the warm-up is over): then the signs still in the ground hurry up, the sun sign comes last and
   lights up, and the screen fades away. */
(function () {
  var el = document.getElementById('boot'); if (!el) return;
  var t0 = Date.now(), frames = 0, ending = false;
  var signs = [].slice.call(el.querySelectorAll('.bSg'));
  function done() {
    if (ending) return; ending = true; frames = -1;
    setTimeout(function () {
      var now = (Date.now() - t0) / 1000, k = 0;
      signs.forEach(function (s) {
        var d = parseFloat(s.style.getPropertyValue('--d'));
        if (!s.classList.contains('bWait') && d <= now) return; /* already up, or on its way */
        s.style.setProperty('--d2', (k++ * 0.14).toFixed(2) + 's'); s.classList.remove('bWait'); s.classList.add('bNow');
      });
      var up = (k - 1) * 140 + 600, sun = el.querySelector('.bSg.bSun');
      setTimeout(function () {
        if (sun) sun.classList.add('bLit');
        setTimeout(function () { el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 650); }, 450);
      }, up);
    }, Math.max(0, 1000 - (Date.now() - t0)));
  }
  window.PipsBoot = { frame: function () { if (frames >= 0 && ++frames >= 3) done(); }, done: done };
  /* safety: no 3D in this browser, or something stopped the game */
  var chk = setInterval(function () { var n = document.getElementById('nogl'); if (ending) return clearInterval(chk); if ((n && !n.hidden) || Date.now() - t0 > 40000) { clearInterval(chk); done(); } }, 1000);
})();
