// Draws the trainer panel and turns touches, mouse, and computer keys into device actions.
import { WHITE, BLACK, SECT, LOW, nn } from './device.js';
import { screen } from './viz.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const LONG = ['OCT-', 'OCT+', 'HOME', 'SAVE', 'REC'], LABEL = { PLAY: 'PLAY<br>STOP' };
const PCK = { a: 0, w: 1, s: 2, e: 3, d: 4, r: 5, f: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };

export class Panel {
  constructor(root, d) {
    this.d = d; this.at = {}; this.keys = []; this.holdKeys = false; this.root = root; this.angle = {};
    const fm = this.fm = el('div', 'fm'), A = (n, c = '') => { const e = el('div', `a-${n} ${c}`); fm.append(e); return e; };
    const lk = A('lk'), sc = A('sc'), kn = A('kn'), oc = A('oc'), bt = A('bt'), ke = this.ke = A('ke');
    ['MASTER', 'SELECT', 'PRESETS', 'ALGORITHM'].forEach(k => lk.append(this.knob(k)));
    ['KNOB1', 'KNOB2', 'KNOB3', 'KNOB4'].forEach(k => kn.append(this.knob(k)));
    this.cv = el('canvas'); this.cv.width = this.cv.height = 480; this.cv.setAttribute('role', 'img'); this.cv.setAttribute('aria-label', 'FM-1 screen'); sc.append(this.cv); this.x = this.cv.getContext('2d'); this.x.scale(2, 2);
    ['OCT-', 'OCT+'].forEach(b => oc.append(this.button(b)));
    ['FX', 'SEL', 'ENV', 'LFO', 'EDIT', 'GLO', 'HOME', 'SAVE', 'ARP', 'SEQ', 'PLAY', 'REC'].forEach(b => bt.append(this.button(b)));
    const tr = this.tr = el('div', 'track'); ke.append(tr);
    for (let i = 0; i < 27; i++) {
      const b = BLACK.indexOf(i), k = el('button', 'key ' + (b >= 0 ? 'up' : 'dn')); k.type = 'button'; k.dataset.i = i; k.tabIndex = -1;
      const left = b >= 0 ? (WHITE.findIndex(w => w > i)) / 16 * 100 : WHITE.indexOf(i) / 16 * 100; k.style.left = b >= 0 ? `calc(${left}% - 3.125%)` : left + '%';
      k.innerHTML = `<i></i><b>${nn(LOW + i)}</b>${b >= 0 && b < 10 ? `<s>${SECT[b]}</s>` : ''}`; k.setAttribute('aria-label', nn(LOW + i) + (b >= 0 && b < 10 ? ', edit key ' + SECT[b] : ''));
      tr.append(k); this.keys.push(k); this.at['K' + i] = k; if (b >= 0 && b < 10) this.at['K:' + SECT[b]] = k;
    }
    const strip = el('div', 'strip');
    this.tHold = this.toggle(strip, 'Hold<span> keys</span>', false, v => { this.holdKeys = v; if (!v) this.releaseAll(); });
    this.tName = this.toggle(strip, '<span>Note </span>names', true, v => fm.classList.toggle('nonames', !v));
    this.tSide = el('button', 'chip side', 'High keys'); this.tSide.type = 'button'; this.tSide.onclick = () => { const hi = ke.scrollLeft < 20; ke.scrollTo({ left: hi ? 999 : 0, behavior: 'smooth' }); }; strip.append(this.tSide);
    ke.addEventListener('scroll', () => { this.tSide.textContent = ke.scrollLeft < 20 ? 'High keys' : 'Low keys'; }, { passive: true });
    this.midiBtn = el('button', 'chip', '<span>Connect my FM-1</span><em>USB</em>'); this.midiBtn.type = 'button'; this.midiBtn.hidden = !navigator.requestMIDIAccess; strip.append(this.midiBtn);
    root.append(fm, strip); this.ghost = el('div', 'ghost'); fm.append(this.ghost);
    const mq = matchMedia('(max-width: 899px)'), place = () => { const o = [this.at['OCT-'], this.at['OCT+']]; if (mq.matches) strip.prepend(...o); else oc.append(...o); }; mq.addEventListener('change', place); place();
    this.bindKeys(); this.bindPC();
  }
  toggle(p, t, v, f) { const b = el('button', 'chip', t); b.type = 'button'; const set = x => { v = x; b.setAttribute('aria-pressed', v); f(v); }; b.onclick = () => set(!v); p.append(b); setTimeout(() => b.setAttribute('aria-pressed', v)); return { set, get: () => v }; }
  tap(b) { const h = b === 'REC' ? 'rec' : b; if (this.d.hold[h]) this.d.unhold(b); else this.d.press(b); }

