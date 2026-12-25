import { ALG, VOICES } from './voices.js';
export const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nn = m => NOTE[((m % 12) + 12) % 12];
export const nameOf = m => nn(m) + (Math.floor(m / 12) - 1);
export const LOW = 53;                                  // left key = F3 at octave 0
export const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export const WHITE = [], BLACK = [];
for (let i = 0; i < 27; i++) (isBlack(LOW + i) ? BLACK : WHITE).push(i);
export const SECT = ['OP1', 'OP2', 'OP3', 'OP4', 'OP5', 'OP6', 'PIT', 'GLO', 'MONO', 'POLY'];
export const ARPM = ['Up', 'Down', 'Inclusive', 'Exclusive', 'Random', 'Order', 'Repeat'];
export const RATES = [['1/4', 1], ['1/8', .5], ['1/8T', 1 / 3], ['1/16', .25], ['1/16T', 1 / 6], ['1/32', .125]];
export const FXN = ['Filter', 'Reverb', 'Delay', 'Distortion', 'Chorus', 'Phaser'];
export const WAVES = ['Triangle', 'Saw down', 'Saw up', 'Square', 'Sine', 'S & H'];
const FXP = [['Type', 'CutOff', 'Q'], ['Type', 'Decay', 'Mix'], ['Decay', 'Rate', 'Mix'], ['Gain', 'Tone', 'Level'], ['Freq', 'Depth', 'Mix'], ['Freq', 'Depth', 'Mix']];
const FXT = [['Low Pass', 'Band Pass', 'High Pass'], ['Room', 'Hall', 'Plate']];
const CURV = ['-LN', '-EX', '+LN', '+EX'];
const clone = o => JSON.parse(JSON.stringify(o));
const pc = v => v + '%', yn = v => v ? 'On' : 'Off';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
export { store };
const fresh = () => ({
  mode: 'home', page: 0, preset: 0, voice: clone(VOICES[0]), oct: 0, tr: 0, mono: false, vol: 70, bt: false,
  env: { on: false, a: 0, d: 40, s: 70, r: 30 }, fxSel: 0, grab: false, order: [0, 1, 2, 3, 4, 5],
  fx: [{ on: false, p: [0, 100, 0] }, { on: false, p: [1, 40, 35] }, { on: false, p: [35, 60, 35] }, { on: false, p: [30, 60, 50] }, { on: false, p: [15, 40, 50] }, { on: false, p: [10, 50, 60] }],
  sec: 'OP1', arp: { on: false, mode: 0, oct: 1, rate: 1, tempo: 100, gate: 60, swing: 50, latch: false, sync: 0 },
  seq: { on: false, play: false, rec: false, pat: 0, step: 0, len: 16, chain: 1, rate: 3, tempo: 100, gate: 60, swing: 50, tr: 0, sync: 0 },
  glo: { ch: 0, fx: 1, up: 2, dn: 2, vel: 100, gm: 0, gl: 0 }
});

export class Device {
  constructor(engine) {
    this.e = engine; this.subs = []; this.held = new Map(); this.lit = new Map(); this.latched = new Set(); this.pop = null; this.hold = { rec: false, 'OCT-': false, 'OCT+': false };
    this.pats = Array.from({ length: 16 }, () => Array(16).fill(null)); this.id = 0;
    this.reset(); setInterval(() => this.tick(), 25);
  }
  on(f) { this.subs.push(f); }
  emit(type, d = {}) { this.subs.forEach(f => f({ type, ...d })); }
  popup(t) { this.pop = { t, at: performance.now() }; }
  reset(o = {}) {
    this.stopAll(); const v = this.s ? this.s.vol : 70; this.s = fresh(); this.s.vol = v;
    if (o.wipe) this.pats[0] = Array(16).fill(null);
    this.hold = { rec: false, 'OCT-': false, 'OCT+': false };
    this.load(o.preset || 0, true); this.syncFx(); this.e.order(this.s.order); this.e.volume(this.s.vol / 100);
    if (o.set) o.set(this.s, this); this.sync(); this.syncFx(); this.emit('reset');
  }
  load(i, quiet) {
    const s = this.s; s.preset = (i + VOICES.length) % VOICES.length;
    s.voice = clone(store.get('fm1.voice.' + s.preset) && !this.ignoreSaved ? store.get('fm1.voice.' + s.preset) : VOICES[s.preset]);
    this.sync(); if (!quiet) { this.popup(this.vname()); this.emit('preset'); }
  }
  vname() { return String(this.s.preset + 1).padStart(3, '0') + ' ' + this.s.voice.name; }
  sync() {
    const s = this.s, v = s.voice;
    this.e.patch({
      alg: ALG[v.alg], fb: v.fb, osync: v.osync, mono: s.mono, glide: s.mono ? s.glo.gl : 0, glideFull: s.glo.gm === 0, lfo: v.lfo, peg: v.peg, adsr: { ...s.env },
      ops: v.ops.map(o => ({ ...o, ratio: (o.coarse || .5) * (1 + o.fine / 100), hz: Math.pow(10, o.coarse % 4 + o.fine / 100) }))
    });
  }
  syncFx() { this.s.fx.forEach((f, i) => this.e.setFx(i, f.on, [...f.p])); }

