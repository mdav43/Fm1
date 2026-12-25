// Course content. Each stage uses only ideas from the stages before it.
// do: press | long | notes | chord | free | cond | beat   (no "do" = read, then Next)
// demo: actions for "Show me". Notes, chords, and presses make their own demo.
const op = n => d => d.s.voice.ops[n - 1];
const pcs = d => new Set([...d.held.values()].map(m => m % 12));
const filled = d => d.pats[d.s.seq.pat].filter(x => x && x.n.length).length;
const MAJ = [60, 62, 64, 65, 67, 69, 71, 72], MIN = [57, 59, 60, 62, 64, 65, 67, 69];
const CM = [60, 64, 67], AM = [57, 60, 64], FM_ = [53, 57, 60], GM = [55, 59, 62];

export const STAGES = [
{ title: 'Sound', goal: 'Find your way around the panel. Learn what pitch, volume, and tone are.', lessons: [
  { title: 'Meet the FM-1', start: { preset: 0 }, viz: 'wave', steps: [
    { t: 'The FM-1 is a small synthesizer. The bottom has 27 keys. The top has knobs, buttons, and a screen. <b>Play any three keys.</b>', do: { free: 3 }, demo: [['key', 60], ['key', 64], ['key', 67]], target: ['KEYS'] },
    { t: 'The screen shows the sound as a moving line. This line is a <b>wave</b>. <b>HOME</b> always brings you back to it.', do: { press: 'HOME' }, target: ['HOME'], hw: 'A long press on HOME turns Bluetooth on or off.' },
    { t: '<b>MASTER</b> sets the volume. Drag it up or down.', do: { turn: 'MASTER' }, target: ['MASTER'], demo: [['turn', 'MASTER', -8], ['turn', 'MASTER', 8]] },
    { t: '<b>PRESETS</b> loads a stored sound. Turn it three clicks and play a key after each click.', do: { count: 'preset', n: 3, label: 'Presets loaded' }, target: ['PRESETS'], demo: [['turn', 'PRESETS', 1], ['key', 60], ['turn', 'PRESETS', 1], ['key', 60], ['turn', 'PRESETS', 1], ['key', 60]], hw: 'Your FM-1 has 128 factory presets. This trainer has 16 of its own, so names and numbers do not match.' }
  ] },
  { title: 'High and low', start: { preset: 1 }, viz: 'wave', steps: [
    { t: 'Sound is air that vibrates. <b>Pitch</b> is how fast it vibrates. Fast is high. Slow is low. Play the first key, then the last key. Watch the wave.', do: { notes: [53, 79] } },
    { t: 'Speed is measured in <b>hertz (Hz)</b>: vibrations each second. This key is A4. It vibrates 440 times each second. Musicians tune to it.', do: { notes: [69] } },
    { t: 'Now play the A to the left. It vibrates 220 times each second. That is half the speed.', do: { notes: [57] } },
    { t: 'Two notes with double or half the speed sound almost the same. The distance between them is an <b>octave</b>. Play both A keys again and listen.', do: { notes: [57, 69] } },
    { t: 'The FM-1 has 27 keys, but you can move them. <b>OCT+</b> moves the full keyboard up one octave. Press it, then play a key.', do: { cond: 'Keyboard is one octave up, and you played a key', fn: (d, x) => d.s.oct === 1 && x.ev === 'note' }, target: ['OCT+'], demo: [['press', 'OCT+'], ['key', 72]] },
    { t: 'Press <b>OCT-</b> to go back to the middle. The light tells you how far you moved: off means no shift.', do: { cond: 'Octave is 0', fn: d => d.s.oct === 0 }, target: ['OCT-'], demo: [['press', 'OCT-']], hw: 'Press OCT- and OCT+ together to reset the octave and the transpose.' }
  ] },
  { title: 'Loud, soft, bright, dark', start: { preset: 1 }, viz: 'spectrum', steps: [
    { t: 'Volume is the <b>height</b> of the wave. Pitch is its <b>speed</b>. The third quality is <b>tone</b>: the shape of the wave. Hold a key. This is a pure sine wave. It has one part.', do: { free: 1 }, target: ['KEYS'], demo: [['key', 60, 900]] },
    { t: 'Turn <b>PRESETS</b> to 013 SAW LEAD. Play the same key.', do: { cond: 'Preset 013, and you played a key', fn: (d, x) => d.s.preset === 12 && x.ev === 'note' }, target: ['PRESETS'], demo: [['turn', 'PRESETS', 11], ['key', 60, 900]] },
    { t: 'The pitch is the same, but you see many bars. These extra high parts are <b>harmonics</b>. Many harmonics sound bright. Few harmonics sound dark. Hold a low key, then a high key.', do: { notes: [53, 77] } },
    { t: 'You now have three words for any sound: <b>pitch</b>, <b>volume</b>, and <b>tone</b>. The rest of the course builds on them.' }
  ] }],
  quiz: [
    { q: 'What makes a sound high?', a: ['A tall wave', 'Fast vibration', 'Many harmonics'], c: 1, why: 'Pitch is speed. Height is volume.' },
    { q: 'A key vibrates at 300 Hz. What is one octave higher?', a: ['301 Hz', '450 Hz', '600 Hz'], c: 2, why: 'One octave up is double the speed.' },
    { q: 'Same pitch, same volume, different sound. What changed?', a: ['The tone', 'The octave', 'The master level'], c: 0, why: 'Tone is the shape of the wave.' }] },

{ title: 'Notes', goal: 'Name every key. Measure the distance between two keys.', lessons: [
  { title: 'Find C', start: { preset: 0, names: false }, steps: [
    { t: 'Look at the top row of keys. They sit in groups of two and three. The groups are your map. <b>C</b> is the bottom key just left of a group of two. Find it.', do: { notes: [60] }, blind: 'Look for OP4 and OP5. They are a group of two.' },
    { t: 'The pattern repeats, so there is another C. Play it.', do: { notes: [72] }, blind: 'MONO and POLY are the next group of two.' },
    { t: 'From C, the bottom keys go up the alphabet: <b>C D E F G A B</b>. Then C comes again. Play them in order.', do: { notes: MAJ } },
    { t: 'Test yourself. Names are off. Play <b>G</b>, then <b>E</b>, then <b>A</b> above the first C.', do: { notes: [67, 64, 69] }, blind: 'Count up from C: C D E F G A.' }
  ] },
  { title: 'Half steps', start: { preset: 0 }, viz: 'clock', steps: [
    { t: 'The top keys have names too. The key just right of C is <b>C sharp (C#)</b>. The mark # means "one key higher". Play C, then C#.', do: { notes: [60, 61] } },
    { t: 'From one key to the very next key, top or bottom, is a <b>half step</b>. It is the smallest distance. Play five in a row.', do: { notes: [60, 61, 62, 63, 64] } },
    { t: 'Two half steps make a <b>whole step</b>. C to D is a whole step, because C# is between them.', do: { notes: [60, 62] } },
    { t: 'Careful: there is no top key between <b>E and F</b>, or between <b>B and C</b>. So these are half steps. Play both pairs.', do: { notes: [64, 65, 71, 72] } },
    { t: 'Play all 12 half steps from C to C. On the clock, you go round one time. That is one octave.', do: { notes: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72] } }
  ] }],
  quiz: [
    { q: 'Where is C?', a: ['Left of a group of two top keys', 'Left of a group of three top keys', 'Between the groups'], c: 0, why: 'C is always just left of the pair.' },
    { q: 'How many half steps are in one octave?', a: ['7', '8', '12'], c: 2, why: 'Count all keys, top and bottom.' },
    { q: 'Which pair is a half step?', a: ['C and D', 'E and F', 'F and G'], c: 1, why: 'No key sits between E and F.' }] },

