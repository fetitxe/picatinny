"""Independent hook aperture, root, floor and continuity checks on exported triangle records."""
import json
import re
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import intersections, require, surface

out = Path("artifacts/p2-3")
models = out/"models"
matrix = Path("artifacts/p1-11/matrix")


def close(actual, expected, limit=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)


def check(path):
    key, part = path.stem.split("_", 1)
    body = json.loads((models/(key+".json")).read_text())["clamp"]
    b = body["hook"]
    holes = 1 + len(body.get("blocks", []))
    n = {"rail": 0, "clamp_a": holes, "clamp_b": 1, "stop_left": 2, "stop_right": 2}[part]
    _, mesh, tri, _ = surface(path, n)
    result = dict(name=path.name, volume=mesh.volume)
    if part != "clamp_a":
        return result
    _, plain, _, _ = surface(models/"bare"/(key+".stl"), holes)
    x = plain.bounds[:, 0].mean()+float(b["x"] or 0)
    z = float(body["clampHeight"]) - 5.4
    y = -float(body["clampWidth"])/2
    length, diameter = map(float, [b["length"], b["diameter"]])
    gap = diameter+.6
    edge = y-gap-3
    for a in (x-length/2+.1, x, x+length/2-.1):
        for dz, spans in [(1.5, [edge, y+3]), (3.01, [edge, edge+3, y, y+3]),
                          (7.99, [edge, edge+3, y, y+3]), (8.01, [y, y+3])]:
            close(intersections(tri, 1, z+dz, a), spans)
        close(intersections(tri, 2, a, edge+1.5), [z, z+8])
        close(intersections(tri, 2, a, y-gap/2), [z, z+3])
        levels = intersections(tri, 2, a, y+1.5)
        close(levels[-1], z+10)
        require(levels[-2] < z-.1, "root seam")
    close(intersections(tri, 0, edge+1.5, z+6), [x-length/2, x+length/2])
    close(mesh.bounds[0, 1], edge)
    close(mesh.bounds[1, 2], z+10)
    added = mesh.volume-plain.volume
    close(added, length*3*(10+gap+3+5), .005)
    result.update(added=added, opening=gap, x=x)
    return result


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


rows = [check(p) for p in sorted(models.glob("*.stl"))]
require(len(rows) == 31, "run verify:hook-models")
for engine in sys.argv[1:]:
    folder = out/engine
    for name, key, parts in [("pair", "hook-manual", ["clamp_a", "clamp_b"]),
                             ("assembly", "hook-zip", ["rail", "clamp_a", "clamp_b", "stop_left", "stop_right"])]:
        for ext in ["stl", "step"]:
            with zipfile.ZipFile(folder/(name+"-"+ext+".zip")) as archive:
                require(archive.namelist() == ["picatinny_"+part+"_mm."+ext for part in parts], "inventory")
                for part, file in zip(parts, archive.namelist()):
                    data = archive.read(file)
                    if ext == "step":
                        require(normalized(data) == normalized((matrix/(key+"_"+part+".step")).read_bytes()), file)
                    else:
                        require(data == (models/(key+"_"+part+".stl")).read_bytes(), file)
                        if name == "pair":
                            (folder/(part+".stl")).write_bytes(data)
        print(engine, name, len(parts), "STL and STEP")
print(len(rows), "parts", sum("added" in row for row in rows), "hooks")
(out/"sections.json").write_text(json.dumps(rows, indent=2))
