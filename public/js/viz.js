import { ALG } from './voices.js';
import { NOTE, nameOf, FXN, WHITE } from './device.js';
export const C = { ink: '#15302d', car: '#e4561b', mod: '#0b8a83', hi: '#ffc928', line: '#a9bdb7', paper: '#f4f8f6', lcd: '#122b28', lcdt: '#dcebe6' };
const font = (s, w = 600) => `${w} ${s}px Archivo, sans-serif`;
const TAU = Math.PI * 2;
const text = (x, s, a, b, sz, col, al = 'left', w = 600) => { x.font = font(sz, w); x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, a, b); };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const rmsOn = (e, buf) => { if (!e.ctx) return 0; e.an.getFloatTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i += 4) m = Math.max(m, Math.abs(buf[i])); return m; };
const buf = new Float32Array(4096); let fq = null;

export function scope(x, w, h, e, col, n = 700, mid = h / 2) {
  const pk = rmsOn(e, buf); let s = 0;
  for (let i = 1; i < 2600; i++) if (buf[i - 1] <= 0 && buf[i] > 0) { s = i; break; }
  const g = pk > .001 ? Math.min(1 / pk, 5) * h * .42 * Math.min(1, pk * 14) : 0;
  x.beginPath(); for (let i = 0; i < w; i++) { const y = mid - buf[s + Math.floor(i / w * n)] * g; i ? x.lineTo(i, y) : x.moveTo(i, y); }
  x.strokeStyle = col; x.lineWidth = 2.5; x.lineJoin = 'round'; x.stroke(); return pk;
}

export function algorithm(x, w, h, n, v, dark, sel = -1) {
  const a = ALG[n], depth = i => a.mods.reduce((d, m, t) => m.includes(i) ? Math.max(d, depth(t) + 1) : d, 0), pos = {}; let col = 0;
  const place = i => { const ch = a.mods[i].filter(m => !(m in pos)); if (!ch.length) return pos[i] = { x: col++, y: depth(i) }; pos[i] = { x: 0, y: depth(i) }; const xs = ch.map(m => place(m).x); pos[i].x = xs.reduce((p, q) => p + q) / xs.length; return pos[i]; };
  a.car.forEach((c, i) => c && place(i));
  const dm = Math.max(...Object.values(pos).map(p => p.y)) + 1, z = Math.min(34, h / (dm * 1.45 + .4), w / (col * 1.5 + .8));
  const X = p => w / 2 + (p.x - (col - 1) / 2) * z * 1.5, Y = p => h - z * .95 - p.y * z * 1.45;
  x.lineWidth = 2; x.strokeStyle = dark ? '#7ba39b' : C.ink;
  a.mods.forEach((m, t) => m.forEach(s => { x.beginPath(); x.moveTo(X(pos[s]), Y(pos[s])); x.lineTo(X(pos[t]), Y(pos[t])); x.stroke(); }));
  x.beginPath(); const xs = a.car.map((c, i) => c ? X(pos[i]) : null).filter(q => q !== null), by = h - z * .28;
  xs.forEach(q => { x.moveTo(q, h - z * .9); x.lineTo(q, by); }); x.moveTo(Math.min(...xs) - z * .3, by); x.lineTo(Math.max(...xs) + z * .3, by); x.stroke();
  const p = pos[a.fd], q = pos[a.fs]; x.setLineDash([3, 3]); x.beginPath(); const rx = X(p) + z * .75;
  x.moveTo(X(q), Y(q) + z * .3); x.lineTo(rx, Y(q) + z * .3); x.lineTo(rx, Y(p) - z * .62); x.lineTo(X(p), Y(p) - z * .62); x.lineTo(X(p), Y(p) - z * .4); x.stroke(); x.setLineDash([]);
  for (const i in pos) {
    const s = z * .92, c = pos[i], off = v && (v.ops[i].level < 1 || v.ops[i].mute); x.globalAlpha = 1; rr(x, X(c) - s / 2, Y(c) - s / 2, s, s, a.car[i] ? s / 2 : 3);
    x.fillStyle = off ? (dark ? '#2f4a46' : '#cfdbd7') : a.car[i] ? C.car : C.mod; x.fill(); if (+i === sel) { x.strokeStyle = C.hi; x.lineWidth = 3; x.stroke(); x.lineWidth = 2; }
    text(x, String(+i + 1), X(c), Y(c) + 1, s * .55, off && !dark ? C.ink : '#fff', 'center', 700);
  }
}

