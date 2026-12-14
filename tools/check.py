"""Rebuild the pages from src/ and compare them with the committed ones.

    python3 tools/check.py

Passes when every page is identical apart from the version stamp (app-ver).
Also check Island finish inheritance and scene coverage using Node.js.
"""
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
for test in ('island-finishes', 'stone', 'island-coverage'):
    print('Running', test, flush=True)
    subprocess.run(['node', 'tests/' + test + '.js'], cwd=ROOT, check=True)

print('Running terrain preview', flush=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'terrain'], cwd=ROOT, check=True)

print('Running canyon traversal', flush=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'canyon'], cwd=ROOT, check=True)

print('Running bridge traversal', flush=True)
for quality in ('low', 'full', 'ultra'):
    subprocess.run(['node', 'tests/island-coverage.js', quality, 'bridge'], cwd=ROOT, check=True)

print('Running stream and hidden shelf', flush=True)
for quality in ('low', 'full', 'ultra'):
    subprocess.run(['node', 'tests/island-coverage.js', quality, 'falls'], cwd=ROOT, check=True)

print('River crossing variants', flush=True)
for crossing in ('mixed', 'ford', 'bridge', 'deep'):
    for width in ('normal', 'wide'):
        subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'river', crossing, width], cwd=ROOT, check=True)

print('Valley route, ocean cutouts and lake access', flush=True)
for quality in ('low', 'full', 'ultra'):
    subprocess.run(['node', 'tests/island-coverage.js', quality, 'valley'], cwd=ROOT, check=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'valley', 'mountain'], cwd=ROOT, check=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'compare'], cwd=ROOT, check=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'terraces'], cwd=ROOT, check=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'rises'], cwd=ROOT, check=True)
subprocess.run(['node', 'tests/island-coverage.js', 'ultra', 'reach'], cwd=ROOT, check=True)
print('Discovery and northwest region routes', flush=True)
for terrain in ('discovery', 'northwest'):
    subprocess.run(['node', 'tests/island-coverage.js', 'ultra', terrain], cwd=ROOT, check=True)