{ title: 'Scales', goal: 'Choose notes that belong together. Play your first melody.', lessons: [
  { title: 'The major scale', start: { preset: 0 }, viz: 'clock', vizOpt: { set: [0, 2, 4, 5, 7, 9, 11], legend: ['Major: whole, whole, half, whole, whole, whole, half.', 'Yellow notes are in the scale.'] }, steps: [
    { t: 'Most tunes do not use all 12 notes. They use a <b>scale</b>: a set of notes that belong together. The start note is the <b>root</b>. It feels like home.' },
    { t: 'The <b>major scale</b> is a pattern of steps: whole, whole, half, whole, whole, whole, half. From C, it uses only bottom keys.', do: { notes: MAJ } },
    { t: 'Go back down. Listen to how the last C feels like home.', do: { notes: [...MAJ].reverse() } },
    { t: 'Stop one note early. Does it feel unfinished? That pull to the root is why music moves forward. Now play the last C.', do: { notes: [60, 62, 64, 65, 67, 69, 71, 72] } }
  ] },
  { title: 'The minor scale', start: { preset: 5 }, viz: 'clock', vizOpt: { set: [9, 11, 0, 2, 4, 5, 7], legend: ['Minor: whole, half, whole, whole, half, whole, whole.', 'Same notes as C major. New home: A.'] }, steps: [
    { t: 'Use the same bottom keys, but start on <b>A</b>. Now A is home. This is <b>A minor</b>. Most people hear it as darker or more serious.', do: { notes: MIN } },
    { t: 'The pattern changed: whole, <b>half</b>, whole. The third note is one half step lower than in major. That one note makes the mood.', do: { notes: [57, 59, 60] } },
    { t: 'Improvise. Play any bottom keys. Start on A and end on A. All of them fit.', do: { free: 8, white: true }, target: ['KEYS'], demo: [57, 60, 62, 64, 67, 64, 60, 57].map(m => ['key', m]) }
  ] },
  { title: 'A melody', start: { preset: 10 }, viz: 'clock', vizOpt: { set: [0, 2, 4, 7, 9], legend: ['Melodies use small steps and a few jumps.', 'Yellow: five safe notes, called the pentatonic scale.'] }, steps: [
    { t: 'A melody is a path through a scale. Small steps feel smooth. Jumps get attention. Play this first phrase. It ends on G, so it sounds like a question.', do: { notes: [64, 67, 69, 67, 64, 62, 67] } },
    { t: 'The second phrase starts the same, but ends on C. It sounds like an answer.', do: { notes: [64, 67, 69, 67, 64, 62, 60] } },
    { t: 'Play both together. Question, then answer. Many songs work this way.', do: { notes: [64, 67, 69, 67, 64, 62, 67, 64, 67, 69, 67, 64, 62, 60] } }
  ] },
  { title: 'Change the key', start: { preset: 0 }, viz: 'clock', steps: [
    { t: 'A pattern works from any root. Start the major pattern on <b>G</b>. The seventh note must be a half step below G, so you need <b>F#</b>.', do: { notes: [55, 57, 59, 60, 62, 64, 66, 67] } },
    { t: 'The FM-1 can do this for you. It is called <b>transpose</b>. Long-press <b>OCT+</b> and turn <b>ALGORITHM</b> to +2. Then all keys sound two half steps higher.', do: { cond: 'Transpose is +2', fn: d => d.s.tr === 2 }, target: ['OCT+', 'ALGORITHM'], demo: [['long', 'OCT+'], ['turn', 'ALGORITHM', 2]], hw: 'On the FM-1, hold OCT+ with one hand. In the trainer, a long press locks it. Tap again to release.' },
    { t: 'Your hands play C major, but you hear D major. This helps you match a singer. Tap OCT+ to release it if it blinks. Then play the bottom keys.', do: { free: 4 }, okShift: true, target: ['KEYS'], demo: [60, 62, 64, 65].map(m => ['raw', m]) }
  ] }],
  quiz: [
    { q: 'What is the root of a scale?', a: ['The highest note', 'The home note', 'Any top key'], c: 1, why: 'The scale starts there and wants to return there.' },
    { q: 'C major and A minor use the same keys. What is different?', a: ['The home note', 'The octave', 'The preset'], c: 0, why: 'A new home gives a new pattern and a new mood.' },
    { q: 'A singer needs the song two half steps higher. What do you use?', a: ['MASTER', 'Transpose', 'HOME'], c: 1, why: 'Transpose moves every key by half steps.' }] },