  // ---- pages: four knobs per page
  P(id, l, o, k, min, max, f = String, x = {}) { return { id, l, get: () => o[k], set: v => { o[k] = v; }, min, max, f, ...x }; }
  pages() {
    const s = this.s, v = s.voice, P = (...a) => this.P(...a), no = null;
    switch (s.mode) {
      case 'fx': {
        const i = s.order[s.fxSel], f = s.fx[i], n = FXN[i].toLowerCase();
        const q = j => { const t = j === 0 && FXT[i], cut = i === 0 && j === 1; return { id: `${n}.${j}`, l: FXP[i][j], get: () => f.p[j], set: x => { f.p[j] = x; }, min: 0, max: t ? 2 : 100, f: t ? x => t[x] : cut ? x => { const h = 100 * Math.pow(200, x / 100); return h >= 1000 ? (h / 1000).toFixed(1) + 'k' : Math.round(h) + ''; } : i === 0 ? String : pc }; };
        return [[q(0), q(1), q(2), { id: n + '.on', l: 'On/Off', get: () => +f.on, set: x => { f.on = !!x; }, min: 0, max: 1, f: yn }]];
      }
      case 'env': return [['a', 'd', 's', 'r'].map((k, i) => P('env.' + k, ['Attack', 'Decay', 'Sustain', 'Release'][i], s.env, k, 0, 100, pc))];
      case 'lfo': return [
        [P('lfo.wave', 'Wave', v.lfo, 'wave', 0, 5, x => WAVES[x]), P('lfo.speed', 'Speed', v.lfo, 'speed', 0, 99), P('lfo.pmd', 'PMD', v.lfo, 'pmd', 0, 99), P('lfo.amd', 'AMD', v.lfo, 'amd', 0, 99)],
        [P('lfo.delay', 'Delay', v.lfo, 'delay', 0, 99), P('lfo.pms', 'Pitch Sens', v.lfo, 'pms', 0, 7), P('lfo.sync', 'LFO Sync', v.lfo, 'sync', 0, 1, yn), P('osync', 'Osc Sync', v, 'osync', 0, 1, yn)]];
      case 'edit': {
        if (s.sec === 'GLO') return [[P('alg', 'Algorithm', v, 'alg', 0, 31, x => x + 1), P('fb', 'Feedback', v, 'fb', 0, 7), P('osync', 'Osc Sync', v, 'osync', 0, 1, yn), P('trans', 'Transpose', v, 'trans', 0, 48)]];
        if (s.sec === 'PIT') return ['r', 'l'].map(k => [0, 1, 2, 3].map(i => P(`pit.${k}${i + 1}`, (k === 'r' ? 'Rate ' : 'Level ') + (i + 1), v.peg[k], i, 0, 99)));
        const n = +s.sec[2] - 1, o = v.ops[n], w = 'op' + (n + 1) + '.', four = (k, t) => [0, 1, 2, 3].map(i => P(w + k + (i + 1), t + (i + 1), o[k], i, 0, 99));
        return [
          [P(w + 'det', 'Detune', o, 'det', -7, 7), P(w + 'coarse', 'FreqCoarse', o, 'coarse', 0, 31), P(w + 'fine', 'FreqFine', o, 'fine', 0, 99), P(w + 'level', 'Out Level', o, 'level', 0, 99)],
          four('r', 'Rate '), four('l', 'Level '),
          [P(w + 'ams', 'A ModSens', o, 'ams', 0, 3), P(w + 'kvs', 'KeyVelocity', o, 'kvs', 0, 7), P(w + 'fixed', 'OscMode', o, 'fixed', 0, 1, x => x ? 'Fixed' : 'Ratio'), no],
          [P(w + 'ld', 'L Depth', o, 'ld', 0, 99), P(w + 'rd', 'R Depth', o, 'rd', 0, 99), P(w + 'bp', 'BreakPoint', o, 'bp', 0, 99, x => nn(x + 21) + (Math.floor((x + 21) / 12) - 2)), no],
          [P(w + 'lc', 'L Curve', o, 'lc', 0, 3, x => CURV[x]), P(w + 'rc', 'R Curve', o, 'rc', 0, 3, x => CURV[x]), P(w + 'rs', 'RateScale', o, 'rs', 0, 7), no]];
      }
      case 'glo': return [
        [P('glo.ch', 'MIDI Ch', s.glo, 'ch', 0, 16, x => x || 'ALL'), P('glo.fx', 'Effect Ch', s.glo, 'fx', 1, 16), P('glo.up', 'Bend Up', s.glo, 'up', 1, 24), P('glo.dn', 'Bend Down', s.glo, 'dn', 1, 24)],
        [{ id: 'glo.reset', l: 'Reset', get: () => 0, set: () => { }, min: 0, max: 0, f: () => 'Patches', act: () => this.popup('Off in this trainer') }, P('glo.vel', 'Velocity', s.glo, 'vel', 1, 127), P('glo.gm', 'Glide Mode', s.glo, 'gm', 0, 1, x => x ? 'Fingered' : 'Full Time'), P('glo.gl', 'Glide Val', s.glo, 'gl', 0, 100)]];
      case 'arp': return [
        [P('arp.mode', 'Mode', s.arp, 'mode', 0, 6, x => ARPM[x]), P('arp.oct', 'Octave', s.arp, 'oct', 1, 4), P('arp.rate', 'Rate', s.arp, 'rate', 0, 5, x => RATES[x][0]), P('arp.tempo', 'Tempo', s.arp, 'tempo', 30, 300)],
        [P('arp.gate', 'Gate', s.arp, 'gate', 20, 100, pc), P('arp.swing', 'Swing', s.arp, 'swing', 50, 75, pc), { id: 'arp.latch', l: 'Latch', get: () => +s.arp.latch, set: x => { s.arp.latch = !!x; if (!x) { this.latched.clear(); if (!this.held.size) this.arpStop(); } }, min: 0, max: 1, f: yn }, P('arp.sync', 'Sync', s.arp, 'sync', 0, 1, yn)]];
      case 'seq': return [
        [P('seq.pat', 'Pattern', s.seq, 'pat', 0, 15, x => x + 1), { id: 'seq.clear', l: 'Clear', get: () => 0, set: () => { }, min: 0, max: 0, f: () => 'Turn', act: () => { this.pats[s.seq.pat] = Array(16).fill(null); s.seq.step = 0; this.popup('Pattern cleared'); } }, P('seq.chain', 'Chain', s.seq, 'chain', 1, 16), P('seq.len', 'Step', s.seq, 'len', 1, 16)],
        [{ id: 'seq.voice', l: 'Voice', get: () => s.preset, set: x => this.load(x, true), min: 0, max: VOICES.length - 1, f: x => x + 1 }, P('seq.rate', 'Rate', s.seq, 'rate', 0, 5, x => RATES[x][0]), P('seq.tempo', 'Tempo', s.seq, 'tempo', 30, 300), P('seq.gate', 'Gate', s.seq, 'gate', 20, 100, pc)],
        [P('seq.swing', 'Swing', s.seq, 'swing', 50, 75, pc), P('seq.sync', 'Sync', s.seq, 'sync', 0, 1, yn), P('seq.tr', 'Transpose', s.seq, 'tr', -12, 12), no]];
    }
    return [];
  }
  curPage() { const p = this.pages(); return p[Math.min(this.s.page, p.length - 1)] || []; }

