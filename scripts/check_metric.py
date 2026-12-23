"""P2-F. Measure M3 sections in exported STL and compare both browser archives."""
import json
from tempfile import TemporaryDirectory
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import intersections, require, surface

out = Path("artifacts/p2-5a")
models = out/"models"
matrix = Path("artifacts/p1-11/matrix")


def close(actual, expected, limit=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)


def check(path):
    key, part = path.stem.split("_", 1)
    body = json.loads((models/(key+".json")).read_text())["clamp"]
    require(body["bolt"] == "M3", key)
    n = {"rail": int(key.startswith("metric-band") or key == "metric-axial")+2*(key == "metric-tube"),
         "tube_bridge": 2, "stop_left": 2, "stop_right": 2, "hook_lid": 0, "clamp_center": 0}.get(part, 1)
    if part in ("clamp_a", "clamp_left"):
        n += len(body.get("blocks", [])) + int(key == "metric-post")
    _, mesh, tri, _ = surface(path, n)
    result = dict(name=path.name, volume=mesh.volume)
    if not part.startswith("clamp_"):
        return result
    x = mesh.bounds[:, 0].mean()
    if "zones" in body:
        span = float(body["zones"]["span"])
        x -= (float(body["clampLength"])-2-span)/2
    if part == "clamp_center":
        close(intersections(tri, 2, x, 0)[0], 2.45)
    else:
        side = -1 if part in ("clamp_a", "clamp_left") else 1
        close(max(side*intersections(tri, 1, .75, x+2.55)), 13.2)
        for y, r in [(12.5, 1.7), (14.2, 2.95 if side < 0 else 2.85)]:
            levels = intersections(tri, 2, x, side*y)
            for z in (.75-r, .75+r):
                close(min(levels, key=lambda a: abs(a-z)), z)
    result.update(axis=x)
    return result


rows = [check(p) for p in sorted(models.glob("*.stl"))]
require(len(rows) == 129, "run verify:metric-models")
if sys.argv[1:]:
    from check_step import inspect, contacts
    refs = {r["file"]: r for r in json.loads((matrix/"matrix.json").read_text())}
for engine in sys.argv[1:]:
    folder = out/engine
    for key, parts in [("metric-solo0", ["clamp_a", "clamp_b"]),
                       ("metric-center1", ["rail", "clamp_left", "clamp_center", "clamp_right"]),
                       ("metric-end2", ["rail", "clamp_a", "clamp_b"]),
                       ("metric-tight3", ["rail", "clamp_left", "clamp_center", "clamp_right"])]:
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
                        if key == "metric-solo0":
                            (folder/(part+".stl")).write_bytes(data)
            if solids:
                contacts(solids)
        print(engine, key, len(parts), "STL and STEP")
print(len(rows), "parts", sum("axis" in row for row in rows), "M3 sections")
(out/"sections.json").write_text(json.dumps(rows, indent=2))