{ title: 'Rhythm', goal: 'Play in time. Count beats and bars.', lessons: [
  { title: 'The beat', start: { preset: 9 }, viz: 'beat', steps: [
    { t: 'The <b>beat</b> is the steady pulse you tap with your foot. <b>Tempo</b> is its speed in beats per minute (<b>BPM</b>). Four beats usually make one <b>bar</b>. Beat 1 is the strong one.' },
    { t: 'Start the beat. Listen for four clicks. Then play any key on each click. Get 6 of your last 8 notes in time.', do: { beat: { bpm: 80, div: 1 } }, target: ['KEYS'] },
    { t: 'Now a little faster: 104 BPM. The task is the same.', do: { beat: { bpm: 104, div: 1 } }, target: ['KEYS'] }
  ] },
  { title: 'Split the beat', start: { preset: 9 }, viz: 'beat', steps: [
    { t: 'A note of one beat is a <b>quarter note (1/4)</b>. Four of them fill the bar. Split each beat in two and you get <b>eighth notes (1/8)</b>. Split again: <b>sixteenth notes (1/16)</b>.' },
    { t: 'Play two notes for each click. Count "one-and-two-and". The small dots show the "and".', do: { beat: { bpm: 72, div: 2 } }, target: ['KEYS'] },
    { t: 'One bar has 4 quarters, 8 eighths, or 16 sixteenths. Remember the number 16. The FM-1 sequencer has 16 steps, so one pattern can be one full bar.' }
  ] }],
  quiz: [
    { q: 'What does 120 BPM mean?', a: ['120 notes in a song', '120 beats each minute', '120 bars each minute'], c: 1, why: 'BPM is beats per minute.' },
    { q: 'How many eighth notes fill a bar of four beats?', a: ['4', '8', '16'], c: 1, why: 'Two for each beat.' }] },

{ title: 'Chords', goal: 'Play notes together. Build a chord progression.', lessons: [
  { title: 'Intervals', start: { preset: 0 }, viz: 'clock', steps: [
    { t: 'An <b>interval</b> is the distance between two notes. Count it in half steps. Play C and G together: 7 half steps. This is a <b>fifth</b>. It sounds strong and open.', do: { chord: [60, 67] }, tip: 'With a mouse: turn on "Hold keys" and click each key.' },
    { t: 'C and E: 4 half steps. This is a <b>major third</b>. It sounds bright.', do: { chord: [60, 64] } },
    { t: 'A and C: 3 half steps. This is a <b>minor third</b>. It sounds darker.', do: { chord: [57, 60] } },
    { t: 'C and C#: 1 half step. This is tense. It is called <b>dissonance</b>. It is not wrong. It makes you want the next note.', do: { chord: [60, 61] } }
  ] },
  { title: 'Major and minor chords', start: { preset: 0 }, viz: 'clock', steps: [
    { t: 'Three or more notes together make a <b>chord</b>. Start on a root. Skip a key, play a key, skip a key, play a key. From C you get C, E, G. This is <b>C major</b>.', do: { chord: CM } },
    { t: 'Count it: 4 half steps, then 3. That is every major chord. Now start on A: <b>A minor</b>. It is 3 half steps, then 4.', do: { chord: AM } },
    { t: 'So the middle note decides the mood. Play C, <b>D#</b>, G. You moved one note by one half step, and major became minor.', do: { chord: [60, 63, 67] } },
    { t: 'Chords need <b>POLY</b> mode: many notes at once. <b>MONO</b> plays only one note. Press <b>EDIT</b>. The labelled top keys blink. Press <b>MONO</b>.', do: { cond: 'Mono mode is on', fn: d => d.s.mono }, target: ['EDIT', 'K:MONO'], demo: [['press', 'EDIT'], ['sect', 'MONO']] },
    { t: 'Press <b>HOME</b> and try the C major chord. You hear only the last note. Mono is good for bass and solo lines.', do: { chord: CM }, target: ['HOME'], demo: [['press', 'HOME'], ['keys', CM, 900]] },
    { t: 'Set it back: press <b>EDIT</b>, then <b>POLY</b>.', do: { cond: 'Poly mode is on', fn: d => !d.s.mono }, target: ['EDIT', 'K:POLY'], demo: [['press', 'EDIT'], ['sect', 'POLY'], ['press', 'HOME']] }
  ] },
  { title: 'A progression', start: { preset: 7 }, viz: 'clock', steps: [
    { t: 'A <b>progression</b> is a series of chords. We will use four chords from the C major notes. You know the first two. Play C major, then A minor. They share two notes: C and E.', do: { chords: [CM, AM] } },
    { t: 'New chord: <b>F major</b> = F, A, C. Same shape, new root.', do: { chord: FM_ } },
    { t: 'New chord: <b>G major</b> = G, B, D. It pulls strongly back to C, because B is only one half step below C.', do: { chord: GM } },
    { t: 'Play all four: <b>C, A minor, F, G</b>. Thousands of songs use them. End on C if you want to feel home.', do: { chords: [CM, AM, FM_, GM] } }
  ] }],
  quiz: [
    { q: 'What makes a chord minor?', a: ['It is played softly', 'The first gap is 3 half steps', 'It uses a top key'], c: 1, why: 'Minor is 3 then 4. Major is 4 then 3.' },
    { q: 'You press three keys but hear one note. What do you check?', a: ['MONO or POLY', 'The octave', 'The tempo'], c: 0, why: 'MONO plays one note at a time.' },
    { q: 'Which notes make F major?', a: ['F G A', 'F A C', 'F B D'], c: 1, why: 'Root, skip one, play, skip one, play.' }] },

