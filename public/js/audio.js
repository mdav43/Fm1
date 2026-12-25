export class Engine {
  constructor() { this.ctx = null; this.pending = {}; }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  get lag() { return this.ctx ? (this.ctx.outputLatency || this.ctx.baseLatency || 0) : 0; }
  async start() {
    if (this.ctx) { if (this.ctx.state !== 'running') await this.ctx.resume(); return; }
    if (this.starting) return this.starting;
    return this.starting = (async () => {
      try { navigator.audioSession.type = 'playback'; } catch { }
      const c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      c.resume();
      await c.audioWorklet.addModule(new URL('./worklet.js', import.meta.url));
      this.node = new AudioWorkletNode(c, 'fm6', { numberOfInputs: 0, outputChannelCount: [2] });
      this.master = c.createGain(); this.an = c.createAnalyser(); this.an.fftSize = 4096; this.an.smoothingTimeConstant = .6;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12;
      this.fx = this.build(c);
      this.master.connect(lim).connect(c.destination);
      this.ctx = c;
      for (const k of ['order', 'patch', 'vol']) if (this.pending[k]) this.pending[k]();
      if (this.pending.fx) Object.values(this.pending.fx).forEach(f => f());
      if (!this.pending.order) this.order([0, 1, 2, 3, 4, 5]);
    })();
  }
  later(k, f, sub) { if (this.ctx) f(); if (sub) (this.pending[k] ||= {})[sub] = f; else this.pending[k] = f; }
  patch(p) { this.later('patch', () => this.node.port.postMessage({ t: 'patch', p })); }
  volume(v) { this.later('vol', () => this.master.gain.setTargetAtTime(v * v * 1.6, this.now, .02)); }
  on(k, note, vel, time = 0) { this.ctx && this.node.port.postMessage({ t: 'on', k, note, vel, time }); }
  off(k, time = 0) { this.ctx && this.node.port.postMessage({ t: 'off', k, time }); }
  flush() { this.ctx && this.node.port.postMessage({ t: 'flush' }); }
  panic() { this.ctx && this.node.port.postMessage({ t: 'panic' }); }
  click(t, hi) {
    if (!this.ctx) return; const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = hi ? 1760 : 1175; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .05);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + .06);
  }
  order(o) {
    this.later('order', () => {
      this.node.disconnect(); this.fx.forEach(f => f.out.disconnect());
      let x = this.node; o.forEach(i => { x.connect(this.fx[i].in); x = this.fx[i].out; });
      x.connect(this.master); x.connect(this.an);
    });
  }
  setFx(i, on, p) {
    this.later('fx', () => {
      const f = this.fx[i], t = this.now; f.set(p, on);
      f.dry.gain.setTargetAtTime(on ? f.d(p) : 1, t, .015); f.wet.gain.setTargetAtTime(on ? f.w(p) : 0, t, .015);
    }, i);
  }
  build(c) {
    const G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const unit = (d, w, make) => {
      const u = { in: G(1), out: G(1), dry: G(1), wet: G(0), d, w }; u.in.connect(u.dry).connect(u.out); u.wet.connect(u.out);
      const [i, o, set] = make(); u.in.connect(i); o.connect(u.wet); u.set = set; return u;
    };
    const T = (p, v) => p.setTargetAtTime(v, c.currentTime, .02);
    const sweep = (param, rate, depth) => { const o = c.createOscillator(), g = G(depth); o.frequency.value = rate; o.connect(g).connect(param); o.start(); return [o.frequency, g.gain]; };
    return [
      unit(() => 0, () => 1, () => { const f = c.createBiquadFilter(); return [f, f, p => { f.type = ['lowpass', 'bandpass', 'highpass'][p[0]]; T(f.frequency, 100 * Math.pow(200, p[1] / 100)); T(f.Q, p[0] === 1 ? .3 + p[2] / 8 : p[2] / 5); }]; }),
      unit(p => 1 - p[2] / 200, p => p[2] / 60, () => {
        const v = c.createConvolver(); let key = '', tid;
        return [v, v, (p, on) => {
          const k = p[0] + '/' + p[1]; if (!on || k === key) return; key = k; clearTimeout(tid);
          tid = setTimeout(() => {
            const base = [.25, .9, .5][p[0]], len = base + p[1] / 100 * [1, 4, 2.4][p[0]], n = Math.floor(c.sampleRate * len), b = c.createBuffer(2, n, c.sampleRate);
            for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; const br = [.35, .22, .6][p[0]]; for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * br; d[i] = lp * Math.pow(1 - i / n, 3); } }
            v.buffer = b;
          }, 60);
        }];
      }),
      unit(() => 1, p => p[2] / 100, () => { const d = c.createDelay(1.2), f = G(.3); d.connect(f).connect(d); return [d, d, p => { T(f.gain, p[0] / 100 * .88); T(d.delayTime, .06 + (1 - p[1] / 100) * .8); }]; }),
      unit(() => 0, p => p[2] / 100, () => {
        const a = G(1), s = c.createWaveShaper(), t = c.createBiquadFilter(); t.type = 'lowpass'; const cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 3) * .5; s.curve = cv; s.oversample = '2x';
        a.connect(s).connect(t); return [a, t, p => { T(a.gain, 1 + p[0] / 100 * 24); T(t.frequency, 500 * Math.pow(24, p[1] / 100)); }];
      }),
      unit(() => 1, p => p[2] / 100, () => { const d = c.createDelay(.05); d.delayTime.value = .014; const [r, g] = sweep(d.delayTime, .6, .002); return [d, d, p => { T(r, .1 + p[0] / 100 * 5); T(g, p[1] / 100 * .006); }]; }),
      unit(() => 1, p => p[2] / 100, () => {
        const s = [350, 700, 1300, 2400].map(f => { const a = c.createBiquadFilter(); a.type = 'allpass'; a.frequency.value = f; a.Q.value = .6; return a; });
        s.reduce((a, b) => (a.connect(b), b)); const sw = s.map(a => sweep(a.detune, .4, 1200));
        return [s[0], s[3], p => sw.forEach(([r, g]) => { T(r, .05 + p[0] / 100 * 5); T(g, p[1] * 20); })];
      })
    ];
  }
}