  knob(n) {
    const w = el('div', 'knob' + (n === 'ALGORITHM' ? ' alg' : '')), k = el('div', 'cap'); w.append(el('span', '', n), k); k.append(el('i')); this.at[n] = k; this.angle[n] = n === 'MASTER' ? 0 : -40;
    k.tabIndex = 0; k.setAttribute('role', 'slider'); k.setAttribute('aria-label', n); k.setAttribute('aria-valuemin', 0); k.setAttribute('aria-valuemax', 100); k.setAttribute('aria-valuenow', 0);
    let p = null, acc = 0, lt = 0;
    k.addEventListener('pointerdown', e => { e.preventDefault(); k.setPointerCapture(e.pointerId); p = [e.clientX, e.clientY]; acc = 0; lt = e.timeStamp; k.classList.add('on'); });
    k.addEventListener('pointermove', e => {
      if (!p) return; const dv = (e.clientX - p[0]) - (e.clientY - p[1]); p = [e.clientX, e.clientY]; const sp = Math.abs(dv) / Math.max(4, e.timeStamp - lt); lt = e.timeStamp;
      acc += dv; const u = /KNOB|MASTER/.test(n) ? 6 : 16; const c = Math.trunc(acc / u); if (c) { acc -= c * u; this.turn(n, c * (sp > .9 ? 4 : sp > .4 ? 2 : 1)); }
    });
    const up = () => { p = null; k.classList.remove('on'); }; k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
    let wa = 0; k.addEventListener('wheel', e => { e.preventDefault(); wa += e.deltaY; if (Math.abs(wa) >= 30) { this.turn(n, wa < 0 ? 1 : -1); wa = 0; } }, { passive: false });
    k.addEventListener('keydown', e => { const v = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (v) { e.preventDefault(); this.turn(n, v); } });
    return w;
  }
  turn(n, c) { this.angle[n] += c * 12; this.d.turn(n, c); }