{ title: 'Shape the sound', goal: 'Change how a sound starts, ends, and sits in space.', lessons: [
  { title: 'Envelope', start: { preset: 6 }, viz: 'adsr', steps: [
    { t: 'A piano starts fast and fades. Strings start slowly. This change of volume over time is the <b>envelope</b>. It has four parts: <b>attack, decay, sustain, release</b> (ADSR). Press <b>ENV</b>.', do: { cond: 'Envelope is on', fn: d => d.s.mode === 'env' }, target: ['ENV'], demo: [['press', 'ENV']] },
    { t: 'The four knobs now match the four parts, left to right. <b>Attack</b> is the time to full volume. Turn <b>KNOB1</b> up to 50% or more. Hold a key.', do: { cond: 'Attack is 50% or more, and you played a key', fn: (d, x) => d.s.env.a >= 50 && x.ev === 'note' }, target: ['KNOB1'], demo: [['turn', 'KNOB1', 55], ['key', 60, 1200]] },
    { t: '<b>Release</b> is the fade after you let go. Turn <b>KNOB4</b> up to 60% or more. Play a key and let go.', do: { cond: 'Release is 60% or more, and you played a key', fn: (d, x) => d.s.env.r >= 60 && x.ev === 'note' }, target: ['KNOB4'], demo: [['turn', 'KNOB4', 32], ['key', 60, 700], ['wait', 900]] },
    { t: 'Now make a <b>pluck</b>. Attack 0. Decay below 50. <b>Sustain</b> 0: no sound while you hold. The organ becomes a string.', do: { cond: 'Attack 0, Decay under 50, Sustain 0', fn: d => d.s.env.a === 0 && d.s.env.d < 50 && d.s.env.s === 0 }, target: ['KNOB1', 'KNOB2', 'KNOB3'], demo: [['turn', 'KNOB1', -60], ['turn', 'KNOB3', -75], ['key', 60, 500], ['key', 64, 500], ['key', 67, 500]] },
    { t: 'Press <b>ENV</b> again to turn it off. You hear the original organ.', do: { cond: 'Envelope is off', fn: d => !d.s.env.on }, target: ['ENV'], demo: [['press', 'ENV'], ['key', 60, 600]] }
  ] },
  { title: 'Filter', start: { preset: 12 }, viz: 'spectrum', steps: [
    { t: 'You know that harmonics make a sound bright. A <b>filter</b> removes some of them. Press <b>FX</b>. The screen shows six effects. Filter is selected.', do: { cond: 'FX page is open', fn: d => d.s.mode === 'fx' }, target: ['FX'], demo: [['press', 'FX']] },
    { t: 'In FX mode, <b>KNOB4</b> turns the effect on or off. Turn the Filter on.', do: { cond: 'Filter is on', fn: d => d.s.fx[0].on }, target: ['KNOB4'], demo: [['turn', 'KNOB4', 1]] },
    { t: 'The type is <b>Low Pass</b>: low parts pass, high parts stop. Turn <b>KNOB2</b> (CutOff) down below 1.0k while you hold a key. Watch the right side fall.', do: { cond: 'CutOff is below 1.0k, and you played a key', fn: (d, x) => d.s.fx[0].p[1] < 43 && (d.held.size > 0 || x.ev === 'note') }, target: ['KNOB2'], demo: [['down', 60], ['turn', 'KNOB2', -65], ['up', 60]] },
    { t: '<b>Q</b> boosts the part at the cut point. Turn <b>KNOB3</b> to 50 or more, then move CutOff again. This is the classic synth sweep.', do: { cond: 'Q is 50 or more', fn: d => d.s.fx[0].p[2] >= 50 }, target: ['KNOB3', 'KNOB2'], demo: [['down', 60], ['turn', 'KNOB3', 55], ['turn', 'KNOB2', 40], ['turn', 'KNOB2', -40], ['up', 60]] }
  ] },
  { title: 'Space', start: { preset: 8, set: s => { s.mode = 'fx'; } }, viz: 'wave', steps: [
    { t: '<b>SELECT</b> moves from one effect to the next. Turn it one click to <b>Reverb</b>. Then turn <b>KNOB4</b> to switch it on. Reverb is the sound of a room.', do: { cond: 'Reverb is on', fn: d => d.s.fx[1].on }, target: ['SELECT', 'KNOB4'], demo: [['turn', 'SELECT', 1], ['turn', 'KNOB4', 1], ['key', 60], ['key', 67]] },
    { t: '<b>Mix</b> sets how much room you hear. Raise <b>KNOB3</b> above 60%. The sound moves far away. Low mix is near.', do: { cond: 'Reverb Mix is above 60%', fn: d => d.s.fx[1].p[2] > 60 }, target: ['KNOB3'], demo: [['turn', 'KNOB3', 35], ['key', 60], ['key', 67]] },
    { t: 'The next effect is <b>Delay</b>: clear echoes. Select it, switch it on, and play one short note.', do: { cond: 'Delay is on, and you played a key', fn: (d, x) => d.s.fx[2].on && x.ev === 'note' }, target: ['SELECT', 'KNOB4'], demo: [['turn', 'SELECT', 1], ['turn', 'KNOB4', 1], ['key', 72], ['wait', 1200]] },
    { t: 'Effects work in order, like a line of pedals. <b>SEL</b> picks one up. <b>SELECT</b> moves it. <b>SEL</b> drops it. Try it: press SEL, turn SELECT, press SEL.', do: { cond: 'You moved an effect and dropped it', fn: d => d.s.order.join() !== '0,1,2,3,4,5' && !d.s.grab }, target: ['SEL', 'SELECT'], demo: [['press', 'SEL'], ['turn', 'SELECT', -1], ['press', 'SEL']] }
  ] },
  { title: 'Vibrato', start: { preset: 10, set: s => { s.voice.lfo.pmd = 0; } }, viz: 'lfo', steps: [
    { t: 'A singer moves the pitch up and down a little. That is <b>vibrato</b>. A synth does it with an <b>LFO</b>: a wave too slow to hear. It turns the knob for you. Press <b>LFO</b>.', do: { cond: 'LFO page is open', fn: d => d.s.mode === 'lfo' }, target: ['LFO'], demo: [['press', 'LFO']] },
    { t: '<b>PMD</b> is pitch depth. Turn <b>KNOB3</b> to 20 or more. Hold a key for two seconds.', do: { cond: 'PMD is 20 or more, and you played a key', fn: (d, x) => d.s.voice.lfo.pmd >= 20 && x.ev === 'note' }, target: ['KNOB3'], demo: [['turn', 'KNOB3', 45], ['key', 67, 1900]] },
    { t: '<b>Speed</b> is KNOB2. Slow is dreamy. Fast is nervous. Set it below 20, then above 45, and listen.', do: { cond: 'You tried slow (under 20) and fast (over 45)', fn: (d, x) => { const v = d.s.voice.lfo.speed; if (v < 20) x.mem.a = 1; if (v > 45) x.mem.b = 1; return x.mem.a && x.mem.b; } }, target: ['KNOB2'], demo: [['down', 67], ['turn', 'KNOB2', -20], ['wait', 900], ['turn', 'KNOB2', 35], ['wait', 900], ['up', 67]] }
  ] }],
  quiz: [
    { q: 'Which envelope part controls the fade after you let go?', a: ['Attack', 'Sustain', 'Release'], c: 2, why: 'Release starts when the key goes up.' },
    { q: 'You close a low-pass filter. What happens?', a: ['The sound gets darker', 'The pitch falls', 'The sound echoes'], c: 0, why: 'High harmonics are removed. The pitch does not change.' },
    { q: 'What is an LFO?', a: ['A low key', 'A slow wave that moves a setting', 'A bass preset'], c: 1, why: 'It is too slow to hear, but you hear what it moves.' }] },

