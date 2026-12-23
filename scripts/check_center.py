"""P2-G. Independent measurements on the actual meshes and re-imported solids."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from check_rail import intersections, surface, require
from check_step import contacts, inspect, gp_Pnt, gp_Dir, gp_Lin, IntCurvesFace_ShapeIntersector

out = Path('artifacts/p2-6')
models = out/'models'
matrix = Path('artifacts/p1-11/matrix')
keys = ['center-plate', 'guide-0standard', 'guide-dual3m3', 'center-1camM5']


def sections(key, part, center, section):
    c = json.loads((models/(key+'.json')).read_text())['clamp']
    if part == 'rail':
        return
    tripart = c.get('tripart', {}).get('active')
    side = {'clamp_left': -1, 'clamp_a': -1, 'clamp_b': 1, 'clamp_right': 1, 'clamp_center': 0}[part]
    if c.get('vJoint'):
        for z, h in [(8.9, 0), (9.3, .3), (10.15, 1.15), (10.25, 1.15), (11.1, .3), (11.5, 0)]:
            x = center-float(c['clampLength'])/2+.63
            hits = section(1, z, x)
            if not side:
                expected = [-6.3-h, 6.3+h]
            elif tripart:
                expected = [side*(6.6+h)]
            else:
                expected = [float(c['split'])+side*.3+h]
            for y in expected:
                require(min(abs(v-y) for v in hits) < .0001, (key, part, z, y, hits))
    if not side:
        for b in c.get('blocks', []):
            radius, depth = {'M3': (2, 4), 'M4': (2.85, 5), 'M5': (3.25, 6.8)}[b['metric']]
            top = float(c['clampHeight'])-5.4
            for item in b['items']:
                x, y = center+float(item['x']), float(item['y'])
                zs = section(2, x, y)
                require(abs(max(zs)-(top-depth)) < .0001 and zs[-1]-zs[-2] >= .9999, (key, zs))
                ys = section(1, top-.7, x)
                for target in [y-radius, y+radius]:
                    require(min(abs(v-target) for v in ys) < .0001, (key, ys))


def solid_check(path, ref):
    solid, data = inspect(path, ref)
    hits = IntCurvesFace_ShapeIntersector()
    hits.Load(solid, 1e-7)

    def line(axis, p, q):
        point = (q, 0, p) if axis == 1 else (p, q, 0)
        direction = (0, 1, 0) if axis == 1 else (0, 0, 1)
        hits.Perform(gp_Lin(gp_Pnt(*point), gp_Dir(*direction)), -100, 150)
        require(hits.IsDone(), 'STEP section')
        return sorted(hits.WParameter(i+1) for i in range(hits.NbPnt()))

    sections(ref['key'], ref['id'], (data['box'][0]+data['box'][3])/2, line)
    return solid


def main():
    files = sorted(models.glob('*.stl'))
    require(len(files) == 179, 'run verify:center-models')
    for path in files:
        key, part = path.stem.split('_', 1)
        holes = 0 if part in ['rail', 'clamp_center'] else 1
        holes += int('dual' in key and part != 'rail')
        _, mesh, tri, _ = surface(path, holes)
        sections(key, part, mesh.bounds[:, 0].mean(), lambda a,p,q: intersections(tri, a, p, q))
    print('STL', len(files), flush=True)
    if not (matrix/'matrix.json').exists():
        require(len(sys.argv) == 1, 'run verify:step-matrix')
        return
    refs = [r for r in json.loads((matrix/'matrix.json').read_text()) if (models/(r['key']+'.json')).exists()]
    require(len(refs) == len(files), 'matrix mismatch')
    for ref in refs:
        solid_check(matrix/ref['file'], ref)
    print('STEP', len(refs), flush=True)
    for engine in sys.argv[1:]:
        folder = out/engine
        for key in keys:
            group = [r for r in refs if r['key'] == key]
            solids = {}
            for ext in ['stl','step']:
                with TemporaryDirectory() as temp, ZipFile(folder/(key+'-'+ext+'.zip')) as z:
                    require(z.testzip() is None, key)
                    require(z.namelist() == ['picatinny_'+r['id']+'_mm.'+ext for r in group], 'order')
                    for name, ref in zip(z.namelist(), group):
                        part = ref['id']
                        data = z.read(name)
                        if ext == 'stl':
                            require(data == (models/(key+'_'+part+'.stl')).read_bytes(), name)
                            if key == 'center-plate' and part != 'rail':
                                (folder/(part+'.stl')).write_bytes(data)
                        else:
                            path = Path(temp)/name
                            path.write_bytes(data)
                            solids[part] = solid_check(path, ref)
            pairs = contacts(solids)
            print(engine, key, len(group), 'STL and STEP', len(pairs), 'pairs')


if __name__ == '__main__':
    main()
