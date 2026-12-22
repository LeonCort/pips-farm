/* Mode postcard loader. Frame readiness controls dismissal, even on a slow tablet. */
  var el = document.getElementById('boot');
  if (!el) return;
  var frames = 0, ending = false, started = performance.now();
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q=new URLSearchParams(location.search),page=location.pathname;
  var id=page.endsWith('zoo.html')?'zoo':page.endsWith('bondgard.html')?(q.get('sandbox')==='1'?'sandbox':'farm'):
    (q.has('wake')||window.PIPS_WAKE)?'wake':q.get('opening')==='landing'?'morning':q.get('mode')==='westbay'?'bay':q.get('open')==='1'?'open':'island';
  var mode=modes[id];
  el.innerHTML='<div class="ticket" style="--ink:#'+mode[4]+'"><div class="view">'+modeArt(id)+'</div><strong>'+mode[0]+'</strong><span role="status">Laddar<i></i><i></i><i></i></span></div>';
  var help = document.createElement('div');
  help.className = 'bHelp';
  help.hidden = true;
  help.innerHTML = '<p>Det tar lite längre tid att ladda.</p><button type="button">Försök igen</button> <a href="index.html">Till startmenyn</a>';
  el.setAttribute('role','region');
  el.setAttribute('aria-label','Laddar '+mode[0]);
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
    finish();
  }
  window.PipsBoot = {frame:function(){ if (!ending && ++frames >= 3) done(); },done:done};
  var check = setInterval(function(){
    if (!el.isConnected) return clearInterval(check);
    var nogl = document.getElementById('nogl');
    if (nogl && !nogl.hidden) return done();
    if (performance.now()-started > 30000) help.hidden=false;
  },1000);