{ title: 'How FM works', goal: 'Build sounds from operators. This is the heart of the FM-1.', lessons: [
  { title: 'Carrier and modulator', start: { preset: 15 }, viz: 'fm', steps: [
    { t: 'You know vibrato: a slow wave moves the pitch. Now make that wave <b>very fast</b>, as fast as a note. You no longer hear movement. You hear a <b>new tone</b>. This is <b>FM: frequency modulation</b>.' },
    { t: 'The FM-1 has six sine waves, called <b>operators</b> (OP1 to OP6). A <b>carrier</b> is one that you hear. A <b>modulator</b> bends another operator. This voice has only OP1. Play it: a pure sine.', do: { free: 1 }, target: ['KEYS'], demo: [['key', 60, 900]] },
    { t: 'Press <b>EDIT</b>. The labelled top keys blink. Press <b>OP2</b>. In this voice, OP2 is the modulator of OP1.', do: { cond: 'OP2 is selected', fn: d => d.s.mode === 'edit' && d.s.sec === 'OP2' }, target: ['EDIT', 'K:OP2'], demo: [['press', 'EDIT'], ['sect', 'OP2']] },
    { t: 'OP2 is silent because its <b>Out Level</b> is 0. Hold a <b>bottom key</b> and turn <b>KNOB4</b> up to 75 or more. The orange wave bends. The sound gets brighter.', do: { cond: 'OP2 Out Level is 75 or more', fn: d => op(2)(d).level >= 75 }, target: ['KNOB4'], demo: [['down', 60], ['turn', 'KNOB4', 82], ['wait', 500], ['up', 60]] },
    { t: 'This is the first rule of FM: <b>modulator level = brightness</b>. Set OP2 back to between 60 and 75 for a softer tone.', do: { cond: 'OP2 Out Level is 60 to 75, and you played a key', fn: (d, x) => op(2)(d).level >= 60 && op(2)(d).level <= 75 && x.ev === 'note' }, target: ['KNOB4'], demo: [['turn', 'KNOB4', -14], ['key', 60, 900]] }
  ] },
  { title: 'Ratio', start: { preset: 15, set: s => { s.voice.ops[1].level = 76; s.mode = 'edit'; s.sec = 'OP2'; } }, viz: 'fm', steps: [
    { t: 'The modulator has its own speed. We set it as a <b>ratio</b> to the note you play. Ratio 1 = the same speed. Ratio 2 = double. <b>KNOB2</b> is FreqCoarse. Set OP2 to 2.', do: { cond: 'OP2 FreqCoarse is 2, and you played a key', fn: (d, x) => op(2)(d).coarse === 2 && x.ev === 'note' }, target: ['KNOB2'], demo: [['turn', 'KNOB2', 1], ['key', 60, 900]] },
    { t: 'Ratio 1 is full, like a saw. Ratio 2 is hollow, like a clarinet. Now go to 5 or higher. The tone gets thin and glassy.', do: { cond: 'OP2 FreqCoarse is 5 or more, and you played a key', fn: (d, x) => op(2)(d).coarse >= 5 && x.ev === 'note' }, target: ['KNOB2'], demo: [['turn', 'KNOB2', 4], ['key', 60, 900]] },
    { t: 'Whole numbers give harmonics, so you hear a clear note. What about numbers in between? Set coarse to 3 and <b>KNOB3</b> (FreqFine) to about 17. The ratio is now near 3.5.', do: { cond: 'OP2 ratio is between 3.4 and 3.6, and you played a key', fn: (d, x) => { const r = op(2)(d).coarse * (1 + op(2)(d).fine / 100); return r > 3.4 && r < 3.6 && x.ev === 'note'; } }, target: ['KNOB2', 'KNOB3'], demo: [['turn', 'KNOB2', -3], ['turn', 'KNOB3', 17], ['key', 60, 1200]] },
    { t: 'That is metal. Bells do not have even harmonics. This is the second rule of FM: <b>whole ratio = musical note. Odd ratio = bell, metal, or noise</b>.' }
  ] },
  { title: 'Tone over time', start: { preset: 15, set: s => { Object.assign(s.voice.ops[1], { level: 80, coarse: 3, fine: 17 }); s.mode = 'edit'; s.sec = 'OP2'; } }, viz: 'spectrum', steps: [
    { t: 'A real bell starts bright and becomes pure. In FM, each operator has its own envelope. If the <b>modulator</b> fades, the <b>brightness</b> fades. Turn <b>SELECT</b> to page 3. It shows Level 1 to 4.', do: { cond: 'OP2 page 3 is open', fn: d => d.s.mode === 'edit' && d.s.sec === 'OP2' && d.s.page === 2 }, target: ['SELECT'], demo: [['turn', 'SELECT', 2]], hw: 'Early firmware shows the operator pages in a different order. The names are the same.' },
    { t: 'An operator envelope moves through four <b>levels</b>. Level 1 is the start peak. Level 3 holds while the key is down. Level 4 is after release. Turn <b>Level 2</b> and <b>Level 3</b> down to 0.', do: { cond: 'OP2 Level 2 and Level 3 are 0', fn: d => op(2)(d).l[1] === 0 && op(2)(d).l[2] === 0 }, target: ['KNOB2', 'KNOB3'], demo: [['turn', 'KNOB2', -99], ['turn', 'KNOB3', -99]] },
    { t: 'Play a key. The bright part goes too fast. Go back to page 2: the <b>Rates</b>. A high rate is fast. Set <b>Rate 2</b> between 20 and 45.', do: { cond: 'OP2 Rate 2 is 20 to 45, and you played a key', fn: (d, x) => op(2)(d).r[1] >= 20 && op(2)(d).r[1] <= 45 && x.ev === 'note' }, target: ['SELECT', 'KNOB2'], demo: [['turn', 'SELECT', -1], ['turn', 'KNOB2', -66], ['key', 60, 1800]] },
    { t: 'Now do the same for the <b>carrier</b>, OP1. A carrier level controls <b>volume</b>. Select OP1. On page 3, set Level 2 and Level 3 to 0. On page 2, set Rate 2 to 35 or less. You built a bell.', do: { cond: 'OP1 fades: Levels 2 and 3 are 0, Rate 2 is 35 or less', fn: d => op(1)(d).l[1] === 0 && op(1)(d).l[2] === 0 && op(1)(d).r[1] <= 35 }, target: ['K:OP1', 'SELECT'], demo: [['sect', 'OP1'], ['turn', 'SELECT', 2], ['turn', 'KNOB2', -99], ['turn', 'KNOB3', -99], ['turn', 'SELECT', -1], ['turn', 'KNOB2', -72], ['key', 60, 1500], ['key', 67, 1500]] }
  ] },
  { title: 'Algorithms and feedback', start: { preset: 0 }, viz: 'algo', steps: [
    { t: 'Six operators can connect in many ways. Each way is an <b>algorithm</b>. The FM-1 has 32. Round and orange = carrier. Square and teal = modulator. Turn <b>ALGORITHM</b> and watch.', do: { count: 'alg', n: 5, label: 'Algorithms seen' }, target: ['ALGORITHM'], demo: [1, 1, 1, 1, 1].map(() => ['turn', 'ALGORITHM', 1]) },
    { t: 'Go to <b>32</b>. All six are carriers, side by side. Nothing bends. You add pure tones, like organ pipes.', do: { cond: 'Algorithm 32, and you played a key', fn: (d, x) => d.s.voice.alg === 31 && x.ev === 'note' }, target: ['ALGORITHM'], demo: [['turn1', 'ALGORITHM', 27], ['key', 60, 900]] },
    { t: 'Go to <b>5</b>. Three pairs of one carrier and one modulator. This is a classic layout for electric piano: each pair makes one part of the sound.', do: { cond: 'Algorithm 5, and you played a key', fn: (d, x) => d.s.voice.alg === 4 && x.ev === 'note' }, target: ['ALGORITHM'], demo: [['turn1', 'ALGORITHM', -27], ['key', 60, 900]] },
    { t: 'Hear one part at a time. Press <b>EDIT</b>. Then <b>long-press OP2</b> to mute it. The bright "ping" of the piano is gone. That was the job of OP2.', do: { cond: 'OP2 is muted, and you played a key', fn: (d, x) => op(2)(d).mute && x.ev === 'note' }, target: ['EDIT', 'K:OP2'], demo: [['press', 'EDIT'], ['mute', 2], ['key', 60, 900]] },
    { t: 'The dashed line is <b>feedback</b>: one operator bends itself. More feedback adds bite, then noise. In EDIT, press the <b>GLO</b> key (a top key). Turn <b>KNOB2</b> to 7.', do: { cond: 'Feedback is 7, and you played a key', fn: (d, x) => d.s.voice.fb === 7 && x.ev === 'note' }, target: ['K:GLO', 'KNOB2'], demo: [['sect', 'GLO'], ['turn', 'KNOB2', 3], ['key', 60, 900]] }
  ] }],
  quiz: [
    { q: 'You raise the level of a modulator. What changes?', a: ['The volume', 'The brightness', 'The pitch'], c: 1, why: 'Modulator level is brightness. Carrier level is volume.' },
    { q: 'You want a bell. Which ratio do you try?', a: ['1', '2', '3.5'], c: 2, why: 'A ratio between whole numbers sounds like metal.' },
    { q: 'What does an algorithm set?', a: ['How the operators connect', 'The tempo', 'The order of effects'], c: 0, why: 'It decides which are carriers and which are modulators.' }] },