  turn(c, d) {
    const s = this.s, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    if (c === 'MASTER') { s.vol = cl(s.vol + d * 2, 0, 100); this.e.volume(s.vol / 100); this.popup('Volume ' + s.vol); }
    else if (c === 'PRESETS') { this.load(s.preset + Math.sign(d)); }
    else if (c === 'ALGORITHM') {
      if (this.hold['OCT-'] || this.hold['OCT+']) { s.tr = this.hold['OCT-'] ? cl(s.tr + d, -12, 0) : cl(s.tr + d, 0, 12); this.popup('Transpose ' + (s.tr > 0 ? '+' : '') + s.tr); this.emit('transpose'); }
      else { s.voice.alg = cl(s.voice.alg + Math.sign(d), 0, 31); this.algAt = performance.now(); this.sync(); this.emit('param', { id: 'alg' }); }
    } else if (c === 'SELECT') {
      const g = Math.sign(d);
      if (s.mode === 'fx') {
        const n = cl(s.fxSel + g, 0, 5);
        if (s.grab && n !== s.fxSel) { [s.order[n], s.order[s.fxSel]] = [s.order[s.fxSel], s.order[n]]; this.e.order(s.order); this.emit('fxorder'); }
        s.fxSel = n;
      } else if (s.mode === 'seq' && s.seq.rec && (this.hold.rec || this.held.size)) {
        if (this.hold.rec) s.seq.step = (s.seq.step + g + 16) % 16;
        else { const st = this.pats[s.seq.pat][s.seq.step]; if (st) st.len = cl(st.len + g, 1, 16 - s.seq.step); }
        this.emit('step');
      } else { const n = this.pages().length; s.page = cl(s.page + g, 0, Math.max(0, n - 1)); this.emit('page'); }
    } else if (/^KNOB/.test(c)) {
      const p = this.curPage()[+c[4] - 1]; if (!p) { this.emit('turn', { c }); return; }
      if (p.act) p.act(); else {
        const range = p.max - p.min, st = range <= 40 ? Math.sign(d) : d; const v = cl(p.get() + st, p.min, p.max); p.set(v);
      }
      if (s.mode === 'fx') this.syncFx(); this.sync(); this.emit('param', { id: p.id });
    }
    this.emit('turn', { c });
  }
  go(m) { this.s.mode = m; this.s.page = 0; this.s.grab = false; }
  press(b) {
    const s = this.s;
    switch (b) {
      case 'OCT-': case 'OCT+': s.oct = Math.max(-3, Math.min(3, s.oct + (b === 'OCT+' ? 1 : -1))); this.popup('Octave ' + (s.oct > 0 ? '+' : '') + s.oct); break;
      case 'OCTRESET': s.oct = 0; s.tr = 0; this.popup('Octave 0'); break;
      case 'HOME': this.go('home'); break;
      case 'FX': this.go(s.mode === 'fx' ? 'home' : 'fx'); break;
      case 'SEL': if (s.mode === 'fx') s.grab = !s.grab; break;
      case 'ENV': if (s.mode === 'env') { s.env.on = false; this.go('home'); } else { s.env.on = true; this.go('env'); } this.sync(); break;
      case 'LFO': this.go(s.mode === 'lfo' ? 'home' : 'lfo'); break;
      case 'EDIT': this.go(s.mode === 'edit' ? 'home' : 'edit'); break;
      case 'GLO': this.go(s.mode === 'glo' ? 'home' : 'glo'); break;
      case 'ARP':
        if (s.seq.on) { this.popup('Turn SEQ off first'); break; }
        if (!s.arp.on) { s.arp.on = true; this.quiet(); this.go('arp'); } else if (s.mode !== 'arp') this.go('arp'); else { s.arp.on = false; this.latched.clear(); this.arpStop(); this.go('home'); } break;
      case 'SEQ':
        if (s.arp.on) { this.popup('Turn ARP off first'); break; }
        if (!s.seq.on) { s.seq.on = true; s.seq.step = 0; this.go('seq'); } else if (s.mode !== 'seq') this.go('seq'); else { this.seqStop(); s.seq.on = s.seq.rec = false; this.hold.rec = false; this.go('home'); } break;
      case 'PLAY': if (s.seq.on) { if (s.seq.play) this.seqStop(); else { s.seq.rec = false; this.hold.rec = false; this.seqPlay(); } } break;
      case 'REC': if (s.seq.on) { if (s.seq.rec) { s.seq.rec = false; this.seqPlay(); } else { this.seqStop(); s.seq.rec = true; s.seq.step = 0; this.go('seq'); } } break;
    }
    this.emit('press', { b });
  }
  long(b) {
    const s = this.s;
    if (b === 'SAVE') { store.set('fm1.voice.' + s.preset, s.voice); this.popup('Preset saved'); this.savedAt = performance.now(); }
    else if (b === 'HOME') { s.bt = !s.bt; this.popup('Bluetooth ' + yn(s.bt)); }
    else if (b === 'REC') { if (s.seq.rec) this.hold.rec = true; }
    else if (b === 'OCT-' || b === 'OCT+') { this.hold[b] = true; }
    this.emit('long', { b });
  }
  unhold(b) { if (b === 'REC') this.hold.rec = false; else this.hold[b] = false; this.emit('unhold', { b }); }
  muteOp(i) { const o = this.s.voice.ops[i]; o.mute = !o.mute; this.popup(`OP${i + 1} ${o.mute ? 'muted' : 'on'}`); this.sync(); this.emit('mute', { i }); }