// ---------- device screen (240 x 240)
export function screen(x, d) {
  const s = d.s, now = performance.now(), W = 240; x.fillStyle = C.lcd; x.fillRect(0, 0, W, W);
  text(x, d.vname(), 10, 17, 15, C.lcdt); x.strokeStyle = '#4c6d67'; x.lineWidth = 1.5; x.strokeRect(207, 11, 20, 11); x.fillStyle = '#8fc2b7'; x.fillRect(209, 13, 13, 7); x.fillRect(228, 14, 2, 5);
  x.fillStyle = '#2c4f4a'; x.fillRect(0, 32, W, 1.5);
  const pages = d.pages(), pg = Math.min(s.page, pages.length - 1), P = pages[pg] || []; let foot = 'Home';
  if (now - (d.algAt || -1e4) < 1600 && s.mode !== 'edit') { x.save(); x.translate(10, 40); algorithm(x, 220, 160, s.voice.alg, s.voice, true); x.restore(); foot = 'Algorithm ' + (s.voice.alg + 1); }
  else if (s.mode === 'home') { x.save(); x.beginPath(); x.rect(0, 34, W, 170); x.clip(); x.fillStyle = '#23443f'; x.fillRect(0, 119, W, 1); scope(x, W, 160, d.e, C.hi, 900, 119); x.restore(); if (s.arp.on) foot = 'Home, ARP on'; if (s.seq.on) foot = 'Home, SEQ on'; }
  else if (s.mode === 'fx') {
    s.order.forEach((f, i) => { const a = 8 + (i % 3) * 76, b = 42 + (i / 3 | 0) * 48, on = s.fx[f].on; rr(x, a, b, 72, 40, 5); x.fillStyle = on ? '#8fd6c9' : '#24453f'; x.fill(); if (i === s.fxSel) { x.strokeStyle = s.grab ? C.car : C.hi; x.lineWidth = 3; x.stroke(); } text(x, FXN[f], a + 36, b + 21, 13, on ? C.lcd : C.lcdt, 'center'); });
    params(x, P, 142, 60); foot = FXN[s.order[s.fxSel]];
  } else {
    if (s.mode === 'env') { adsr(x, 14, 44, 212, 88, s.env, C.hi, '#23443f'); params(x, P, 142, 60); foot = 'Envelope ' + (s.env.on ? 'on' : 'off'); }
    else if (s.mode === 'edit' && s.sec === 'GLO') { x.save(); x.translate(20, 38); algorithm(x, 200, 100, s.voice.alg, s.voice, true); x.restore(); params(x, P, 142, 60); }
    else if (s.mode === 'edit' && /^OP/.test(s.sec)) {
      const n = +s.sec[2] - 1, o = s.voice.ops[n], c = ALG[s.voice.alg].car[n]; x.save(); x.translate(6, 38); algorithm(x, 92, 98, s.voice.alg, s.voice, true, n); x.restore();
      if (pg === 1 || pg === 2) opEnv(x, 106, 48, 124, 80, o, c ? C.car : C.mod); else { text(x, s.sec, 110, 62, 24, '#fff', 'left', 700); text(x, c ? 'Carrier' : 'Modulator', 110, 88, 16, c ? '#ff8a57' : '#4fd0c5'); text(x, 'x ' + ((o.coarse || .5) * (1 + o.fine / 100)).toFixed(2), 110, 112, 16, C.lcdt); }
      params(x, P, 142, 60);
    } else if (s.mode === 'seq') { grid(x, 10, 42, 220, 88, d, true); params(x, P, 142, 60); }
    else if (s.mode === 'lfo') { lfoW(x, 10, 46, 220, 80, s.voice.lfo, now); params(x, P, 142, 60); }
    else params(x, P, 54, 130);
    foot = { env: foot, lfo: 'LFO', edit: s.sec === 'PIT' ? 'Pitch envelope' : s.sec === 'GLO' ? 'Voice global' : s.sec, glo: 'Global', arp: 'Arpeggio', seq: s.seq.rec ? 'Seq recording' : 'Sequencer' }[s.mode];
    if (pages.length > 1) foot = `${pg + 1}/${pages.length} ${foot}`;
  }
  x.fillStyle = '#1d3d38'; x.fillRect(0, 210, W, 30); text(x, foot, 120, 226, 14, C.lcdt, 'center');
  if (d.pop && now - d.pop.at < 1000) { x.font = font(18, 700); const w = Math.min(228, x.measureText(d.pop.t).width + 32); rr(x, 120 - w / 2, 92, w, 46, 8); x.fillStyle = C.hi; x.fill(); text(x, d.pop.t, 120, 116, 18, C.lcd, 'center', 700); }
}
function params(x, P, y, h) {
  P.forEach((p, i) => { if (!p) return; const a = 6 + i * 57.5; rr(x, a, y, 55, h, 5); x.fillStyle = '#1d3d38'; x.fill(); let z = 11.5; x.font = font(z, 500); while (x.measureText(p.l).width > 52 && z > 7) x.font = font(z -= .5, 500); text(x, p.l, a + 27.5, y + 14, z, '#a6c9c1', 'center', 500);
    const v = String(p.f(p.get())); z = 17; x.font = font(z, 700); while (x.measureText(v).width > 51 && z > 8) x.font = font(z -= .5, 700); text(x, v, a + 27.5, y + 34, z, '#fff', 'center', 700);
    if (p.max > p.min) { x.fillStyle = '#35605a'; x.fillRect(a + 6, y + h - 10, 43, 3); x.fillStyle = C.hi; x.fillRect(a + 6, y + h - 10, 43 * (p.get() - p.min) / (p.max - p.min), 3); } });
}
function adsr(x, a, b, w, h, e, col, base) {
  const A = 6 + e.a / 100 * w * .26, D = 6 + e.d / 100 * w * .24, R = 6 + e.r / 100 * w * .26, S = w * .16, y = v => b + h - v * h; x.strokeStyle = base; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a, b + h); x.lineTo(a + w, b + h); x.stroke();
  x.beginPath(); x.moveTo(a, y(0)); x.lineTo(a + A, y(1)); x.lineTo(a + A + D, y(e.s / 100)); x.lineTo(a + A + D + S, y(e.s / 100)); x.lineTo(a + A + D + S + R, y(0)); x.strokeStyle = col; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke(); return [A, D, S, R];
}
function opEnv(x, a, b, w, h, o, col) {
  const y = l => b + h - l / 99 * h, t = r => 6 + (99 - r) / 99 * (w / 4 - 4); let q = a; x.beginPath(); x.moveTo(q, y(o.l[3])); for (let i = 0; i < 4; i++) { if (i === 3) { q += 8; x.lineTo(q, y(o.l[2])); } q += t(o.r[i]) * .85; x.lineTo(q, y(o.l[i])); } x.strokeStyle = col; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke();
}
function lfoW(x, a, b, w, h, l, now) {
  const f = p => { p = ((p % 1) + 1) % 1; return [p < .5 ? 4 * p - 1 : 3 - 4 * p, 1 - 2 * p, 2 * p - 1, p < .5 ? 1 : -1, Math.sin(TAU * p), Math.sin(Math.floor(p * 8) * 47)][l.wave]; };
  x.beginPath(); for (let i = 0; i < w; i++) { const y = b + h / 2 - f(i / w * (1 + l.speed / 16) + now / 4000) * h * .4; i ? x.lineTo(a + i, y) : x.moveTo(a, y); } x.strokeStyle = C.hi; x.lineWidth = 2.5; x.stroke();
}
function grid(x, a, b, w, h, d, dark) {
  const q = d.s.seq, p = d.pats[q.pat], g = 4, cw = (w - 7 * g) / 8, ch = (h - g) / 2;
  for (let i = 0; i < 16; i++) { const X = a + (i % 8) * (cw + g), Y = b + (i / 8 | 0) * (ch + g), st = p[i], cur = i === q.step && (q.play || q.rec); rr(x, X, Y, cw, ch, 4); x.fillStyle = st?.n.length ? C.mod : dark ? '#24453f' : '#d3e0db'; x.fill(); if (cur) { x.strokeStyle = q.rec ? C.car : C.hi; x.lineWidth = 3.5; x.stroke(); }
    if (st?.n.length) text(x, st.n.length > 1 ? st.n.length + ' keys' : nameOf(st.n[0]), X + cw / 2, Y + ch / 2 + 1, Math.min(13, cw * .42), '#fff', 'center', 700); else text(x, String(i + 1), X + cw / 2, Y + ch / 2 + 1, 11, dark ? '#6d9189' : '#4d6963', 'center', 500); }
}