{ title: 'Arpeggiator', goal: 'Turn a chord into a moving pattern.', lessons: [
  { title: 'Chords that move', start: { preset: 13 }, viz: 'clock', steps: [
    { t: 'Play the notes of a chord one after another and you have an <b>arpeggio</b>. Play A minor this way, by hand.', do: { notes: [57, 60, 64, 60] } },
    { t: 'The FM-1 does this for you. Press <b>ARP</b>. Hold the A minor chord: A, C, E.', do: { cond: 'ARP is on, and you hold A, C, and E', fn: d => d.s.arp.on && [9, 0, 4].every(n => pcs(d).has(n)) }, target: ['ARP', ...AM], demo: [['press', 'ARP'], ['keys', AM, 1900]] },
    { t: 'You do not want to hold keys all the time. Turn <b>SELECT</b> to page 2. Turn <b>KNOB3</b> (Latch) on. Now the notes continue when you let go. Play a chord.', do: { cond: 'Latch is on, and the pattern plays without your hand', fn: d => d.s.arp.latch && d.latched.size > 1 && !d.held.size }, target: ['SELECT', 'KNOB3'], demo: [['turn', 'SELECT', 1], ['turn', 'KNOB3', 1], ['keys', AM, 500], ['wait', 1200]] },
    { t: 'With latch on, a new chord replaces the old one. Change to F major: F, A, C.', do: { cond: 'Latched chord is F, A, C', fn: d => d.s.arp.latch && [5, 9, 0].every(n => [...d.latched].some(m => m % 12 === n)) && d.latched.size === 3 }, target: ['KEYS', ...FM_], demo: [['keys', FM_, 500], ['wait', 1400]] }
  ] },
  { title: 'Control the pattern', start: { preset: 13, set: s => { s.arp.on = true; s.arp.latch = true; s.mode = 'arp'; } }, viz: 'clock', steps: [
    { t: 'Play any chord to start. On page 1, <b>KNOB1</b> is <b>Mode</b>: the order of the notes. Set it to <b>Down</b>, then try the others.', do: { cond: 'You changed the mode while a chord plays', fn: (d, x) => x.id === 'arp.mode' && d.latched.size > 0 }, target: ['KNOB1'], demo: [['keys', AM, 400], ['turn', 'KNOB1', 1], ['wait', 1400]] },
    { t: '<b>KNOB2</b> is <b>Octave</b>. Set it to 2 or more. The pattern repeats one octave higher.', do: { cond: 'Octave is 2 or more', fn: d => d.s.arp.oct >= 2 }, target: ['KNOB2'], demo: [['turn', 'KNOB2', 1], ['wait', 1800]] },
    { t: '<b>KNOB3</b> is <b>Rate</b>. You know these words: 1/4, 1/8, 1/16. Set it to <b>1/16</b>: four notes for each beat.', do: { cond: 'Rate is 1/16', fn: d => d.s.arp.rate === 3 }, target: ['KNOB3'], demo: [['turn', 'KNOB3', 2], ['wait', 1500]], hw: 'The manual does not list the rate values. Your FM-1 can show more or fewer than this trainer.' },
    { t: 'On page 2, <b>Gate</b> is note length. Set it to 30% or less for short, dry notes. Then raise it to 90% or more for smooth notes.', do: { cond: 'You tried a short gate (30% or less) and a long gate (90% or more)', fn: (d, x) => { const g = d.s.arp.gate; if (g <= 30) x.mem.a = 1; if (g >= 90) x.mem.b = 1; return x.mem.a && x.mem.b; } }, target: ['SELECT', 'KNOB1'], demo: [['turn', 'SELECT', 1], ['turn', 'KNOB1', -35], ['wait', 1200], ['turn', 'KNOB1', 70], ['wait', 900]] },
    { t: '<b>Swing</b> delays every second note. 50% is straight. 62% has a groove. Turn <b>KNOB2</b> to 60% or more.', do: { cond: 'Swing is 60% or more', fn: d => d.s.arp.swing >= 60 }, target: ['KNOB2'], demo: [['turn', 'KNOB2', 13], ['wait', 1800]] }
  ] }],
  quiz: [
    { q: 'What is an arpeggio?', a: ['A chord played one note at a time', 'A very fast tempo', 'A minor scale'], c: 0, why: 'Same notes as the chord, spread over time.' },
    { q: 'Rate is 1/16. How many notes play in one beat?', a: ['2', '4', '16'], c: 1, why: '16 fill the bar. A bar has four beats.' }] },

