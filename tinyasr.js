// Persian speech stays in the browser. The plain script + Blob workers also
// work from index.html on file://, where fetch() of a sibling model is blocked.
(() => {
  'use strict';
  function recognitionWorker() {
    const decoder = new TextDecoder();
    // On larger CPUs also ask for frequent full-context corrections. The
    // streaming pass still publishes its live word changes on every device.
    const lowCPU = (navigator.hardwareConcurrency || 4) <= 4 ? 1 : 0;
    let api, model, session, pcm, activeId;
    const memory = () => new Uint8Array(api.memory.buffer);
    function stringAt(ptr) {
      if (!ptr) return '';
      const bytes = memory();
      return decoder.decode(bytes.subarray(ptr, bytes.indexOf(0,ptr)));
    }
    function decode(data) {
      if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data);
      const binary = atob(data), output = new Uint8Array(binary.length);
      for (let i=0; i<output.length; i++) output[i] = binary.charCodeAt(i);
      return output;
    }
    async function inflate(data) {
      const gzip = decode(data);
      // The gzip footer gives the exact output length for these two assets.
      const size = new DataView(gzip.buffer, gzip.byteOffset + gzip.length - 4).getUint32(0,true);
      const ptr = api.tinyasr_alloc(size);
      const stream = new Blob([gzip]).stream().pipeThrough(new DecompressionStream('gzip'));
      let offset = 0;
      const reader = stream.getReader();
      while (true) {
        const {done,value:chunk} = await reader.read();
        if (done) break;
        if (offset + chunk.length > size) throw new Error('Invalid model size');
        memory().set(chunk, ptr + offset);
        offset += chunk.length;
      }
      if (offset !== size) throw new Error('Incomplete model');
      return [ptr,size];
    }
    function checked(make) {
      const error = api.tinyasr_alloc(512);
      try {
        memory()[error] = 0;
        const handle = make(error);
        if (!handle) throw new Error(stringAt(error) || 'TinyASR initialization failed');
        return handle;
      } finally {
        api.tinyasr_dealloc(error,512);
      }
    }
    async function load([relaxed,wasm,fa,vad]) {
      const fast = decode(relaxed);
      const {instance} = await WebAssembly.instantiate(WebAssembly.validate(fast) ? fast : decode(wasm), {
        env: {now: () => performance.now()/1000}
      });
      api = instance.exports;
      const weights = await inflate(fa);
      const silence = await inflate(vad);
      try {
        model = checked(err => api.tinyasr_load(...weights,...silence,err,512));
      } finally {
        api.tinyasr_dealloc(...weights);
        api.tinyasr_dealloc(...silence);
      }
      pcm = api.tinyasr_alloc(512*4);
      postMessage({type:'ready'});
    }
    function clear() {
      if (session) api.tinyasr_session_free(session);
      session = 0;
    }
    function start(id) {
      clear();
      activeId = id;
      const lang = api.tinyasr_alloc(3);
      try {
        memory().set(new TextEncoder().encode('fa\0'),lang);
        session = checked(err => api.tinyasr_session_new(model,lang,api.tinyasr_clock(),1,lowCPU,err,512));
      } finally {
        api.tinyasr_dealloc(lang,3);
      }
    }
    function events(ptr) {
      const updates = JSON.parse(stringAt(ptr));
      if (updates.length) postMessage({type:'events',id:activeId,updates});
    }
    self.onmessage = async ({data}) => {
      try {
        if (data.type === 'load') return await load(data.payload);
        if (data.type === 'start') return start(data.id);
        if (!session || data.id !== activeId) return;
        if (data.type === 'audio') {
          const samples = data.samples;
          new Float32Array(api.memory.buffer,pcm,512).set(samples);
          events(api.tinyasr_session_push(session,pcm,samples.length));
        } else if (data.type === 'finish') {
          events(api.tinyasr_session_finish(session));
          clear();
          postMessage({type:'done',id:activeId});
        } else if (data.type === 'cancel') clear();
      } catch (error) {
        postMessage({type:'failure',reason:String(error)});
      }
    };
  }

  function microphoneProcessor() {
    // Preserve fractional phase across 128-sample audio blocks (44.1/48 kHz).
    // Mix down to 16 kHz mono in 32 ms packets, with no microphone playback.
    class Mono16k extends AudioWorkletProcessor {
      constructor() {
        super();
        this.ratio = sampleRate / 16000;
        this.remaining = this.ratio;
        this.total = 0;
        this.out = new Float32Array(512);
        this.count = 0;
        this.port.onmessage = () => {
          if (this.count) this.send();
          this.port.postMessage(null);
        };
      }
      send() {
        const samples = this.out.subarray(0,this.count);
        this.port.postMessage(samples,[samples.buffer]);
        this.out = new Float32Array(512);
        this.count = 0;
      }
      process(inputs) {
        const input = inputs[0][0];
        if (!input) return true;
        for (let i=0; i<input.length; i++) {
          let span = 1;
          while (span >= this.remaining) {
            this.out[this.count++] = (this.total + input[i]*this.remaining) / this.ratio;
            if (this.count === 512) this.send();
            span -= this.remaining;
            this.remaining = this.ratio;
            this.total = 0;
          }
          this.total += input[i]*span;
          this.remaining -= span;
        }
        return true;
      }
    }
    registerProcessor('diag-mono',Mono16k);
  }

  let worker, loading, current, sequence = 0;
  function prepare() {
    if (loading) return loading;
    loading = new Promise((resolve,reject) => {
      const url = URL.createObjectURL(new Blob(['(',recognitionWorker.toString(),')()'],{type:'text/javascript'}));
      try { worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
      const script = document.createElement('script');
      script.src = 'assets/tinyasr/fa.data.js';
      const fail = error => {
        worker?.terminate();
        worker = loading = null;
        script.onload = script.onerror = null;
        script.remove();
        reject(error);
        if (current) current.fail(error);
      };
      worker.onerror = event => fail(new Error(event.message));
      worker.onmessage = ({data}) => {
        if (data.type === 'ready') resolve();
        else if (data.type === 'failure') fail(new Error(data.reason));
        else if (current && data.id === current.id) current.receive(data);
      };
      script.onerror = () => fail(new Error('Missing local TinyASR bundle'));
      script.onload = () => {
        worker.postMessage({type:'load',payload:script.payload});
        script.payload = null;
        script.remove();
      };
      Promise.resolve(window.voiceCacheReady).then(() => {
        if (script.onload) document.head.append(script);
      });
    });
    return loading;
  }

  // A fresh session per tap. Audio can arrive before the first model load
  // completes. Keep those initial packets and discard them on cancellation.
  function listen(callbacks) {
    current?.cancel();
    const id = ++sequence;
    const pending = [];
    let context, stream, source, node, started = false, finishing = false;
    let committed = '', partial = '', flushTimer, quiet = 0, endOfTurn = false;
    const send = type => worker.postMessage({type,id});
    function release() {
      clearTimeout(flushTimer);
      if (node) node.port.onmessage = null;
      node?.disconnect();
      source?.disconnect();
      stream?.getTracks().forEach(track => track.stop());
      context?.close().catch(() => {});
      context = stream = node = source = null;
    }
    function cancel() {
      if (current !== control) return;
      current = null;
      release();
      pending.length = 0;
      if (worker && started) send('cancel');
    }
    function fail(error) {
      if (current !== control) return;
      cancel();
      callbacks.error(error);
    }
    function append(text,words) {
      for (const word of words) text += (text && !word.join ? ' ' : '') + word.text;
      return text;
    }
    function receive(data) {
      if (data.type === 'done') {
        current = null;
        callbacks.done((committed + partial).trim());
        return;
      }
      for (const event of data.updates) {
        if (event.type === 'partial') {
          const text = append(append(committed,event.open),event.tail);
          partial = text.slice(committed.length);
        } else if (event.type === 'commit' || event.type === 'replace') {
          committed = append(event.type === 'commit' ? committed : '',event.words);
          partial = '';
        } else if (event.type === 'eou') endOfTurn = event.p > .5;
      }
      callbacks.update(committed,partial);
    }
    function push(samples) {
      if (!started) pending.push(samples);
      else worker.postMessage({type:'audio',id,samples},[samples.buffer]);
    }
    // Measure silence in the incoming audio, independently of model latency.
    // A slow decode or an unchanged hypothesis must never truncate speech.
    function onPacket({data}) {
      if (current !== control) return;
      if (!data) return flush();
      let sum = 0;
      for (let i=0; i<data.length; ++i) sum += data[i]*data[i];
      const rms = Math.sqrt(sum / data.length);
      if (!finishing) callbacks.level(rms);
      if (rms > .005) {
        quiet = 0;
        endOfTurn = false;
      } else quiet += data.length;
      push(data);
      if (!finishing && (committed || partial) && quiet >= 16000 * (endOfTurn ? 1.15 : 2.2)) {
        callbacks.pause();
      }
    }
    function flush() {
      if (current !== control || !context) return;
      release();
      if (started) send('finish');
    }
    function finish() {
      if (current !== control || finishing || !node) return;
      finishing = true;
      source.disconnect();
      stream.getTracks().forEach(track => track.stop());
      node.port.postMessage('flush');
      flushTimer = setTimeout(flush,150);
    }
    const control = current = {id,receive,fail,cancel,finish};
    async function capture() {
      if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
        throw new DOMException('Secure microphone access required','NotSupportedError');
      }
      context = new AudioContext();
      const audio = await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true}});
      if (current !== control) {
        audio.getTracks().forEach(track => track.stop());
        return;
      }
      stream = audio;
      stream.getAudioTracks()[0].onended = () => fail(new DOMException('Input lost','NotReadableError'));
      // Chromium rejects blob:null AudioWorklet modules on local file pages.
      const url = 'data:text/javascript;charset=utf-8,' + encodeURIComponent('('+microphoneProcessor.toString()+')()');
      await Promise.all([context.audioWorklet.addModule(url),context.resume()]);
      if (current !== control) return;
      source = context.createMediaStreamSource(stream);
      node = new AudioWorkletNode(context,'diag-mono',{channelCount:1,channelCountMode:'explicit'});
      node.port.onmessage = onPacket;
      node.onprocessorerror = () => fail(new Error('Microphone processing failed'));
      // Tap the existing microphone path. The worklet outputs silence.
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.minDecibels = -74;
      analyser.maxDecibels = -12;
      analyser.smoothingTimeConstant = .44;
      source.connect(analyser);
      analyser.connect(node);
      node.connect(context.destination);
      callbacks.listening(analyser);
    }
    Promise.all([capture(),prepare()]).then(() => {
      if (current !== control) return;
      send('start');
      started = true;
      pending.forEach(push);
      pending.length = 0;
      if (finishing && !context) send('finish');
      if (!finishing) callbacks.ready();
    }).catch(fail);
    return control;
  }
  window.DiagSpeech = {listen,prepare};
})();
