"""Check catalog test exports without calling JavaScript or repairing STL geometry."""
import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED

import numpy as np
from check_rail import area, floor, intersections, require, side, surface

root = Path("artifacts/stage5")
folders = sorted((root/"models").glob("*/project.json"))
require(len(folders) == 73, "generate catalog cases first")
# Medium clearance, countersunk diameter, head diameter and height, nut
# flats and height, short insert hole and depth. See docs/CATALOGO.md.
sizes = {"M3": (3.4, 6.72, 5.5, 3, 5.5, 2.4, 4, 4),
         "M4": (4.5, 8.96, 7, 4, 7, 3.2, 5.7, 5),
         "M5": (5.5, 11.2, 8.5, 5, 8, 4.7, 6.5, 6.8)}
errors, volumes, files, archives = [], [], [], []
unit = 64*math.sin(math.pi/64)


def near(actual, expected):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=.0001)
    errors.append(float(np.max(np.abs(np.asarray(actual)-expected))))


def clamp_gross(length, width, top, sign):
    # Independent integration of the original lip and transverse closure.
    levels = [-5.4, -3.3607, -3.0607, -2.5273, 0]
    inside = [8.2652, 10.3045, 10.9045, 10.9045, 8.3772]
    base = sum((levels[i+1]-levels[i])*(width-(inside[i]+inside[i+1])/2) for i in range(4))
    z = .75+2.25*np.sin(np.linspace(-math.pi/2, math.pi/2, 65))
    chord = 4.5*np.cos(np.linspace(-math.pi/2, math.pi/2, 65))
    levels = sorted([*z, 0])
    bore = 0
    for a, b in zip(levels, levels[1:]):
        zz = np.array([a, (a+b)/2, b])
        reach = 12.7-8.3772+zz if a < 0 else np.full(3, 12.4)
        bore += (b-a)*np.dot([1, 4, 1], np.interp(zz, z, chord)*reach)/6
    seat = unit*3.7**2 if sign < 0 else math.sqrt(3)*7.2**2/2
    return length*(base+top*(width-.3))-bore-seat*(width-12.7)


def opening(tri, block, item, adjust, origin, width, top, bottom):
    x, y = origin+float(item["x"]), float(item["y"])
    h = top-bottom
    kind = block["kind"]
    d, sink, head, k, flats, nut, hole, depth = sizes[block.get("metric", "M4")]
    r = (d+adjust)/2
    z = bottom+.004
    band = kind == "band"
    if band:
        dx, dy = float(block["span"])/2, float(block["gap"])/2
    elif kind == "inserts":
        dx = dy = hole/2
        z = top-.1
    else:
        dx, dy = r+float(block.get("travel", 0))/2, r
    if item["angle"]:
        dx, dy = dy, dx
    # Sections along both axes. Multiple openings may lie on the same scan.
    def scan(axis, level, half):
        a, b = (x, y) if axis == 0 else (y, x)
        hits = intersections(tri, axis, b, level) if axis == 0 else intersections(tri, axis, level, b)
        near([max(t for t in hits if t < a), min(t for t in hits if t > a)], [a-half, a+half])
    scan(0, z, dx)
    scan(1, z, dy)
    if kind == "inserts":
        near(intersections(tri, 2, x, y), [bottom, top-depth])
        return unit*dx**2*depth
    require(len(intersections(tri, 2, x, y)) == 0, "passage blocked")
    if band:
        return 4*dx*dy*h
    if kind == "nuts":
        w, nh = flats+.2, nut+.2
        mid = (top+bottom)/2
        outside = math.copysign(width, y)
        # Verify the nut can slide from either exterior side to its seat.
        for f in (0, .25, .5, .75, .99):
            yy = y+(outside-y)*f
            hits = intersections(tri, 0, yy, mid)
            near([max(t for t in hits if t < x), min(t for t in hits if t > x)], [x-w/2, x+w/2])
        near(intersections(tri, 2, x, outside-math.copysign(.1, y)),
             [bottom, mid-nh/2, mid+nh/2, top])
        hits = intersections(tri, 1, mid, x)*np.sign(y)
        near(max(hits), abs(y)-w/math.sqrt(3))
        return unit*r*r*(h-nh)+nh*(w*(width-abs(y))+w*w*math.sqrt(3)/4)
    if kind == "counterbore":
        rim = head/2+.2
        scan(0, top-.1, rim)
        near(intersections(tri, 2, x+(rim+r)/2, y), [bottom, top-k-.2])
        return unit*(r*r*(h-k-.2)+rim*rim*(k+.2))
    if kind == "countersink":
        rim = sink/2+.1
        for f in [.1, .5, .9]:
            drop = f*(rim-r)
            scan(0, top-drop, rim-drop)
        return unit*(r*r*(h-rim+r)+(rim**3-r**3)/3)
    return (unit*r*r+2*r*float(block.get("travel", 0)))*h


