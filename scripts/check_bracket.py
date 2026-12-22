"""Independent wall, bore and continuity checks on exported triangle records."""
import json
import re
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import intersections, require, surface

out = Path("artifacts/p2-2")
models = out/"models"
matrix = Path("artifacts/p1-11/matrix")


def close(actual, expected, limit=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)


def check(path):
    key, part = path.stem.split("_", 1)
    body = json.loads((models/(key+".json")).read_text())["clamp"]
    b = body["bracket"]
    holes = 1 + len(body.get("blocks", []))
    n = {"rail": 0, "clamp_a": holes + b["through"], "clamp_b": 1,
         "stop_left": 2, "stop_right": 2}[part]
    _, mesh, tri, _ = surface(path, n)
    result = dict(name=path.name, volume=mesh.volume)
    if part != "clamp_a":
        return result
    _, plain, _, _ = surface(models/"bare"/(key+".stl"), holes)
    x = plain.bounds[:, 0].mean()
    roof = float(body["clampHeight"]) - 5.4
    y = -float(body["clampWidth"])/2
    length, height, thickness = map(float, [b["length"], b["height"], b["thickness"]])
    top, inner = roof+height, y+thickness
    # Same planes at both ends and three elevations. No internal seam.
    for sign in (-1, 1):
        a = x + sign*(length/2-.4)
        for h in (.1, height/2, height-.1):
            close(intersections(tri, 1, roof+h, a), [y, inner])
        zz = intersections(tri, 2, a, y+thickness/2)
        close(zz[-1], top)
        require(zz[-2] < roof-.1, "disconnected foot")
    close(intersections(tri, 0, y+thickness/2, top-.1), [x-length/2, x+length/2])
    area = 0
    if b["through"]:
        p = b["point"] or {"x": 0, "z": np.floor(height*5000+.500001)/10000}
        a, z = x+float(p["x"]), roof+float(p["z"])
        radius = (4.5+float(body["adjustment"] or 0))/2
        close(intersections(tri, 1, z, a), [])
        for q in (y+.01, inner-.01):
            close(intersections(tri, 0, q, z), [x-length/2, a-radius, a+radius, x+length/2])
            close(intersections(tri, 2, a, q)[-3:], [z-radius, z+radius, top])
        area = 64*np.sin(np.pi/64)*radius**2
        result.update(axis=[a, z], diameter=2*radius)
    added = mesh.volume-plain.volume
    # Each STL plane is stored as a single-precision coordinate. At Z=154.6
    # the rounding error alone contributes 0.0092 mm³ on the widest wall.
    def span(a, b):
        return float(np.float32(b))-float(np.float32(a))
    expected = span(y, inner)*(span(x-length/2, x+length/2)*span(roof, top)-area)
    close(added, expected, .005)
    result.update(added=added, thickness=thickness)
    return result


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


rows = [check(p) for p in sorted(models.glob("*.stl"))]
require(len(rows) == 31, "run verify:bracket-models")
for engine in sys.argv[1:]:
    folder = out/engine
    for name, key, parts in [("pair", "wall-manual", ["clamp_a", "clamp_b"]),
                             ("assembly", "wall-zip", ["rail", "clamp_a", "clamp_b", "stop_left", "stop_right"])]:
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
print(len(rows), "parts", sum("added" in row for row in rows), "brackets")
(out/"sections.json").write_text(json.dumps(rows, indent=2))