{ title: 'Sequencer', goal: 'Record a pattern of 16 steps. Save your work.', lessons: [
  { title: 'Record a bass line', start: { preset: 3, wipe: true }, viz: 'grid', steps: [
    { t: 'The <b>sequencer</b> remembers notes and plays them in a loop. It has <b>16 steps</b>. At 1/16, that is one bar. Press <b>SEQ</b>. The keys now show the steps.', do: { cond: 'SEQ is on', fn: d => d.s.seq.on }, target: ['SEQ'], demo: [['press', 'SEQ']], hw: 'ARP and SEQ cannot run together. Turn one off before you use the other.' },
    { t: 'Press <b>REC</b>. Each key you play goes into the next step. Play A, A, C, A.', do: { cond: 'Four steps are filled', fn: d => filled(d) >= 4 }, target: ['REC', 57, 60], demo: [['press', 'REC'], ['key', 57], ['key', 57], ['key', 60], ['key', 57]] },
    { t: 'Silence is part of rhythm. A silent step is a <b>rest</b>. Long-press <b>REC</b>. Turn <b>SELECT</b> two clicks to skip two steps. Tap REC to release it. Then play E.', do: { cond: 'There is an empty step before your last note', fn: d => { const p = d.pats[d.s.seq.pat], l = p.reduce((a, x, i) => x?.n.length ? i : a, -1); return filled(d) >= 5 && p.slice(0, l).some(x => !x || !x.n.length); } }, target: ['REC', 'SELECT', 64], demo: [['long', 'REC'], ['turn', 'SELECT', 2], ['press', 'REC'], ['key', 64]], hw: 'On the FM-1, hold REC while you turn SELECT. In the trainer, a long press locks it.' },
    { t: 'Fill more steps. Use A, C, D, E, G: the A minor pentatonic scale. Leave some rests. Use 8 steps or more in total.', do: { cond: 'Eight steps are filled', fn: d => filled(d) >= 8 }, target: ['KEYS'], demo: [['key', 62], ['key', 64], ['key', 57], ['key', 67]] },
    { t: 'Press <b>REC</b> again. Recording stops and the pattern plays. <b>PLAY/STOP</b> stops and starts it.', do: { cond: 'The pattern played one full loop', fn: (d, x) => d.s.seq.play && x.ev === 'loop' }, target: ['REC', 'PLAY'], demo: [['press', 'REC'], ['wait', 3400]] }
  ] },
  { title: 'Groove and patterns', start: { preset: 3, set: (s, d) => { s.seq.on = true; s.mode = 'seq'; [57, 0, 57, 60, 0, 57, 62, 0, 64, 0, 62, 60, 0, 57, 55, 0].forEach((m, i) => d.pats[0][i] = m ? { n: [m], len: 1 } : null); d.pats[1] = Array(16).fill(null); } }, viz: 'grid', steps: [
    { t: 'Here is a finished bass line. Press <b>PLAY/STOP</b>.', do: { cond: 'The pattern plays', fn: d => d.s.seq.play }, target: ['PLAY'], demo: [['press', 'PLAY'], ['wait', 1800]] },
    { t: 'Turn <b>SELECT</b> to page 2. <b>KNOB3</b> is <b>Tempo</b>. Try 80, then 120 or more. The same notes feel different.', do: { cond: 'Tempo is 120 or more', fn: d => d.s.seq.tempo >= 120 }, target: ['SELECT', 'KNOB3'], demo: [['turn', 'SELECT', 1], ['turn', 'KNOB3', 25], ['wait', 1500]], hw: 'Early firmware has Tempo on page 1.' },
    { t: 'Play a melody over the loop. The FM-1 has 12 voices, so your hand and the sequencer can play together. Use the bottom keys. Six notes.', do: { cond: 'Six notes over the loop', fn: (d, x) => { if (x.ev === 'note' && d.s.seq.play) x.mem.n = (x.mem.n || 0) + 1; return x.mem.n >= 6; } }, target: ['KEYS'], demo: [69, 72, 74, 76, 74, 72].map(m => ['key', m]) },
    { t: 'You have 16 patterns. On page 1, <b>KNOB1</b> chooses one. Go to pattern 2. It is empty, so you can record there.', do: { cond: 'Pattern 2 is selected', fn: d => d.s.seq.pat === 1 }, target: ['SELECT', 'KNOB1'], demo: [['turn', 'SELECT', -1], ['turn', 'KNOB1', 1]] },
    { t: 'Save your work. <b>Long-press SAVE</b> until the screen says "Preset saved". If you change the preset before you save, you lose your edits.', do: { cond: 'Preset saved', fn: (d, x) => x.ev === 'long' && x.b === 'SAVE' }, target: ['SAVE'], demo: [['long', 'SAVE']] }
  ] }],
  quiz: [
    { q: 'What is a rest?', a: ['A silent step', 'The last step', 'A slow tempo'], c: 0, why: 'Silence gives the pattern its shape.' },
    { q: 'You press SEQ and it does not start. Why?', a: ['The octave is wrong', 'ARP is on', 'Mono is on'], c: 1, why: 'ARP and SEQ cannot run at the same time.' },
    { q: 'How do you save?', a: ['Tap SAVE', 'Long-press SAVE', 'Press HOME'], c: 1, why: 'Wait until the screen confirms.' }] },

