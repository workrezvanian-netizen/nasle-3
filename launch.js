(() => {
  const cover = document.getElementById('welcome');
  const app = document.querySelector('.tablet-wrapper');
  if (new URLSearchParams(location.search).has('preview')) {
    cover.remove();
    return;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const logo = cover.querySelector('img');
  const target = document.querySelector('#screenHome .brand-logo');
  const sky = cover.querySelector('.launch-sky');
  const wave = cover.querySelector('.launch-silk g');
  // Draw the two intersecting ribbons once, then move them as one layer.
  for (let i=0; i<35; i++) {
    const t=i/34;
    const path = document.createElementNS(wave.namespaceURI,'path');
    path.setAttribute('d',`M-20 ${76+220*t} C380 ${385-170*t} 600 ${370-130*t} 940 ${220+60*t} S1270 ${40+315*t} 1460 ${28+165*t}`);
    path.setAttribute('opacity',String(.18+.41*Math.pow(Math.sin(Math.PI*t),2)));
    wave.append(path);
  }

  let resolve, leaving = false, focusHome = false;
  window.dashboardReady = new Promise(done => { resolve=done; });
  app.inert = true;
  const timer = setTimeout(() => enter(false), reduced.matches ? 420 : 1460);
  function finish() {
    if (!cover.isConnected) return;
    target.style.removeProperty('visibility');
    app.inert = false;
    cover.remove();
    window.removeEventListener('keydown',onKey,true);
    window.removeEventListener('resize',finish);
    if (focusHome) document.getElementById('nelinNotchHit').focus({preventScroll:true});
    resolve();
  }
  function enter(skip) {
    if (leaving) return finish();
    leaving = true;
    clearTimeout(timer);
    focusHome = document.activeElement === cover && cover.matches(':focus-visible');
    if (skip || reduced.matches || !target.offsetWidth || !cover.animate) {
      finish();
      return;
    }
    const a=logo.getBoundingClientRect(), b=target.getBoundingClientRect();
    const x=b.left+b.width/2-a.left-a.width/2, y=b.top+b.height/2-a.top-a.height/2;
    target.style.visibility='hidden';
    window.addEventListener('resize',finish,{once:true});
    const timing = {duration:680,fill:'forwards',easing:'cubic-bezier(.5,.04,.16,1)'};
    sky.animate([{opacity:1},{opacity:0,transform:'scale(1.09)'}],timing);
    const flight = logo.animate([
      {transform:'none'},
      {transform:`translate3d(${x}px,${y}px,0) scale(${b.width/a.width})`}
    ],timing);
    flight.onfinish = finish;
  }
  function onKey(e) {
    if (!['Escape','Enter',' '].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    enter(true);
  }
  window.addEventListener('keydown',onKey,true);
  cover.addEventListener('click',() => enter(true));
})();
