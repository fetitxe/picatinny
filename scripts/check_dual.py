"""P2-F. Measure both transverse axes in exported STL and compare both browser archives."""
import json
from tempfile import TemporaryDirectory
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import intersections, require, surface

out = Path("artifacts/p2-5b")
models = out/"models"
matrix = Path("artifacts/p1-11/matrix")


def close(actual, expected, limit=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)


def check(path):
    key, part = path.stem.split("_", 1)
    body = json.loads((models/(key+".json")).read_text())["clamp"]
    require(body["secondBolt"], key)
    n = {"rail": 2 if key.startswith("dual-panel") else 0, "stop_left": 2, "stop_right": 2, "clamp_center": 1}.get(part, 2)
    if part in ("clamp_b", "clamp_right") and key.startswith("dual-hole"):
        n += 1
    _, mesh, tri, _ = surface(path, n)
    result = dict(name=path.name, volume=mesh.volume)
    if not part.startswith("clamp_"):
        return result
    base = mesh.bounds[:, 0].mean()
    row = body["zones"]
    span = float(row["span"])
    edge = (float(body["clampLength"])-2-span)/2
    pads = sorted(map(float, row["centers"] or np.linspace(-edge, edge, row["count"])))
    lo = min(pads, key=abs)
    hi = max(pads, key=lambda a: abs(a-lo))
    small = body.get("bolt") == "M3"
    seat, bore, head, nut = (13.2, 1.7, 2.95, 2.85) if small else (12.7, 2.25, 3.7, 3.6)
    side = {"clamp_center": 0, "clamp_a": -1, "clamp_left": -1}.get(part, 1)
    for x, height in [(base+lo, .75), (base+hi, 6.5)]:
        if side:
            close(max(side*intersections(tri, 1, height, x+2.55)), seat)
        for y, r in ([(12, bore), (14, head if side < 0 else nut)] if side else [(0, bore)]):
            levels = intersections(tri, 2, x, side*y)
            if not side and height < 1:
                close(levels[0], height+r)
                continue
            for z in (height-r, height+r):
                close(min(levels, key=lambda a: abs(a-z)), z)
    result.update(axis=[base+lo,base+hi])
    return result


rows = [check(p) for p in sorted(models.glob("*.stl"))]
require(len(rows) == 208, "run verify:dual-models")
if sys.argv[1:]:
    from check_step import inspect, contacts
    refs = {r["file"]: r for r in json.loads((matrix/"matrix.json").read_text())}
for engine in sys.argv[1:]:
    folder = out/engine
    from check_axial import check as check_rail
    check_rail(folder/'panel.stl')
    panel = out/'panel'
    expected = next(r for r in json.loads((panel/'matrix.json').read_text()) if r['key']=='panel-M4-floor3')
    inspect(folder/'panel.step', expected)
    for key, parts in [("dual-alone0", ["clamp_a", "clamp_b"]),
                       ("dual-panel1", ["rail", "clamp_left", "clamp_center", "clamp_right"]),
                       ("dual-end2", ["rail", "clamp_a", "clamp_b"]),
                       ("dual-manual3", ["rail", "clamp_left", "clamp_center", "clamp_right"])]:
        for ext in ["stl", "step"]:
            solids = {}
            with TemporaryDirectory() as temp, zipfile.ZipFile(folder/(key+"-"+ext+".zip")) as archive:
                require(archive.testzip() is None, key)
                require(archive.namelist() == ["picatinny_"+part+"_mm."+ext for part in parts], "inventory")
                for part, file in zip(parts, archive.namelist()):
                    data = archive.read(file)
                    if ext == "step":
                        path = Path(temp)/file
                        path.write_bytes(data)
                        solids[part], _ = inspect(path, refs[key+"_"+part+".step"])
                    else:
                        require(data == (models/(key+"_"+part+".stl")).read_bytes(), file)
                        if key == "dual-alone0" or (key == "dual-panel1" and part == "clamp_center"):
                            (folder/(part+".stl")).write_bytes(data)
            if solids:
                contacts(solids)
        print(engine, key, len(parts), "STL and STEP")
print(len(rows), "parts", sum("axis" in row for row in rows), "dual bodies")
(out/"sections.json").write_text(json.dumps(rows, indent=2))