{ title: 'Make a track', goal: 'Use all of it. Make one loop that is yours.', lessons: [
  { title: 'Your first loop', start: { preset: 15, wipe: true, set: s => { s.voice.ops[1].level = 0; } }, viz: 'fm', steps: [
    { t: 'Plan: a bass in A minor. You choose the tone, the notes, and the space. Start with the <b>tone</b>. In EDIT, raise OP2 Out Level above 60. Choose any whole ratio.', do: { cond: 'OP2 Out Level is above 60', fn: d => op(2)(d).level > 60 }, target: ['EDIT', 'K:OP2', 'KNOB4'], demo: [['press', 'EDIT'], ['sect', 'OP2'], ['turn', 'KNOB4', 74], ['key', 57, 700]] },
    { t: '<b>Shape</b>: turn ENV on. Set Attack to 0 and Sustain below 50, so the notes are short.', do: { cond: 'ENV is on, Attack 0, Sustain below 50', fn: d => d.s.env.on && d.s.env.a === 0 && d.s.env.s < 50 }, target: ['ENV', 'KNOB3'], demo: [['press', 'ENV'], ['turn', 'KNOB3', -40], ['key', 57, 500]] },
    { t: '<b>Pitch</b>: press OCT- one time for a deep bass.', do: { cond: 'Octave is -1', fn: d => d.s.oct === -1 }, target: ['OCT-'], demo: [['press', 'OCT-'], ['raw', 57]] },
    { t: '<b>Pattern</b>: press SEQ, then REC. Record 6 steps or more. Start on A. Use bottom keys only. Leave a rest.', viz: 'grid', do: { cond: 'Six steps are filled, and step 1 is A', fn: d => filled(d) >= 6 && d.pats[d.s.seq.pat][0]?.n.some(m => m % 12 === 9) }, target: ['SEQ', 'REC', 'KEYS'], demo: [['press', 'SEQ'], ['press', 'REC'], ['raw', 57], ['raw', 57], ['raw', 60], ['raw', 57], ['raw', 64], ['raw', 62]] },
    { t: '<b>Space</b>: open FX and add one effect. For bass, a little is enough. Then press SEQ and start the loop.', viz: 'grid', do: { cond: 'One effect is on, and the loop plays', fn: d => d.s.fx.some(f => f.on) && d.s.seq.play }, target: ['FX', 'KNOB4', 'PLAY'], demo: [['press', 'FX'], ['turn', 'SELECT', 2], ['turn', 'KNOB4', 1], ['press', 'PLAY'], ['wait', 1500]] },
    { t: '<b>Play</b>: improvise over your loop with the bottom keys. Ask a question. Give an answer. End on A.', viz: 'clock', okShift: true, do: { free: 8, white: true }, target: ['KEYS'], demo: [69, 72, 74, 76, 72, 74, 72, 69].map(m => ['raw', m]) },
    { t: 'That is the full path: tone, shape, pitch, pattern, space, performance. Now do it on your FM-1. Then change one thing at a time and listen.', viz: 'grid' }
  ] }],
  quiz: [
    { q: 'Your bass is too bright. What is the best first change?', a: ['Lower the modulator level', 'Lower MASTER', 'Raise the tempo'], c: 0, why: 'Modulator level is brightness.' },
    { q: 'You are in A minor. Which note feels like home?', a: ['C', 'E', 'A'], c: 2, why: 'A is the root.' }] }
];
export const CHORD_NAMES = new Map([[CM, 'C major'], [AM, 'A minor'], [FM_, 'F major'], [GM, 'G major']]);
