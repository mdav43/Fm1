import { Engine } from './audio.js';
import { Device, LOW, WHITE, BLACK, SECT, nn, nameOf, store } from './device.js';
import { Panel } from './panel.js';
import { STAGES, CHORD_NAMES } from './lessons.js';
import { VIZ, fmPair } from './viz.js';

const $ = (s, r = document) => r.querySelector(s), eng = new Engine(), dev = new Device(eng), bench = $('#bench'), les = $('#lesson'), cont = $('#contents');
const panel = new Panel(bench, dev), sleep = ms => new Promise(r => setTimeout(r, ms));
const prog = Object.assign({ done: {}, quiz: {}, open: false, last: '1/1' }, store.get('fm1.progress') || {}), save = () => store.set('fm1.progress', prog);
const unlocked = s => prog.open || s === 0 || prog.quiz[s - 1];
const st = { S: 0, L: 0, i: 0, kind: '', step: null, prog: 0, done: false, wrong: 0, mem: {}, demo: 0, last: null, beat: null };
let wakeErr = '';
const wake = () => eng.start().catch(e => { wakeErr = 'Sound did not start. Reload the page, then tap a key.'; console.error(e); const n = $('.err'); if (n) n.textContent = wakeErr; });
['pointerup', 'pointerdown', 'keydown'].forEach(t => window.addEventListener(t, wake, { capture: true }));