  button(n) {
    const b = el('button', 'btn', `<span>${LABEL[n] || n}</span>`); b.type = 'button'; b.setAttribute('aria-label', n === 'PLAY' ? 'PLAY/STOP' : n); this.at[n] = b; let t = null, done = false; const lg = LONG.includes(n);
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); b.focus({ preventScroll: true }); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('in'); done = false; this.downB = (this.downB || new Set()).add(n);
      const o = { 'OCT-': 'OCT+', 'OCT+': 'OCT-' }[n];
      if (o && (this.downB.has(o) || this.d.hold[o])) { this.d.unhold(o); this.d.press('OCTRESET'); this.block = o; done = true; return; }
      if (!lg) { this.tap(n); return; }
      t = setTimeout(() => { done = true; if (!this.d.hold[n === 'REC' ? 'rec' : n]) this.d.long(n); }, 550);
    });
    const up = e => { if (!b.classList.contains('in')) return; b.classList.remove('in'); this.downB?.delete(n); clearTimeout(t); if (this.block === n) { this.block = null; return; } if (lg && !done && e.type === 'pointerup') this.tap(n); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (e.repeat) { if (lg && !done) { done = true; this.d.long(n); } } else { done = false; if (!lg) this.tap(n); } } });
    b.addEventListener('keyup', e => { if ((e.key === 'Enter' || e.key === ' ') && lg && !done) this.tap(n); });
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  }

  bindKeys() {
    const P = new Map(); let tid;
    const find = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.key'); return k ? +k.dataset.i : null; };
    const down = i => { if (this.holdKeys && this.d.held.has(i)) this.d.keyUp(i); else this.d.keyDown(i); };
    const up = i => { if (!this.holdKeys && i !== null) this.d.keyUp(i); };
    this.tr.addEventListener('pointerdown', e => {
      const i = find(e); if (i === null) return; e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
      const b = BLACK.indexOf(i); if (this.d.s.mode === 'edit' && b >= 0 && b < 6) { clearTimeout(tid); tid = setTimeout(() => this.d.muteOp(b), 600); }
      P.set(e.pointerId, i); down(i);
    });
    window.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const i = find(e), o = P.get(e.pointerId); if (i !== o && i !== null) { clearTimeout(tid); up(o); P.set(e.pointerId, i); if (!this.holdKeys) down(i); } });
    const end = e => { if (P.has(e.pointerId)) { clearTimeout(tid); up(P.get(e.pointerId)); P.delete(e.pointerId); } };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    this.tr.addEventListener('contextmenu', e => e.preventDefault());
  }
  bindPC() {
    const dn = new Map();
    window.addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const i = PCK[e.key.toLowerCase()]; if (i === undefined || !this.root.offsetParent) return; dn.set(e.key.toLowerCase(), i); this.d.keyDown(i); });
    window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (dn.has(k)) { if (!this.holdKeys) this.d.keyUp(dn.get(k)); dn.delete(k); } });
    window.addEventListener('blur', () => { dn.clear(); if (!this.holdKeys) this.d.quiet(); });
  }
  releaseAll() { this.d.quiet(); }
  focusKeys(ms) { if (!ms.length || this.ke.scrollWidth <= this.ke.clientWidth + 4) return; const W = this.ke.scrollWidth, c = ms.map(m => this.keys[m - LOW]).filter(Boolean).map(k => k.offsetLeft + k.offsetWidth / 2); if (!c.length) return; const mid = (Math.min(...c) + Math.max(...c)) / 2; const l = this.ke.scrollLeft; if (Math.min(...c) < l + 12 || Math.max(...c) > l + this.ke.clientWidth - 12) this.ke.scrollTo({ left: Math.min(W, mid - this.ke.clientWidth / 2), behavior: 'smooth' }); }

  draw(targets = [], hide) {
    screen(this.x, this.d);
    this.keys.forEach((k, i) => { const l = String(this.d.keyLed(i)); if (k.dataset.l !== l) k.dataset.l = l; });
    this.fm.classList.toggle('editing', this.d.s.mode === 'edit');
    for (const n in this.at) {
      const e = this.at[n]; if (n[0] === 'K' && (n[1] === ':' || !isNaN(n[1]))) { if (n[1] !== ':') continue; } else if (n in this.angle) { const a = n === 'MASTER' ? -150 + this.d.s.vol * 3 : this.angle[n]; if (e._a !== a) { e._a = a; e.style.setProperty('--a', a + 'deg'); if (n === 'MASTER') e.setAttribute('aria-valuenow', this.d.s.vol); } } else e.classList.toggle('lit', !!this.d.led(n));
    }
    const T = new Set(hide ? [] : targets.map(t => typeof t === 'number' ? 'K' + (t - LOW) : t));
    for (const n in this.at) if (!n.startsWith('K:')) { const e = this.at[n]; let on = T.has(n); if (!on && e.classList.contains('up')) { const s = SECT[BLACK.indexOf(+e.dataset.i)]; on = T.has('K:' + s); } e.classList.toggle('target', on); }
    this.ke.classList.toggle('target', T.has('KEYS'));
    if (this.d.s.mode !== 'home') { const p = this.d.curPage(); ['KNOB1', 'KNOB2', 'KNOB3', 'KNOB4'].forEach((k, i) => { const t = p[i] ? p[i].l + ' ' + p[i].f(p[i].get()) : 'not used'; if (this.at[k]._t !== t) { this.at[k]._t = t; this.at[k].setAttribute('aria-valuetext', t); } }); }
  }
  point(n) { const e = typeof n === 'number' ? this.keys[n - LOW] : this.at[n]; if (!e) return; const r = e.getBoundingClientRect(), f = this.fm.getBoundingClientRect(); this.ghost.style.transform = `translate(${r.left - f.left + r.width / 2}px,${r.top - f.top + r.height * .6}px)`; this.ghost.classList.add('show'); }
  unpoint() { this.ghost.classList.remove('show', 'dn'); }
}
