"""Independent STL sections and net volume, plus both downloaded archives."""
import json
import re
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import intersections, require, surface

out = Path("artifacts/p2-1e")
matrix = Path("artifacts/p1-11/matrix")
pitch = 10.0076
angles = np.arange(128)*np.pi/64
unit = np.stack((np.cos(angles), np.sin(angles)), axis=1)


def clip(poly, x, sign):
    result = []
    for a, b in zip(poly, np.roll(poly, -1, axis=0)):
        keep = (a[0]-x)*sign >= 0
        if keep:
            result.append(a)
        if keep != ((b[0]-x)*sign >= 0):
            result.append(a+(b-a)*((x-a[0])/(b[0]-a[0])))
    return np.array(result)


def polygon(poly):
    if not len(poly):
        return 0
    x, y = poly.T
    return (x @ np.roll(y, -1) - y @ np.roll(x, -1))/2


def close(actual, expected, limit=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)


def check(path):
    data = json.loads(path.with_suffix(".json").read_text())
    require(data["schema"] == 23, "version")
    rail = data["rail"]
    block = next((b for b in rail.get("blocks", []) if b["kind"] == "axial"), None)
    holes = 4 if "lugs" in rail else 2 if "tube" in rail or block else 0
    _, mesh, tri, points = surface(path, holes)
    length = float(rail["value"])*(pitch if rail["driver"] == "count" else 1)
    count = int((length+.00001)/pitch)
    slots = (np.arange(count)-(count-1)/2)*pitch
    for y in [-5, 5]:
        close(intersections(tri, 0, y, -1.454)[1:-1],
              [x+d for x in slots for d in (-2.6162, 2.6162)])
    heights = []
    for sign, name in [(-1, "left"), (1, "right")]:
        kind = rail[name]
        extra = float(rail[name+"Length"]) if kind != "none" else 0
        tip = length/2+extra
        close(max(sign*points[:, 0]), tip)
        if not extra:
            continue
        rise = float(rail[name+"Rise"]) if kind == "stop" else 0
        smooth = rail.get(name+"Profile") == "smooth"
        # All extensions retain the full section at the inner shoulder.
        root = sign*(length/2+min(extra/2, 1.99))
        close(intersections(tri, 2, root, .15), [-9.3218, rise])
        close(intersections(tri, 1, -3.03, root), [-10.6045, 10.6045])
        front = points[abs(sign*points[:, 0]-tip) < .00004]
        run = extra-2
        fall = min(3, .5*run) if kind == "free" else rise
        inset = min(3.7, .6*run) if kind == "free" else 3
        height = rise-fall if smooth else rise
        close(max(front[:, 2]), height)
        half = 10.6045-(inset if smooth else 0)
        close([min(front[:, 1]), max(front[:, 1])], [-half, half])
        heights.append(height)
        if not smooth:
            continue
        for t in [.25, .5, .75]:
            u = t*run
            x = sign*(length/2+2+u)
            if kind == "free":
                def shaped(level, drop, radius=1):
                    m = (drop-radius)/(run-radius)
                    v = radius*m/np.hypot(1, m)
                    if u <= v:
                        return level-radius+np.sqrt(radius**2-u**2)
                    if u >= run-radius+v:
                        return level-drop+np.sqrt(radius**2-(u-run+radius)**2)
                    return level-radius+radius*np.hypot(1, m)-m*u
                z = shaped(0, fall, 1.1)
                width = shaped(10.6045, inset, 1.2)
                bottom = -shaped(9.3218, min(2.4, .48*run), 1.1)
                close(min(front[:, 2]), -9.3218+min(2.4, .48*run))
            else:
                z = rise*(1-t)
                width = 10.6045-3+np.sqrt(9-max(0, u-run+3)**2)
            close(intersections(tri, 2, x, .125), [bottom if kind == 'free' else -9.3218, z], .0006)
            close(intersections(tri, 1, -3.03, x), [-width, width], .0006)
    result = dict(name=path.name, entries=heights)
    if block:
        # Subtract the actual perforated part from its uncut counterpart.
        _, bare, _, _ = surface(path.parent/"bare"/path.name, 0)
        seat = -4.2-(2.9972 if block["datum"] == "floor" else 0)
        patch = polygon(clip(clip(unit*3.7, -2.6162, 1), 2.6162, -1))
        expected = 2*(polygon(unit*2.25)*(seat+12.3218)-polygon(unit*3.7)*seat-2.9972*patch)
        close(bare.volume-mesh.volume, expected, .001)
        for p in block["items"]:
            x = float(p["x"])
            close(intersections(tri, 2, x, 0), [])
            close(intersections(tri, 2, x, 3), [-12.3218, seat])
        result.update(removed=bare.volume-mesh.volume, datum=block["datum"])
    return result


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


models = sorted((out/"models").glob("*.stl"))
require(len(models) == 38, "run verify:end-models")
rows = [check(p) for p in models]
parts = ["rail", "clamp_left", "clamp_center", "clamp_right", "stop_right"]
for engine in sys.argv[1:]:
    folder = out/engine
    require((folder/"mixed.stl").read_bytes() == (out/"models/end-mixed.stl").read_bytes(), "mixed STL")
    require(normalized((folder/"mixed.step").read_bytes()) ==
            normalized((matrix/"end-mixed_rail.step").read_bytes()), "mixed STEP")
    for ext in ["stl", "step"]:
        with zipfile.ZipFile(folder/("assembly-"+ext+".zip")) as archive:
            require(archive.namelist() == ["picatinny_"+part+"_mm."+ext for part in parts], "inventory")
            for part, file in zip(parts, archive.namelist()):
                data = archive.read(file)
                if ext == "step":
                    require(normalized(data) == normalized((matrix/("end-slide3_"+part+".step")).read_bytes()), file)
                else:
                    require(data == (out/"models/assembly"/(part+".stl")).read_bytes(), file)
    print(engine, len(parts), "STL and STEP")
print(len(rows), "rails", sorted(set((r["datum"], round(r["removed"], 4)) for r in rows if "datum" in r)))
(out/"sections.json").write_text(json.dumps(rows, indent=2))