// ---------------- contents page
function contents() {
  stopStep(); dev.reset(); document.title = 'Learn the FM-1: synth and music theory course';
  $('#play').hidden = true; cont.hidden = false; const n = Object.keys(prog.done).length, all = STAGES.reduce((a, s) => a + s.lessons.length, 0);
  cont.innerHTML = `<header><h1>Learn the FM-1</h1><p>Ten stages. Each one uses only what you learned before it. You start with one key and finish with your own loop. You practise on a working trainer, so you can learn with or without the synth next to you.</p>
  <a class="go" href="#/${prog.last}">${n ? 'Continue the course' : 'Start the course'}</a> <a class="alt" href="#/free">Free play</a>${n ? `<p class="count">${n} of ${all} lessons done</p>` : ''}</header>
  <figure><canvas id="hero"></canvas><figcaption>This is FM: one wave bends another. Move the sliders. By stage 7 you will know why it works.</figcaption>
  <label>Ratio <input type="range" id="hr" min="0.5" max="8" step="0.25" value="2"></label><label>Depth <input type="range" id="hd" min="0" max="6" step="0.05" value="1.6"></label></figure>
  <ol class="stages">${STAGES.map((s, i) => { const u = unlocked(i); return `<li class="${u ? '' : 'locked'} ${prog.quiz[i] ? 'passed' : ''}"><h2>${s.title}</h2><p>${s.goal}</p>${u ? `<ul>${s.lessons.map((l, j) => `<li><a href="#/${i + 1}/${j + 1}" class="${prog.done[i + '.' + j] ? 'done' : ''}">${l.title}${prog.done[i + '.' + j] ? '<span> done</span>' : ''}</a></li>`).join('')}<li><a href="#/${i + 1}/check" class="${prog.quiz[i] ? 'done' : ''}">Check${prog.quiz[i] ? '<span> passed</span>' : ''}</a></li></ul>` : `<p class="lock">Pass the check in stage ${i} to open this.</p>`}</li>`; }).join('')}</ol>
  <footer><p><button class="link" id="openall">${prog.open ? 'Lock stages again' : 'Open all stages'}</button> <button class="link" id="wipe">Reset my progress</button></p>
  <p>Unofficial course. It is not made or approved by M-VAVE. Control names and pages follow the FM-1 manual (August 2026). The trainer sounds and screen are our own and differ from the real unit. Progress stays in this browser.</p></footer>`;
  $('#openall').onclick = () => { prog.open = !prog.open; save(); const y = scrollY; contents(); scrollTo(0, y); };
  $('#wipe').onclick = e => { if (e.target.dataset.sure) { Object.assign(prog, { done: {}, quiz: {}, last: '1/1' }); save(); contents(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to delete progress'; } };
}

// ---------------- lessons
function route() {
  const h = location.hash.replace(/^#\/?/, ''); if (!h) return contents();
  if (h === 'free') return free();
  const [a, b] = h.split('/'), S = +a - 1; if (!STAGES[S] || !unlocked(S)) { location.hash = ''; return; }
  if (b !== 'check' && !STAGES[S].lessons[+b - 1]) { location.hash = ''; return; }
  prog.last = h; save(); cont.hidden = true; $('#play').hidden = false; scrollTo(0, 0); st.S = S; stopStep();
  document.title = STAGES[S].title + ': Learn the FM-1';
  if (b === 'check') return quiz(0);
  st.L = +b - 1; st.kind = 'lesson'; const l = lesson(); panel.tHold.set(false); panel.tName.set(l.start.names !== false); st.last = null; dev.reset(l.start); step(0);
}
const lesson = () => STAGES[st.S].lessons[st.L];
const top = (t, n, i) => `<nav><a href="#">All stages</a><span>Stage ${st.S + 1}, ${STAGES[st.S].title}</span></nav><h1>${t}</h1>${n > 1 ? `<div class="dots" role="img" aria-label="Step ${i + 1} of ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}</div>` : ''}`;

function stopStep() { st.demo++; st.step = null; st.beat = null; panel.unpoint(); }
function step(i) {
  stopStep(); dev.quiet(); const l = lesson(), s = l.steps[i]; Object.assign(st, { i, step: s, prog: 0, done: !s.do, wrong: 0, mem: {}, viz: s.viz || l.viz, opt: l.vizOpt || {} });
  if (panel.holdKeys && !s.do?.chord && !s.do?.chords) panel.tHold.set(false);
  les.innerHTML = `${top(l.title, l.steps.length, i)}<p class="say">${s.t}</p>${st.viz ? '<canvas class="viz"></canvas>' : ''}<div class="task"></div>${s.hw ? `<p class="hw">${s.hw}</p>` : ''}<p class="err">${wakeErr}</p><div class="acts"><button class="back" type="button" ${i || st.L || st.S ? '' : 'disabled'}>Back</button><button class="show" type="button" ${s.do && !s.do.beat ? '' : 'hidden'}>Show me</button><button class="next" type="button"></button></div>`;
  $('.back', les).onclick = () => i ? step(i - 1) : history.back(); $('.show', les).onclick = () => demo(); $('.next', les).onclick = next; les.scrollTop = 0; task();
  const t = targets(); panel.focusKeys(t.filter(x => typeof x === 'number'));
}
function next() {
  const l = lesson(); if (st.i < l.steps.length - 1) return step(st.i + 1);
  prog.done[st.S + '.' + st.L] = 1; save(); location.hash = `#/${st.S + 1}/${st.L + 1 < STAGES[st.S].lessons.length ? st.L + 2 : 'check'}`;
}
const chordName = c => CHORD_NAMES.get(c) || c.map(nn).join(' ');
function targets() {
  const s = st.step; if (!s || st.done) return []; const d = s.do;
  if (d.notes) return s.blind && st.wrong < 3 ? [] : [d.notes[st.prog]]; if (d.chord) return d.chord; if (d.chords) return d.chords[st.prog]; if (d.press) return [d.press]; if (d.turn) return [d.turn]; return s.target || [];
}
function task(msg = '') {
  const b = $('.task', les), s = st.step; if (!b || !s) return; const d = s.do, n = $('.next', les); n.textContent = st.done ? (st.i === lesson().steps.length - 1 ? 'Finish lesson' : 'Next') : 'Skip'; n.classList.toggle('ready', st.done); b.classList.toggle('ok', st.done && !!d);
  if (!d) { b.hidden = true; return; }
  const pills = (a, f) => `<div class="pills">${a.map((x, k) => `<b class="${st.done || k < st.prog ? 'd' : k === st.prog ? 'c' : ''}">${f(x)}</b>`).join('')}</div>`; let h = '';
  if (d.notes) h = s.blind && !st.done ? pills(d.notes, nn) : pills(d.notes, d.notes.some(m => d.notes.some(q => q !== m && q % 12 === m % 12)) ? nameOf : nn);
  else if (d.chord) h = pills([d.chord], c => CHORD_NAMES.has(c) ? `${chordName(c)}: ${c.map(nn).join(' ')}` : c.map(nn).join(' and ') + ' together'); else if (d.chords) h = pills(d.chords, chordName);
  else if (d.free) h = `<p>Keys played: ${Math.min(st.prog, d.free)} of ${d.free}</p>`; else if (d.count) h = `<p>${d.label}: ${Math.min(st.prog, d.n)} of ${d.n}</p>`;
  else if (d.press) h = `<p>Press ${d.press}</p>`; else if (d.turn) h = `<p>Turn ${d.turn}</p>`; else if (d.cond) h = `<p>${d.cond}</p>`;
  else if (d.beat) h = `<p>${d.beat.div === 2 ? 'Two notes for each click' : 'One note for each click'}, ${d.beat.bpm} BPM</p>${st.done ? '' : `<button type="button" class="beat">${st.beat ? 'Stop the beat' : 'Start the beat'}</button>`}`;
  const tip = !st.done && s.tip && matchMedia('(pointer:fine)').matches ? s.tip : ''; b.innerHTML = h + (st.done ? '<p class="fb">Done.</p>' : msg || tip ? `<p class="fb">${msg || tip}</p>` : '');
  if (d.beat && !st.done) $('.beat', b).onclick = () => st.beat ? (st.beat = null, task()) : startBeat();
}
function finish() { if (st.done) return; st.done = true; st.beat = null; task(); if (panel.holdKeys) setTimeout(() => dev.quiet(), 900); if (matchMedia('(max-width:899px)').matches) $('.acts', les).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }

dev.on(ev => {
  if (ev.type === 'note' || ev.type === 'auto') st.last = ev.m;
  if (ev.type === 'reset' || !st.step || (st.demoing && !window.__count)) return; const s = st.step, d = s.do; if (!d) return;
  if (ev.type === 'note' && st.beat) hit(ev.t); if (st.done) return;
  const shifted = (dev.s.oct || dev.s.tr) && !s.okShift, reset = 'The keyboard is shifted. Set the octave and transpose to 0: long-press OCT-, then tap OCT+.';
  if (d.press && ev.type === 'press' && ev.b === d.press) return finish();
  if (d.turn && ev.type === 'turn' && ev.c === d.turn) { if (++st.prog >= 4) finish(); return; }
  if (d.count && (ev.type === d.count || (ev.type === 'param' && ev.id === d.count))) { st.prog++; return st.prog >= d.n ? finish() : task(); }
  if (d.cond && d.fn(dev, { ev: ev.type, ...ev, mem: st.mem })) return finish();
  if (ev.type !== 'note') return;
  if (d.free) { if (d.white && [1, 3, 6, 8, 10].includes((ev.m - dev.s.tr) % 12)) return; st.prog++; return st.prog >= d.free ? finish() : task(); }
  if (d.notes) {
    const w = d.notes[st.prog]; if (ev.m === w) { st.prog++; st.wrong = 0; if (st.prog >= d.notes.length) return finish(); task(); panel.focusKeys(targets()); }
    else { st.wrong++; task(shifted ? reset : ev.m % 12 === w % 12 ? `Right name, wrong octave. Play the ${ev.m < w ? 'higher' : 'lower'} ${nn(w)}.` : `That was ${nn(ev.m)}. Play ${nn(w)}.${st.wrong > 1 && s.blind ? ' ' + s.blind : ''}`); }
  }
  const c = d.chord || d.chords?.[st.prog]; if (c) {
    const h = new Set([...dev.held.values()].map(m => m % 12)), w = new Set(c.map(m => m % 12)); if (h.size === w.size && [...w].every(x => h.has(x))) { st.prog++; if (d.chord || st.prog >= d.chords.length) finish(); else { task(); if (panel.holdKeys) setTimeout(() => dev.quiet(), 700); panel.focusKeys(targets()); } }
    else if ([...h].some(x => !w.has(x))) task(shifted ? reset : `Release ${[...h].filter(x => !w.has(x)).map(nn).join(' ')}. Play only ${c.map(nn).join(' ')}.`);
  }
});

// ---------------- beat game
async function startBeat() {
  await eng.start(); const { bpm, div } = st.step.do.beat, spb = 60 / bpm, b = st.beat = { t0: eng.now + .25, spb, div, hits: [], n: 0, msg: '' }; task(); dev.s.arp.on && dev.press('ARP');
  const id = setInterval(() => { if (st.beat !== b) return clearInterval(id); while (b.t0 + b.n * spb < eng.now + .15) { eng.click(b.t0 + b.n * spb, b.n % 4 === 0); b.n++; } }, 30);
}
function hit(t) {
  const b = st.beat, p = (t - eng.lag - b.t0) / b.spb; if (p < 3.6) return; const g = 1 / b.div, near = Math.round(p / g) * g, e = (p - near) * b.spb, ok = Math.abs(e) <= (b.div === 2 ? .1 : .12) && !b.hits.some(h => h.ok && h.near === near);
  b.hits.push({ p, ok, near }); b.msg = ok ? 'In time' : e > 0 ? 'A little late' : 'A little early'; const last = b.hits.slice(-8); if (last.length === 8 && last.filter(h => h.ok).length >= 6) finish();
}

// ---------------- demo: moves the controls and plays the keys
async function demo() {
  await eng.start(); const s = st.step, d = s.do, my = ++st.demo, live = () => st.demo === my, snap = JSON.stringify(dev.s), pats = JSON.stringify(dev.pats), btn = $('.show', les);
  let a = s.demo; if (!a) a = d.notes ? d.notes.map(m => ['key', m]) : d.chord ? [['keys', d.chord, 1100]] : d.chords ? d.chords.map(c => ['keys', c, 1000]) : d.press ? [['press', d.press]] : [];
  st.demoing = true; btn.disabled = true; btn.textContent = 'Watch'; dev.quiet(); const T = window.__fast || 1, ms = n => sleep(n * T), kd = (m, raw) => (m - LOW), down = [];
  const pt = async (n, w = 240) => { panel.point(n); if (typeof n === 'number') panel.focusKeys([n]); await ms(w); panel.ghost.classList.add('dn'); };
  for (const [k, x, y] of a) {
    if (!live()) break; panel.ghost.classList.remove('dn');
    if (k === 'key' || k === 'raw') { await pt(x, 150); dev.keyDown(kd(x)); await ms(y || 330); dev.keyUp(kd(x)); await ms(60); }
    else if (k === 'keys') { await pt(x[0], 200); x.forEach(m => dev.keyDown(kd(m))); await ms(y || 700); x.forEach(m => dev.keyUp(kd(m))); await ms(120); }
    else if (k === 'down') { await pt(x); dev.keyDown(kd(x)); down.push(x); await ms(300); } else if (k === 'up') { dev.keyUp(kd(x)); await ms(300); }
    else if (k === 'press') { await pt(x); panel.at[x].classList.add('in'); panel.tap(x); await ms(260); panel.at[x].classList.remove('in'); await ms(260); }
    else if (k === 'long') { await pt(x); panel.at[x].classList.add('in'); await ms(600); dev.long(x); panel.at[x].classList.remove('in'); await ms(300); }
    else if (k === 'sect' || k === 'mute') { const i = BLACK[k === 'mute' ? x - 1 : SECT.indexOf(x)]; await pt(LOW + i); if (k === 'mute') { await ms(500); dev.muteOp(x - 1); } else dev.keyDown(i); await ms(400); }
    else if (/^turn/.test(k)) { await pt(x); const n = Math.abs(y), w = Math.min(120, 1500 / n); for (let i = 0; i < n && live(); i++) { panel.turn(x, Math.sign(y)); await ms(w); } await ms(300); }
    else if (k === 'wait') await ms(x);
  }
  await ms(450); panel.unpoint(); st.demoing = false; down.forEach(m => dev.keyUp(kd(m)));
  if (window.__count) return;
  if (st.step === s) { dev.stopAll(); dev.s = JSON.parse(snap); dev.pats = JSON.parse(pats); dev.s.seq.play = false; dev.hold = { rec: false, 'OCT-': false, 'OCT+': false }; dev.sync(); dev.syncFx(); eng.order(dev.s.order); if (JSON.parse(snap).seq.play) dev.seqPlay(); btn.disabled = false; btn.textContent = 'Show me'; if (!st.done) task('Your turn.'); }
}

// ---------------- stage check
function quiz(i) {
  st.kind = 'quiz'; const Q = STAGES[st.S].quiz, q = Q[i]; les.innerHTML = `${top('Check', Q.length, i)}<p class="say"><b>${q.q}</b></p><div class="opts">${q.a.map((a, k) => `<button type="button" data-k="${k}">${a}</button>`).join('')}</div><p class="why"></p><div class="acts"><button class="back" type="button">Back</button><button class="next ready" type="button" hidden>${i < Q.length - 1 ? 'Next question' : 'Finish stage'}</button></div>`;
  $('.back', les).onclick = () => i ? quiz(i - 1) : (location.hash = `#/${st.S + 1}/${STAGES[st.S].lessons.length}`);
  les.querySelectorAll('.opts button').forEach(b => b.onclick = () => { const ok = +b.dataset.k === q.c; b.classList.add(ok ? 'yes' : 'no'); b.disabled = true; $('.why', les).textContent = ok ? 'Correct. ' + q.why : 'Not this one. Try again.'; if (ok) { les.querySelectorAll('.opts button').forEach(x => x.disabled = true); $('.next', les).hidden = false; } });
  $('.next', les).onclick = () => { if (i < Q.length - 1) return quiz(i + 1); prog.quiz[st.S] = 1; const more = st.S + 1 < STAGES.length; prog.last = more ? `${st.S + 2}/1` : 'free'; save(); passed(more); };
}
function passed(more) {
  const n = STAGES[st.S + 1]; les.innerHTML = `${top(more ? 'Stage complete' : 'Course complete', 0, 0)}<p class="say">${more ? `Next stage: <b>${n.title}</b>. ${n.goal}` : 'You know notes, scales, rhythm, chords, FM synthesis, and patterns. Now make something on your FM-1 each day, even for five minutes.'}</p><div class="acts"><a class="btnl back" href="#">All stages</a><a class="btnl next ready" href="#/${more ? st.S + 2 + '/1' : 'free'}">${more ? 'Start stage ' + (st.S + 2) : 'Free play'}</a></div>`;
}
function free() {
  stopStep(); cont.hidden = true; $('#play').hidden = false; scrollTo(0, 0); st.kind = 'free'; st.opt = {}; st.viz = 'algo'; panel.tHold.set(false); panel.tName.set(true); dev.reset(); document.title = 'Free play: Learn the FM-1';
  les.innerHTML = `<nav><a href="#">All stages</a></nav><h1>Free play</h1><p class="say">All controls work. Nothing is checked.</p><div class="opts row">${[['algo', 'Algorithm'], ['fm', 'OP2 and OP1'], ['spectrum', 'Harmonics'], ['clock', 'Note clock'], ['grid', 'Steps']].map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join('')}</div><canvas class="viz"></canvas><p class="hw">Computer keys: A S D F G H J K L are bottom keys. W E R, Y U, O P are top keys. On a knob, drag, scroll, or use the arrow keys.</p>`;
  les.querySelectorAll('[data-v]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === 'algo'); b.onclick = () => { st.viz = b.dataset.v; les.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
}

// ---------------- real FM-1 over USB MIDI
panel.midiBtn.onclick = async () => {
  try {
    const m = await navigator.requestMIDIAccess(); const bind = () => { const I = [...m.inputs.values()]; I.forEach(i => i.onmidimessage = midi); panel.midiBtn.textContent = I.length ? 'Listening to ' + I[0].name : 'No synth found. Plug in USB'; }; m.onstatechange = bind; bind();
  } catch { panel.midiBtn.textContent = 'MIDI blocked. Allow it in the browser'; }
};
function midi(e) { const [s, n, v] = e.data, c = s & 0xf0; if (c !== 0x90 && c !== 0x80) return; const i = n - LOW - dev.s.oct * 12 - dev.s.tr, k = i >= 0 && i < 27 ? i : 'm' + n; if (c === 0x90 && v) typeof k === 'number' ? dev.keyDown(k, v, 'midi') : dev.noteDown(k, n, v); else dev.keyUp(k); }

// ---------------- draw loop
const fit = c => { const r = c.getBoundingClientRect(), p = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * p), h = Math.round(r.height * p); if (!w) return null; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.setTransform(p, 0, 0, p, 0, 0); x.clearRect(0, 0, r.width, r.height); return [x, r.width, r.height]; };
const still = matchMedia('(prefers-reduced-motion: reduce)');
(function frame() {
  requestAnimationFrame(frame);
  if (!cont.hidden) { const c = $('#hero'), f = c && fit(c); if (f) fmPair(...f, +$('#hr').value, +$('#hd').value, still.matches ? 0 : performance.now() / 5000, .35 + .65 * $('#hd').value / 6); return; }
  panel.draw(targets(), st.demoing); const v = $('.viz', les), f = v && fit(v); if (f) VIZ[st.viz](...f, dev, { ...st.opt, last: st.last, beat: st.beat });
})();
document.addEventListener('visibilitychange', () => { if (document.hidden) { st.beat = null; dev.quiet(); dev.arpStop(); dev.latched.clear(); dev.seqStop(); if (st.step) task(); } });
window.addEventListener('hashchange', route);
Object.assign(window, { __fm: { dev, eng, st, panel, demo, next, step, STAGES, prog } });
route();