  // ---- keys
  keyDown(i, vel, src = 'user') {
    const s = this.s; if (this.held.has(i)) return;
    if (s.mode === 'edit' && BLACK.indexOf(i) >= 0 && BLACK.indexOf(i) < 10 && src !== 'midi') {
      const x = SECT[BLACK.indexOf(i)];
      if (x === 'MONO' || x === 'POLY') { s.mono = x === 'MONO'; this.popup(x === 'MONO' ? 'Mono' : 'Poly'); this.sync(); } else { s.sec = x; s.page = 0; }
      this.emit('section', { x }); return;
    }
    const m = LOW + i + s.oct * 12 + s.tr;
    this.noteDown(i, m, vel || s.glo.vel);
  }
  sound(m) { return m + this.s.voice.trans - 24; }
  noteDown(k, m, vel) {
    const s = this.s, first = !this.held.size; this.held.set(k, m);
    if (s.arp.on) {
      if (s.arp.latch && first) { this.latched.clear(); }
      if (s.arp.latch) this.latched.add(m);
      if (!this.arpT) { this.arpT = { i: 0, dir: 1, n: 0, at: this.e.now + .02 }; this.tick(); }
    } else {
      if (s.seq.on && s.seq.rec) {
        const p = this.pats[s.seq.pat]; if (first) p[s.seq.step] = { n: [], len: 1 }; p[s.seq.step]?.n.push(m); this.emit('step');
      }
      this.e.on('k' + k, this.sound(m), vel);
    }
    this.emit('note', { m, k, t: this.e.now });
  }
  keyUp(k) {
    if (!this.held.has(k)) return; const m = this.held.get(k), s = this.s; this.held.delete(k); this.e.off('k' + k);
    if (s.arp.on && !this.held.size && !this.latched.size) this.arpStop();
    if (s.seq.on && s.seq.rec && !this.held.size) { const st = this.pats[s.seq.pat][s.seq.step]; s.seq.step = (s.seq.step + (st ? st.len : 1)) % 16; }
    this.emit('noteoff', { m, k });
  }
  quiet() { for (const k of [...this.held.keys()]) this.keyUp(k); }

