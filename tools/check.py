"""Rebuild the pages from src/ and compare them with the committed ones.

    python3 tools/check.py

Passes when every page is identical apart from the version stamp (app-ver).
Also check Island finish inheritance and scene coverage using Node.js.
"""
from concurrent.futures import ThreadPoolExecutor
import os, re, subprocess, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import build, GAMES, ROOT

PAGES = (*GAMES, 'index.html')
ver = lambda s: re.sub(r'<meta name="app-ver" content="[^"]*">', '', s)

with tempfile.TemporaryDirectory() as tmp:
    build(tmp)
    bad = 0
    for p in PAGES:
        new = ver(open(os.path.join(tmp, p)).read())
        old = ver(open(os.path.join(ROOT, p)).read())
        if new == old:
            print('same   ', p, len(new))
            continue
        bad += 1
        i = next((i for i in range(min(len(new), len(old))) if new[i] != old[i]), min(len(new), len(old)))
        print('DIFFERS', p, 'at char', i)
        print('  built: ', repr(new[max(0, i - 120):i + 120]))
        print('  commit:', repr(old[max(0, i - 120):i + 120]))
if bad:
    sys.exit(1)

# Coverage loads the committed Island bundle. Check its source parity first.
for test in ('first-hour-path', 'first-hour-save', 'recipes', 'story-system', 'island-finishes', 'stone', 'island-coverage'):
    print('Running', test, flush=True)
    subprocess.run(['node', 'tests/' + test + '.js'], cwd=ROOT, check=True)

# Independent Node VMs. Bound concurrency to keep geometry memory predictable.
cases = [('ultra', 'brook', 'full', 'mill', 'yard')]
cases += [(q, 'brook', 'full', 'mill', 'opening', preset) for q, preset in [('low','green'), ('full','cove'), ('ultra','cove'), ('low','landing'), ('ultra','landing')]]
cases += [(q, 'brook', 'full', 'mill', 'opening', 'landing', 'days') for q in ('low','ultra')]
cases += [(q, scene) for scene in ('bridge', 'falls', 'valley') for q in ('low', 'full', 'ultra')]
cases += [('ultra', 'river', crossing, width)
          for crossing in ('mixed', 'ford', 'bridge', 'deep') for width in ('normal', 'wide')]
cases.append(('ultra', 'valley', 'mountain'))
cases += [('ultra', scene) for scene in
          ('terrain', 'canyon', 'compare', 'terraces', 'rises', 'reach', 'discovery', 'northwest')]

def coverage(args):
    print('Running', *args, flush=True)
    subprocess.run(['node', 'tests/island-coverage.js', *args], cwd=ROOT, check=True)

with ThreadPoolExecutor(max_workers=2) as pool:
    for result in pool.map(coverage, cases):
        pass
