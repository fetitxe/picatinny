"""Independent measurements of the civil panel layout and the actual CAD files."""
import json
from pathlib import Path
from check_axial import check
from check_step import inspect, require, contacts

base = Path('artifacts/p2-5b/panel')
refs = json.loads((base/'matrix.json').read_text())
require(len(refs) == 28, "run verify:dual-models")
rows = []
for ref in refs:
    key = ref['key']
    project = json.loads((base/(key+'.json')).read_text())
    block, = project['rail']['blocks']
    count = block['count']
    xs = [float(p['x']) for p in block['items']]
    gaps = [b-a for a, b in zip(xs, xs[1:])]
    require(len(xs) == count and block["grid"] == 20, key)
    require(min(gaps) >= 20 and all(g % 20 == 0 for g in gaps), key)
    require(max(gaps)-min(gaps) <= 20, key)
    edge = {6: 20, 18: 80, 64: 310}[int(project["rail"]["value"])]
    require(xs[0] == -edge and xs[-1] == edge, key)
    rows.append(check(base/(key+'.stl')))
    inspect(base/ref["file"], ref)
solids = {}
for ref in json.loads((base/'assembly.json').read_text()):
    part = ref['id']
    solids[part], _ = inspect(base/('example-'+part+'.step'), ref)
    model = base/'panel-M4-floor3.stl' if part == 'rail' else base.parent/'models'/('dual-panel3_'+part+'.stl')
    require((base/('example-'+part+'.stl')).read_bytes() == model.read_bytes(), part)
require(len(contacts(solids)) == 6, 'combined example')
print(len(rows), "panel Rails, STL and STEP, max STL volume difference", max(r["error"] for r in rows))
(base/'sections.json').write_text(json.dumps(rows, indent=2))