  // ---- clock
  play(m, t, dur, step) {
    const k = 'c' + (++this.id); this.e.on(k, this.sound(m), 100, t); this.e.off(k, t + dur);
    const wait = Math.max(0, (t - this.e.now) * 1000);
    setTimeout(() => { this.lit.set(m, (this.lit.get(m) || 0) + 1); this.emit('auto', { m, step }); }, wait);
    setTimeout(() => { const c = (this.lit.get(m) || 1) - 1; c > 0 ? this.lit.set(m, c) : this.lit.delete(m); }, wait + dur * 1000);
  }
  arpStop() { this.arpT = null; this.e.flush(); }
  arpNotes() {
    const s = this.s.arp, src = s.latch ? [...this.latched] : [...this.held.values()], base = ARPM[s.mode] === 'Order' ? src : [...src].sort((a, b) => a - b), out = [];
    for (let o = 0; o < s.oct; o++) base.forEach(m => out.push(m + 12 * o)); return out;
  }
  seqPlay() { if (!this.e.ctx) return; const q = this.s.seq; q.play = true; q.step = 0; this.seqT = { i: 0, n: 0, pat: 0, at: this.e.now + .06 }; this.emit('seqplay'); }
  seqStop() { this.s.seq.play = false; this.seqT = null; this.e.flush(); }
  stopAll() { this.arpT = this.seqT = null; this.latched.clear(); if (this.s) { this.quiet(); this.s.seq.play = false; } this.e.flush(); this.e.panic(); }
  tick() {
    if (!this.e.ctx) return; const to = this.e.now + .1, s = this.s;
    if (this.arpT && this.arpT.at < this.e.now - .5) this.arpT.at = this.e.now;
    while (this.arpT && this.arpT.at < to) {
      const a = s.arp, N = this.arpNotes(), T = this.arpT; if (!N.length) { this.arpT = null; break; }
      const d = 60 / a.tempo * RATES[a.rate][1], sw = T.n % 2 ? (a.swing - 50) / 50 * d : 0, L = N.length; let pick;
      switch (ARPM[a.mode]) {
        case 'Down': pick = [N[L - 1 - T.n % L]]; break;
        case 'Inclusive': { const c = T.n % (2 * L); pick = [N[c < L ? c : 2 * L - 1 - c]]; break; }
        case 'Exclusive': { const q = Math.max(1, 2 * L - 2), c = T.n % q; pick = [N[c < L ? c : q - c]]; break; }
        case 'Random': pick = [N[Math.random() * L | 0]]; break;
        case 'Repeat': pick = N; break;
        default: pick = [N[T.n % L]];
      }
      pick.forEach(m => this.play(m, T.at + sw, d * a.gate / 100)); T.n++; T.at += d;
    }
    if (this.seqT && this.seqT.at < this.e.now - .5) this.seqT.at = this.e.now;
    while (this.seqT && this.seqT.at < to) {
      const q = s.seq, T = this.seqT, d = 60 / q.tempo * RATES[q.rate][1], i = T.i, st = this.pats[(q.pat + T.pat) % 16][i], sw = T.n % 2 ? (q.swing - 50) / 50 * d : 0;
      if (st) st.n.forEach(m => this.play(m + q.tr, T.at + sw, d * (st.len - 1 + q.gate / 100), i));
      setTimeout(() => { if (q.play) q.step = i; }, Math.max(0, (T.at + sw - this.e.now) * 1000));
      T.n++; T.at += d; T.i++; if (T.i >= q.len) { T.i = 0; T.pat = (T.pat + 1) % q.chain; this.emit('loop'); }
    }
  }
  // ---- LEDs
  led(b) {
    const s = this.s, bl = Math.floor(performance.now() / 350) % 2 === 0;
    switch (b) {
      case 'FX': return s.mode === 'fx'; case 'SEL': return s.grab; case 'ENV': return s.env.on; case 'LFO': return s.mode === 'lfo';
      case 'EDIT': return s.mode === 'edit'; case 'GLO': return s.mode === 'glo'; case 'HOME': return s.bt && bl; case 'SAVE': return performance.now() - (this.savedAt || -1e4) < 900;
      case 'ARP': return s.arp.on; case 'SEQ': return s.seq.on; case 'PLAY': return s.seq.play || s.seq.rec || (s.seq.on && bl); case 'REC': return s.seq.rec && (!this.hold.rec || bl);
      case 'OCT-': case 'OCT+': { const n = b === 'OCT-' ? -s.oct : s.oct; if (this.hold[b]) return bl; return n >= 3 || (n === 2 && Math.floor(performance.now() / 180) % 2 === 0) || (n === 1 && Math.floor(performance.now() / 500) % 2 === 0); }
    }
    return false;
  }
  keyLed(i) {
    const s = this.s, bl = Math.floor(performance.now() / 300) % 2 === 0, m = LOW + i + s.oct * 12 + s.tr;
    if (this.held.has(i)) return 2;
    if (s.mode === 'edit') { const b = BLACK.indexOf(i); if (b >= 0 && b < 10) { const x = SECT[b]; return (x === s.sec || (x === 'MONO' && s.mono) || (x === 'POLY' && !s.mono)) ? 1 : bl ? 3 : 0; } }
    if (s.mode === 'seq' && s.seq.on) { const w = WHITE.indexOf(i); if (w < 0) return 0; if (w === s.seq.step && (s.seq.play || s.seq.rec)) return bl || s.seq.play ? 2 : 0; return this.pats[s.seq.pat][w]?.n.length ? 1 : 0; }
    return this.lit.has(m) ? 2 : 0;
  }
}
