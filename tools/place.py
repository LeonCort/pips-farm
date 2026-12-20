"""Write Leon's stamps from the island map editor (isle.html?edit=1, src/isle/edit.js) into src/isle/place/.

    python3 tools/place.py pips-place.txt      the text from "Copy", "Download" or a "Send to Claude" log blob

The text holds blocks that start with a line '//// src/isle/place/<area>.js' (the whole file follows) or
'//// delete src/isle/place/<area>.js'. A log blob (JSON with a "text" field) is unwrapped first.
Only files under src/isle/place/ with a plain area id as name are written. Then build, test and commit as usual.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'src', 'isle', 'place')


def main(path):
    raw = open(path, encoding='utf-8').read()
    try:
        raw = json.loads(raw)['text']
    except (ValueError, KeyError, TypeError):
        pass
    os.makedirs(DIR, exist_ok=True)
    parts = re.split(r'^//// (.*)$', raw, flags=re.M)
    done = []
    for head, body in zip(parts[1::2], parts[2::2]):
        m = re.fullmatch(r'(delete )?src/isle/place/([a-z][a-z0-9]{0,7})\.js', head.strip())
        if not m:
            sys.exit('bad block header: ' + head)
        f = os.path.join(DIR, m.group(2) + '.js')
        if m.group(1):
            if os.path.exists(f):
                os.remove(f)
            done.append('deleted ' + m.group(2))
            continue
        body = body.strip('\n') + '\n'
        if not re.match(r'^(/\*.*?\*/\n)?PLACE\.' + m.group(2) + r' = \{', body, flags=re.S):
            sys.exit('block for ' + m.group(2) + ' does not look like a place file')
        open(f, 'w', encoding='utf-8').write(body)
        done.append('wrote ' + m.group(2))
    print('\n'.join(done) or 'nothing in the file')


if __name__ == '__main__':
    main(sys.argv[1])
