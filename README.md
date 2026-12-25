# Learn the FM-1

An interactive course for the M-VAVE FM-1: music theory and FM synthesis on a working on-screen trainer.
Static site. No build step. Hosted on Cloudflare Workers static assets. Each push to `main` deploys.

## Course

| Stage | Topic | Builds on |
| --- | --- | --- |
| 1 | Sound: pitch, volume, tone, main controls | - |
| 2 | Notes: key names, half steps | 1 |
| 3 | Scales: major, minor, melody, transpose | 2 |
| 4 | Rhythm: beat, tempo, 1/4 to 1/16 | 1 |
| 5 | Chords: intervals, triads, progression, MONO/POLY | 2, 3 |
| 6 | Shape the sound: ENV, FX, LFO | 1 |
| 7 | How FM works: carrier, modulator, ratio, algorithm, feedback | 1, 6 |
| 8 | Arpeggiator | 4, 5 |
| 9 | Sequencer | 3, 4 |
| 10 | Make a track | all |

A stage opens when you pass the check in the stage before it. "Open all stages" on the first page removes the lock.

## Files

- `public/js/lessons.js`: all course text, tasks, demos, and checks. Edit this to change the course.
- `public/js/device.js`: trainer logic (modes, pages, ARP, SEQ).
- `public/js/worklet.js`: six-operator FM sound engine. `audio.js`: effects. `voices.js`: algorithms and 16 presets.
- `public/js/panel.js`: panel, touch, mouse, and keys. `viz.js`: screen and diagrams. `app.js`: course flow.

## Run and test

```sh
npm install && npm run dev
# test: needs Python Playwright
python3 -m http.server -d public 8787 & npm test
```

The test runs the "Show me" demo of each step and confirms that it completes the task.

## Differences from the real FM-1

- Control names, page order, and ranges follow the manual dated August 2026. Early firmware has another page order.
- The 16 presets and all sounds are original. The real unit has 128 factory presets.
- The manual does not list the ARP and SEQ rate values, or which keys show the 16 steps. The trainer uses common rates and the 16 bottom keys.
- SEQ Chain and Step are our reading of the manual (patterns in a row, pattern length).
- A long press on REC or OCT locks it in the trainer, because you cannot hold and turn with one pointer.

Unofficial. Not made or approved by M-VAVE. Archivo font: SIL Open Font License (`public/fonts/OFL.txt`).