// ---------- lesson panels
export const VIZ = {
  wave(x, w, h, d, st) {
    const last = st.last; scope(x, w, h - 26, d.e, C.car, 900, (h - 26) / 2 + 24);
    if (last) { const f = 440 * Math.pow(2, (last - 69) / 12); text(x, nameOf(last), 0, 12, 20, C.ink, 'left', 700); text(x, `${f < 1000 ? f.toFixed(0) : f.toFixed(0)} vibrations each second`, w, 12, 14, C.ink, 'right', 500); } else text(x, 'Play a key to see its wave.', 0, 12, 14, C.ink, 'left', 500);
  },
  clock(x, w, h, d, st) {
    const r = h / 2 - 17, cx = Math.min(w * .3, r + 24), cy = h / 2, set = st.set || [], held = [...new Set([...d.held.values(), ...d.lit.keys()].map(m => m % 12))].sort((a, b) => a - b), pt = (n, q = r) => [cx + Math.sin(n / 12 * TAU) * q, cy - Math.cos(n / 12 * TAU) * q];
    const poly = (ns, col, fill) => { if (ns.length < 2) return; x.beginPath(); ns.forEach((n, i) => x[i ? 'lineTo' : 'moveTo'](...pt(n, r - 14))); x.closePath(); if (fill) { x.globalAlpha = .25; x.fillStyle = col; x.fill(); x.globalAlpha = 1; } x.strokeStyle = col; x.lineWidth = 3; x.stroke(); };
    poly([...set].sort((a, b) => a - b), C.line); poly(held, C.car, true);
    for (let n = 0; n < 12; n++) { const [a, b] = pt(n), on = held.includes(n), in_ = set.includes(n); x.beginPath(); x.arc(a, b, 13, 0, TAU); x.fillStyle = on ? C.car : in_ ? C.hi : '#d3e0db'; x.fill(); text(x, NOTE[n], a, b + 1, 12, on ? '#fff' : C.ink, 'center', in_ || on ? 700 : 500); }
    const L = st.legend || ['One step round the clock is one half step.', '12 half steps make one octave.']; x.font = font(14, 500); const x0 = cx + r + 26; let y = Math.max(16, h / 2 - L.length * 20);
    L.forEach(l => { let ln = ''; l.split(' ').forEach(q => { x.font = font(14, 500); if (x.measureText(ln + q).width > w - x0) { text(x, ln, x0, y, 14, C.ink, 'left', 500); y += 18; ln = ''; } ln += q + ' '; }); text(x, ln, x0, y, 14, C.ink, 'left', 500); y += 26; });
  },
  beat(x, w, h, d, st) {
    const b = st.beat, mx = w * .28, px = w * .2; x.fillStyle = '#d3e0db'; x.fillRect(0, h * .3, w, h * .4); x.fillStyle = C.ink; x.fillRect(mx - 1.5, h * .12, 3, h * .76);
    if (!b) { text(x, 'Press "Start the beat".', w / 2, h / 2, 15, C.ink, 'center', 600); return; }
    const T = d.e.now - d.e.lag, pos = (T - b.t0) / b.spb;
    for (let i = Math.max(0, Math.floor(pos - 2)); i < pos + 5; i++) { const X = mx + (i - pos) * px, bar = i % 4 === 0; if (X > -20 && X < w + 20) { x.beginPath(); x.arc(X, h / 2, bar ? 15 : 11, 0, TAU); x.fillStyle = i < 4 ? '#9fb5ae' : bar ? C.mod : '#58a59f'; x.fill(); text(x, String(i % 4 + 1), X, h / 2 + 1, 13, '#fff', 'center', 700); if (b.div === 2 && i >= 4) { x.beginPath(); x.arc(X + px / 2, h / 2, 6, 0, TAU); x.fillStyle = '#58a59f'; x.fill(); } } }
    b.hits.forEach(k => { const X = mx + (k.p - pos) * px; if (X > 0) { x.fillStyle = k.ok ? C.car : '#8b3a5e'; x.fillRect(X - 2, h * .72, 4, h * .2); } });
    text(x, pos < 4 ? 'Listen: ' + Math.max(1, 4 - Math.floor(Math.max(0, pos))) : b.msg || 'Play now', w - 4, h * .15, 14, C.ink, 'right', 700);
  },
  adsr(x, w, h, d) { const g = adsr(x, 8, 22, w - 16, h - 48, d.s.env, C.car, C.line); let q = 8; ['Attack', 'Decay', 'Sustain', 'Release'].forEach((l, i) => { text(x, l, Math.min(w - 26, q + g[i] / 2 + 2), i % 2 ? h - 6 : h - 18, 12, C.ink, 'center', 600); q += g[i]; }); },
  spectrum(x, w, h, d) {
    const e = d.e; let any = false; if (e.ctx) { fq ||= new Float32Array(e.an.frequencyBinCount); e.an.getFloatFrequencyData(fq); const hz = e.ctx.sampleRate / e.an.fftSize, n = Math.floor(w / 3); for (let i = 0; i < n; i++) { const f0 = 80 * Math.pow(100, i / n), f1 = 80 * Math.pow(100, (i + 1) / n); let m = -120; for (let k = Math.floor(f0 / hz); k <= Math.ceil(f1 / hz); k++) m = Math.max(m, fq[k]); const v = Math.max(0, (m + 92) / 78); if (v > .03) any = true; x.fillStyle = C.car; x.fillRect(i * 3, h - 22 - v * (h - 30), 2, v * (h - 30)); } }
    x.fillStyle = C.line; x.fillRect(0, h - 22, w, 1.5); text(x, 'Low, dark', 0, h - 8, 12, C.ink, 'left', 600); text(x, 'High, bright', w, h - 8, 12, C.ink, 'right', 600); if (!any) text(x, 'Play a key to see its parts.', w / 2, h / 2 - 10, 14, C.ink, 'center', 500);
  },
  fm(x, w, h, d, st) {
    const o = d.s.voice.ops, m = o[1], ratio = (m.coarse || .5) * (1 + m.fine / 100) / ((o[0].coarse || .5) * (1 + o[0].fine / 100)), on = !m.mute && m.level > 0, g = on ? Math.pow(2, (m.level - 99) / 8) : 0; fmPair(x, w, h, ratio, g * 12.57, performance.now() / 6000, on ? .25 + .75 * m.level / 99 : 0);
  },
  algo(x, w, h, d) { algorithm(x, w * .55, h, d.s.voice.alg, d.s.voice, false, d.s.mode === 'edit' && /^OP/.test(d.s.sec) ? +d.s.sec[2] - 1 : -1); const X = w * .6; text(x, 'Algorithm ' + (d.s.voice.alg + 1), X, h * .2, 17, C.ink, 'left', 700); [[C.car, 'Carrier: you hear it', 11], [C.mod, 'Modulator: it bends', 3]].forEach(([c, t, r], i) => { rr(x, X, h * (.42 + i * .22) - 9, 18, 18, r); x.fillStyle = c; x.fill(); text(x, t, X + 25, h * (.42 + i * .22) + 1, 13, C.ink, 'left', 500); }); text(x, 'Dashed line: feedback', X, h * .88, 13, C.ink, 'left', 500); },
  lfo(x, w, h, d) { const l = d.s.voice.lfo; lfoW(x, 0, 8, w, h - 30, l, performance.now()); text(x, 'LFO: one slow wave that moves the pitch', 0, h - 8, 13, C.ink, 'left', 500); },
  grid(x, w, h, d) { grid(x, 3, 4, w - 6, h - 8, d, false); }
};
export function fmPair(x, w, h, ratio, idx, ph, mamp) {
  const cyc = 4, a = h * .27, b = h * .72; x.lineJoin = 'round'; x.lineWidth = 3;
  x.beginPath(); for (let i = 0; i <= w; i++) { const y = a - Math.sin(TAU * (i / w * cyc * ratio + ph * ratio)) * h * .17 * mamp; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.strokeStyle = C.mod; x.stroke();
  x.beginPath(); for (let i = 0; i <= w; i += .5) { const p = i / w * cyc + ph, y = b - Math.sin(TAU * p + idx * Math.sin(TAU * p * ratio)) * h * .2; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.strokeStyle = C.car; x.stroke();
  text(x, 'Modulator', 0, 8, 12, C.mod, 'left', 700); text(x, 'Carrier, bent by it', 0, h - 6, 12, C.car, 'left', 700);
}