def check(path, support, sign, center):
    cuts = [(b, p) for b in support.get("blocks", []) for p in b["items"]
            if not p["removed"] and (not sign or float(p["y"])*sign > 0)]
    for block in support.get('blocks', []):
        if block.get('pattern') == 'amps':
            x, y = (1.496*12.7, 1.181*12.7) if block['angle'] == 0 else (1.181*12.7, 1.496*12.7)
            near([(float(p['x']), float(p['y'])) for p in block['items']], [(-x, y), (x, y), (-x, -y), (x, -y)])
    channels = sum({"inserts": 0, "nuts": 2}.get(b["kind"], 1) for b, _ in cuts)
    _, mesh, tri, _ = surface(path, channels+int(bool(sign)))
    if sign:
        length = float(support["clampLength"])
        width = float(support["clampWidth"])/2
        bottom, top = -5.4, float(support["clampHeight"])-5.4
        require(float(support["split"]) == 0, "fixture split")
        target = clamp_gross(length, width, top, sign)
        near(intersections(tri, 2, center, sign*11.7), [-5.4, -1.5, 3, top])
        near(intersections(tri, 2, center+4.49, sign*7.6), [0, top])
        near(intersections(tri, 1, -4.3, center+4.49)[0 if sign > 0 else -1], sign*9.3652)
        require(not len(intersections(tri, 1, .75, center)), "closure blocked")
    else:
        n = int(support["value"])
        length, width = n*10.0076, float(support["width"])/2
        require(support["driver"] == "count" and not support["independent"], "fixture rail")
        top, bottom = -9.3218, -9.3218-float(support["thickness"])
        target = area(side)*length-area(floor)*n*5.2324+length*2*width*(top-bottom)
        near(intersections(tri, 1, -4.3, 0), [-9.3652, 9.3652])
        near(intersections(tri, 2, -5.0038, .137), [bottom, -2.9972])
    for outer in ([sign] if sign else [-1, 1]):
        hits = intersections(tri, 0, outer*(width-.1), bottom+.003)
        near(hits[[0, -1]], [center-length/2+.2, center+length/2-.2])
        target -= .09*(top-bottom)
    for block, point in cuts:
        target -= opening(tri, block, point, float(support["adjustment"] or 0), center, width, top, bottom)
    require(abs(mesh.volume-target)<=max(.001, target*1e-5), "volume")
    volumes.append(abs(mesh.volume/target-1))
    files.append(str(path.relative_to(root)))


for browser in sys.argv[1:]:
    folders.append(root/browser/"project.json")
    for reference in (root/"models/project").glob("picatinny_*"):
        if reference.name != "picatinny_clamp_mm.zip":
            require((root/browser/reference.name).read_bytes() == reference.read_bytes(), "browser vs Node")

for project in folders:
    d = json.loads(project.read_text(encoding="utf-8"))
    folder = project.parent
    names = []
    try:
        if "rail" in d:
            names.append("picatinny_rail_mm.stl")
            check(folder/names[0], d["rail"], 0, 0)
        if "clamp" in d:
            for sign, half in [(-1, "a"), (1, "b")]:
                names.append("picatinny_clamp_"+half+"_mm.stl")
                check(folder/names[-1], d["clamp"], sign, -5.0038 if "rail" in d else 0)
            for scope in (["clamp"] if len(names)==2 else ["clamp", "assembly"] if folder.parent.name=="models" else ["assembly"]):
                path = folder/("picatinny_"+scope+"_mm.zip")
                with ZipFile(path) as archive:
                    require(archive.namelist()==(names[-2:] if scope=="clamp" else names), "inventory")
                    require(archive.testzip() is None, "CRC")
                    for entry in archive.infolist():
                        require(entry.compress_type == ZIP_STORED, "method")
                        require(archive.read(entry) == (folder/entry.filename).read_bytes(), "STL and ZIP differ")
                archives.append(str(path.relative_to(root)))
    except Exception:
        print("Failed", folder)
        raise
summary = dict(projects=len(folders), stl=len(files), zip=len(archives), max_error_mm=max(errors),
               max_relative_volume_error=max(volumes))
print(summary)
(root/"trimesh.json").write_text(json.dumps({**summary,"files":files,"archives":archives},indent=2),encoding="utf-8")
