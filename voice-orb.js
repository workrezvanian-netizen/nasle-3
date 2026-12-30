(() => {
  const orb = document.getElementById('voiceOrb');
  const canvas = orb?.querySelector('canvas');
  if (!canvas || orb.closest('[hidden]')) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const agent = document.getElementById('screenAgent');
  const tau = Math.PI * 2;
  const {sin, cos} = Math;

  // Precompute the directions and harmonics shared by the silk threads.
  // The animation only needs new phase coefficients per strand, not per vertex.
  const steps = 144;
  const points = Array.from({length:steps}, (_, i) => {
    const a = i*tau/steps;
    return {x:cos(a), y:sin(a), c2:cos(2*a), s2:sin(2*a), c3:cos(3*a), s3:sin(3*a),
            c4:cos(4*a), s4:sin(4*a)};
  });
  const dust = Array.from({length:320}, (_, i) => {
    const a = i*2.399963;
    const r = 171 + 155*i/320;
    return {x:r*cos(a), y:r*sin(a), size:1.6 + 1.1*cos(7*i), phase:a};
  });
  const ink = ctx.createLinearGradient(-230,-218,177,236);
  for (const [stop, hex] of [[0,'#427eff'],[.24,'#36e0ff'],[.41,'#76fff5'],
      [.60,'#539bff'],[.82,'#a494ff'],[1,'#ffd3ff']]) ink.addColorStop(stop,hex);

  let frame = 0, last = 0, phase = .55, listening = 0;
  function paint() {
    const scale = canvas.width / 720;
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    ctx.clearRect(-360,-360,720,720);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = ctx.strokeStyle = ink;
    const t = phase;
    const energy = window.DiagMeter.energy;
    const pulse = listening * (2 + 23*energy);
    const radius = 224 + 5*sin(.84*t) + pulse;
    const twist = 6*sin(1.13*t) + 10*energy;
    const crest = 15*cos(1.6*t), dip = 15*sin(1.6*t);
    for (let i=0; i<56; i++) {
      const f = i/55;
      const p = tau*f;
      const base = radius + 12*sin(p - .74*t);
      const a = 34 * cos(.81*t + p*.82);
      const b = 34 * sin(.81*t + p*.82);
      const c = (27 + twist) * cos(t + p);
      const d = (27 + twist) * sin(t + p);
      const tilt = 1 + .048*sin(p + t*.78);
      const bright = i % 7 === 0;
      ctx.globalAlpha = bright ? .93 : .43;
      ctx.beginPath();
      for (let j=0; j<steps; j++) {
        const v = points[j];
        const r = base + v.s2*a - v.c2*b + v.c3*c - v.s3*d + v.c4*crest - v.s4*dip;
        const x = v.x*r, y = v.y*r*tilt;
        ctx.lineTo(x,y);
        if (i%3 === 0 && j%2 === 0) ctx.fillRect(x-1.3,y-1.3,2.6,2.6);
      }
      ctx.closePath();
      ctx.lineWidth = bright ? 2.5 : 1.5;
      ctx.stroke();
    }
    ctx.rotate(.085*t);
    for (const point of dust) {
      ctx.globalAlpha = .4 + .32*sin(point.phase + t*1.6);
      ctx.fillRect(point.x,point.y,point.size,point.size);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    // Match display refresh and ease into the faster voice motion.
    const dt = Math.min(.05, (now-last)/1000);
    last = now;
    const expanded = orb.getAttribute('aria-expanded') === 'true';
    listening += (Number(expanded)-listening) * (1-Math.exp(-dt*7));
    phase += dt * (.55 + .16*listening + .9*window.DiagMeter.energy);
    paint();
    frame = requestAnimationFrame(tick);
  }
  function syncCanvasSize() {
    if (!canvas.clientWidth) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.min(720, Math.max(256, Math.ceil(canvas.clientWidth * dpr * 1.35)));
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      paint();
      return true;
    }
    return false;
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (!canvas.clientWidth || document.hidden) return;
    syncCanvasSize();
    if (!agent.classList.contains('active') || agent.classList.contains('is-morphing')) return;
    paint();
    last = performance.now();
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  // Provide a full crisp first frame while the pane is hidden so Tap #1 needs zero realloc.
  if (!syncCanvasSize()) paint();
  new ResizeObserver(schedule).observe(canvas);
  window.addEventListener('nelin-agent-opened', schedule);
  window.addEventListener('nelin-agent-will-close', () => cancelAnimationFrame(frame));
  reduced.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);

  // The voice sheet and the greeting have different heights. Keep the orb
  // continuous across the layout change instead of jumping to its new row.
  let previous, movement;
  function beforeToggle() {
    if (!reduced.matches && orb.offsetWidth) previous = orb.getBoundingClientRect();
  }
  for (const id of ['btnMic','btnCloseVoice']) {
    document.getElementById(id).addEventListener('click', beforeToggle, true);
  }
  new MutationObserver(() => {
    const start = previous;
    previous = null;
    movement?.cancel();
    if (!start || reduced.matches || !orb.offsetWidth) return;
    const end = orb.getBoundingClientRect();
    const dy = start.top - end.top + (start.height - end.height)/2;
    movement = orb.animate([
      {transform:'translateY('+dy+'px) scale('+(start.width/end.width)+')'},
      {transform:'none'}
    ], {duration:420, easing:'cubic-bezier(.2,.8,.24,1)'});
  }).observe(orb, {attributeFilter:['aria-expanded']});
})();
