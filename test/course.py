"""Runs the full course in a browser. Each step must pass with its own "Show me" demo.
Usage: python3 -m http.server -d public 8787 & python3 test/course.py [url]"""
import sys, asyncio
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8787/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto(URL); await pg.mouse.click(5, 5)
        r = await pg.evaluate('''async () => { const F = window.__fm, bad = []; let n = 0; window.__count = 1; window.__fast = .3; await F.eng.start(); const z = ms => new Promise(r => setTimeout(r, ms));
          for (let S = 0; S < F.STAGES.length; S++) for (let L = 0; L < F.STAGES[S].lessons.length; L++) { F.prog.open = true; location.hash = `#/${S+1}/${L+1}`; await z(60);
            const steps = F.STAGES[S].lessons[L].steps; for (let i = 0; i < steps.length; i++) { if (i) F.step(i); n++; const d = steps[i].do; if (d && !d.beat) { await F.demo(); if (!F.st.done) await z(3000); if (!F.st.done) bad.push([S+1, L+1, i+1]); } } }
          return { n, bad }; }''')
        print(r, 'errors:', errs); await b.close(); sys.exit(bool(r['bad'] or errs))
asyncio.run(main())
