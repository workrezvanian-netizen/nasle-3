// The audio worklet supplies the level. AnalyserNode supplies real frequency
// bins independently of recognition speed. No audio is played back or stored.
(() => {
  const meter = document.getElementById('voiceEqualizer');
  const orb = document.getElementById('voiceOrb');
  const ctx = meter.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const bands = 20;
  const values = new Float32Array(bands);
  const edges = new Uint16Array(bands+1);
  let input, bins, width, height, ink, light;
  let frame = 0, last = 0, target = 0, energy = 0;

  function resize() {
    width = meter.clientWidth;
    height = meter.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    meter.width = Math.round(width*dpr);
    meter.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ink = ctx.createLinearGradient(0,0,width,0);
    for (const [at,color] of [[0,'#846df6'],[.25,'#365aff'],[.47,'#028efc'],
        [.58,'#02badd'],[.76,'#3576ff'],[1,'#886ff3']]) ink.addColorStop(at,color);
    light = ctx.createRadialGradient(width/2,height/2,1,width/2,height/2,width*.46);
    light.addColorStop(0,'#2ca6ff35');
    light.addColorStop(.63,'#8670ff13');
    light.addColorStop(1,'#4fc3ff00');
  }
  new ResizeObserver(resize).observe(meter);

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(100,now-last);
    if (reduce.matches && dt < 95) return;
    last = now;
    if (!width || !height) return;
    input.getByteFrequencyData(bins);
    const attack = 1-Math.exp(-dt/38);
    const release = 1-Math.exp(-dt/175);
    energy += (target-energy)*(target>energy ? attack : release);
    if (!reduce.matches) orb?.style.setProperty('--energy',energy.toFixed(3));
    for (let i=0;i<bands;i++) {
      let sum=0;
      for (let j=edges[i]; j<edges[i+1]; j++) sum+=bins[j]*bins[j];
      const strength = Math.sqrt(sum/(edges[i+1]-edges[i]))/255;
      const goal = Math.min(1,energy*(.14 + 1.24*strength));
      values[i] += (goal-values[i])*(goal>values[i] ? attack : release);
    }

    ctx.clearRect(0,0,width,height);
    ctx.globalAlpha=energy;
    ctx.fillStyle=light;
    ctx.fillRect(0,0,width,height);
    ctx.lineCap='round';
    ctx.strokeStyle=ink;
    const spacing=width/(2*bands+1);
    const stroke=Math.max(2,Math.min(5.5,spacing*.57));
    for (let i=1-bands;i<bands;i++) {
      const k=Math.abs(i);
      const envelope=1-.7*(k/bands)**2;
      const amount=(values[k]*.7 + values[Math.max(k-1,0)]*.15 +
        values[Math.min(k+1,bands-1)]*.15)*envelope;
      const x=width/2+i*spacing, y=height/2;
      const extent=.1+amount*(height*.46-stroke/2);
      ctx.beginPath();
      ctx.moveTo(x,y-extent);
      ctx.lineTo(x,y+extent);
      ctx.lineWidth=stroke*1.95;
      ctx.globalAlpha=amount*.095;
      ctx.stroke();
      ctx.lineWidth=stroke;
      ctx.globalAlpha=(.42+.58*Math.min(1,amount*3))*envelope;
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame=0;
    input=bins=null;
    energy=target=0;
    values.fill(0);
    orb?.style.removeProperty('--energy');
    if (width && height) ctx.clearRect(0,0,width,height);
  }
  function start(analyser) {
    stop();
    input=analyser;
    bins=new Uint8Array(input.frequencyBinCount);
    const binWidth=input.context.sampleRate/input.fftSize;
    // Logarithmic spacing keeps most of the resolution in the vocal range.
    for (let i=0;i<=bands;i++) {
      const bin=Math.round(85*Math.pow(72,i/bands)/binWidth);
      edges[i]=Math.min(bins.length,Math.max(i ? edges[i-1]+1 : 1,bin));
    }
    resize();
    last=performance.now();
    frame=requestAnimationFrame(draw);
  }
  window.DiagMeter = {
    start, stop,
    level(rms) {target=Math.tanh(Math.sqrt(Math.max(0,rms-.0025)*14));},
    get energy() {return reduce.matches ? 0 : energy;}
  };
})();
