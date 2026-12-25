// Six-operator phase-modulation voice engine. 12 voices, 32 algorithms.
const N = 4096, SIN = new Float32Array(N + 1);
for (let i = 0; i <= N; i++) SIN[i] = Math.sin(2 * Math.PI * i / N);
const TAU = Math.PI * 2, MAXV = 12;
const amp = l => l <= 0 ? 0 : Math.pow(2, (Math.min(l, 99) - 99) / 8);
const PMS = [0, .12, .25, .45, .8, 1.5, 3, 7];
const tm = x => x <= 0 ? .002 : .005 * Math.pow(10, x / 100 * 3);
const lfoHz = s => s <= 35 ? .06 + s / 35 * 5.84 : 5.9 * Math.pow(49 / 5.9, (s - 35) / 64);

class FM extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = null; this.q = []; this.v = []; this.lp = 0; this.sh = 0; this.last = null;
    for (let i = 0; i < MAXV; i++) this.v.push({ on: false, held: false, age: 0, note: 0, pit: 60, vel: 1, k: 0, t: 0, a: 0, as: 0, pg: 50, ps: 0, y1: 0, y2: 0, z: new Float32Array(6), ops: Array.from({ length: 6 }, () => ({ ph: 0, st: 0, lv: 0, g: 0, off: 0 })) });
    this.n = 0;
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'patch') this.p = m.p;
      else if (m.t === 'panic') { this.q = []; for (const v of this.v) if (v.on) this.rel(v); }
      else if (m.t === 'flush') this.q = this.q.filter(x => x.t === 'off');
      else { this.q.push(m); this.q.sort((a, b) => a.time - b.time || (a.t === 'off' ? -1 : 1)); }
    };
  }
  on(m) {
    const p = this.p; if (!p) return;
    let v, legato = false;
    if (p.mono) { v = this.v[0]; legato = v.on && v.held; for (let i = 1; i < MAXV; i++) if (this.v[i].held) this.rel(this.v[i]); }
    else {
      v = this.v.find(x => x.on && x.note === m.note && !x.held) || this.v.find(x => !x.on);
      if (!v) v = this.v.slice().sort((a, b) => (a.held - b.held) || a.age - b.age)[0];
    }
    v.note = m.note; v.k = m.k; v.vel = m.vel / 127; v.age = ++this.n;
    const slide = p.mono && p.glide > 0 && this.last !== null && (p.glideFull || legato);
    if (!slide) v.pit = m.note;
    this.last = m.note;
    if (legato) { v.held = true; return; }
    const fresh = !v.on; v.on = v.held = true; v.t = 0; v.as = 0; if (fresh) v.a = 0; v.ps = 0; v.pg = p.peg.l[3];
    if (p.lfo.sync) this.lp = 0;
    p.ops.forEach((o, i) => {
      const s = v.ops[i]; s.st = 0;
      if (fresh || p.osync) s.ph = 0;
      if (fresh) { s.lv = o.l[3]; s.g = 0; }
      const d = m.note - (o.bp + 21), c = d < 0 ? o.lc : o.rc, dep = d < 0 ? o.ld : o.rd, x = Math.abs(d);
      const sc = c % 2 ? (Math.exp(x / 16) - 1) / 8 : x / 45;
      s.off = (c < 2 ? -1 : 1) * Math.min(1.5, sc) * dep * .8 - o.kvs * (1 - v.vel) * 5;
    });
  }
  rel(v) { v.held = false; v.as = 3; v.ps = 3; for (const o of v.ops) o.st = 3; }
  process(_, out) {
    const L = out[0][0], n = L.length, dt = n / sampleRate, p = this.p;
    if (!p) return true;
    while (this.q.length && this.q[0].time <= currentTime + dt) {
      const m = this.q.shift();
      if (m.t === 'on') this.on(m);
      else for (const v of this.v) if (v.held && v.k === m.k) this.rel(v);
    }
    const lf = p.lfo; this.lp += lfoHz(lf.speed) * dt;
    if (this.lp >= 1) { this.lp %= 1; this.sh = Math.random() * 2 - 1; }
    const x = this.lp;
    const lw = [x < .5 ? 4 * x - 1 : 3 - 4 * x, 1 - 2 * x, 2 * x - 1, x < .5 ? 1 : -1, Math.sin(TAU * x), this.sh][lf.wave];
    const { mods, car, fs, fd } = p.alg, nc = car.filter(Boolean).length, out1 = .34 / Math.sqrt(nc);
    const fb = p.fb ? Math.pow(2, p.fb - 7) * .55 : 0;
    const g0 = new Float32Array(6), dg = new Float32Array(6), inc = new Float32Array(6);
    for (const v of this.v) {
      if (!v.on) continue;
      v.t += dt;
      if (v.pit !== v.note) { const k = 1 - Math.exp(-dt / (.004 + p.glide / 100 * .35)); v.pit += (v.note - v.pit) * k; if (Math.abs(v.pit - v.note) < .01) v.pit = v.note; }
      const fade = lf.delay ? Math.min(1, Math.max(0, v.t / (lf.delay / 99 * 3))) : 1;
      const pt = p.peg.l[v.ps], ps = 2 * Math.pow(2, p.peg.r[v.ps] * .1) * dt;
      if (Math.abs(pt - v.pg) <= ps) { v.pg = pt; if (v.ps < 2) v.ps++; } else v.pg += Math.sign(pt - v.pg) * ps;
      const semi = v.pit + lw * fade * lf.pmd / 99 * PMS[lf.pms] + (v.pg - 50) * .9;
      const f0 = 440 * Math.pow(2, (semi - 69) / 12);
      let alive = false;
      for (let i = 0; i < 6; i++) {
        const o = p.ops[i], s = v.ops[i], tg = o.l[s.st], r = Math.min(99, o.r[s.st] + o.rs * Math.max(0, v.note - 48) / 12);
        let sp = 1.6 * Math.pow(2, r * .107) * dt;
        if (tg > s.lv) { if (s.lv < 40) s.lv = Math.min(40, tg); sp *= 6; }
        if (Math.abs(tg - s.lv) <= sp) { s.lv = tg; if (s.st < 2) s.st++; } else s.lv += Math.sign(tg - s.lv) * sp;
        let l = s.lv <= 0 || o.level <= 0 || o.mute ? 0 : s.lv + o.level - 99 + Math.min(s.off, 99 - o.level);
        if (l > 0 && o.ams) l -= (1 - lw) / 2 * fade * lf.amd / 99 * o.ams * 14;
        const g = amp(l); g0[i] = s.g; dg[i] = (g - s.g) / n; s.g = g;
        if (car[i] && (g > 0.0002 || g0[i] > 0.0002 || (s.st < 2 && o.level > 0))) alive = true;
        inc[i] = (o.fixed ? o.hz : f0 * o.ratio * Math.pow(2, o.det * 1.6 / 1200)) / sampleRate;
      }
      let a0 = 1, a1 = 1;
      if (p.adsr.on) {
        const e = p.adsr, s = e.s / 100; a0 = v.a;
        if (v.as === 0) { v.a += dt / tm(e.a); if (v.a >= 1) { v.a = 1; v.as = 1; } }
        else if (v.as === 1) v.a += (s - v.a) * (1 - Math.exp(-dt * 3 / tm(e.d)));
        else if (v.as === 3) { v.a *= Math.exp(-dt * 4 / tm(e.r)); if (v.a < .0005) { v.a = 0; alive = false; } }
        a1 = v.a;
      } else v.a = 1;
      const z = v.z, da = (a1 - a0) / n;
      for (let j = 0; j < n; j++) {
        let sum = 0; const fbv = (v.y1 + v.y2) * .5 * fb;
        for (let i = 5; i >= 0; i--) {
          const s = v.ops[i], g = g0[i] + dg[i] * j; let ph = s.ph;
          s.ph += inc[i]; if (s.ph >= 1) s.ph -= Math.floor(s.ph);
          if (g < 1e-5) { z[i] = 0; continue; }
          const m = mods[i]; for (let q = 0; q < m.length; q++) ph += z[m[q]] * 2;
          if (i === fd) ph += fbv;
          ph -= Math.floor(ph);
          z[i] = SIN[(ph * N) | 0] * g;
          if (car[i]) sum += z[i];
        }
        v.y2 = v.y1; v.y1 = z[fs];
        L[j] += sum * out1 * (a0 + da * j);
      }
      if (!alive) { v.on = v.held && p.mono ? v.on : false; if (!v.on) v.held = false; }
    }
    for (let c = 1; c < out[0].length; c++) out[0][c].set(L);
    return true;
  }
}
registerProcessor('fm6', FM);
