"""Independent lid, shoulders, skirt and clearance checks on exported triangle records."""
import json
import re
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import intersections, require, surface

out = Path("artifacts/p2-4")
models = out/"models"
matrix = Path("artifacts/p1-11/matrix")


def close(actual, expected, limit=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)


def check(path):
    key, part = path.stem.split("_", 1)
    body = json.loads((models/(key+".json")).read_text())["clamp"]
    b = body["hook"]
    holes = 1 + len(body.get("blocks", []))
    n = {"rail": 0, "clamp_a": holes, "clamp_b": 1, "stop_left": 2, "stop_right": 2, "hook_lid": 0}[part]
    _, mesh, tri, _ = surface(path, n)
    result = dict(name=path.name, volume=mesh.volume)
    if part != "hook_lid":
        return result
    _, base, hook, _ = surface(models/(key+"_clamp_a.stl"), holes)
    x = base.bounds[:, 0].mean()+float(b["x"] or 0)
    z = float(body["clampHeight"]) - 5.4
    y = -float(body["clampWidth"])/2
    length, diameter = map(float, [b["length"], b["diameter"]])
    edge = y-diameter-3.6
    left, right = edge-2.3, y+5.3
    close(mesh.bounds, [[x-length/2, left, z+4], [x+length/2, right, z+14.3]])
    for a in (x-length/2+.1, x, x+length/2-.1):
        for dz, spans in [(5, [left, left+2]), (7, [left, left+2, right-2, right]),
                          (9, [left, edge+3, right-2, right]), (11, [left, edge+3, y, right]),
                          (12, [left, right])]:
            close(intersections(tri, 1, z+dz, a), spans)
        for t in (edge+1, y+1):
            close(intersections(tri, 2, a, t)[0], intersections(hook, 2, a, t)[-1])
        mid = y-diameter/2-.3
        bottom = intersections(tri, 2, a, mid)[0]
        floor = intersections(hook, 2, a, mid)[-1]
        close(bottom-floor-diameter, 8.3-diameter)
    close(mesh.volume, length*((right-left)*3+5.3*4.6+16), .005)
    result.update(clearance=8.3-diameter, x=x)
    return result


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


rows = [check(p) for p in sorted(models.glob("*.stl"))]
require(len(rows) == 44, "run verify:lid-models")
for engine in sys.argv[1:]:
    folder = out/engine
    for name, key, parts in [("pair", "lid-manual", ["clamp_a", "clamp_b", "hook_lid"]),
                             ("assembly", "lid-zip", ["rail", "clamp_a", "clamp_b", "hook_lid", "stop_left", "stop_right"])]:
        for ext in ["stl", "step"]:
            with zipfile.ZipFile(folder/(name+"-"+ext+".zip")) as archive:
                require(archive.namelist() == ["picatinny_"+part+"_mm."+ext for part in parts], "inventory")
                for part, file in zip(parts, archive.namelist()):
                    data = archive.read(file)
                    if name == "pair" and part == "hook_lid":
                        single = (folder/("hook_lid."+ext)).read_bytes()
                        require((normalized(single) == normalized(data)) if ext == "step" else single == data, file)
                    if ext == "step":
                        require(normalized(data) == normalized((matrix/(key+"_"+part+".step")).read_bytes()), file)
                    else:
                        require(data == (models/(key+"_"+part+".stl")).read_bytes(), file)
                        if name == "pair" and part != "hook_lid":
                            (folder/(part+".stl")).write_bytes(data)
        print(engine, name, len(parts), "STL and STEP")
print(len(rows), "parts", sum("clearance" in row for row in rows), "lids")
(out/"sections.json").write_text(json.dumps(rows, indent=2))
