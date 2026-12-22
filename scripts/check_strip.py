"""Independent STL sections and net volume, plus both downloaded archives."""
import math
import json
import re
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import area, floor, intersections, require, side, surface

out = Path("artifacts/p2-1d")
matrix = Path("artifacts/p1-11/matrix")
pitch = 10.0076
unit = 64*math.sin(math.pi/64)


def near(actual, expected, tolerance=.0001):
    np.testing.assert_allclose(actual, expected, rtol=0, atol=tolerance)


def check(path):
    data = json.loads(path.with_suffix(".json").read_text())
    rail = data["rail"]
    require(data["schema"] == 15 and rail["lugs"]["expanded"], "version")
    cuts = [(b["kind"], b.get("metric"), float(p["x"]), float(p["y"]))
            for b in rail.get("blocks", []) for p in b["items"]]
    holes = sum({"magnet": 0, "nuts": 2}.get(k, 1) for k, metric, x, y in cuts)
    _, mesh, tri, _ = surface(path, holes)
    thickness = float(rail["thickness"])
    count = int(rail["value"])
    length = count*pitch
    bottom = -9.3218-thickness
    mid = bottom+thickness/2
    edges = {}
    pads = {}
    net = 0
    for sign, name in [(-1, "negative"), (1, "positive")]:
        edge = 7.8359+float(rail[name]) if rail["independent"] else float(rail["width"])/2
        edges[sign] = edge
        net += edge*length
        pads[sign] = []
        row = rail["lugs"][name]
        if not row["enabled"]:
            continue
        n = row["count"]
        span, reach = float(row["span"]), float(row["reach"])
        net += span*reach*n
        centers = row["centers"] or [round((i+.5-n/2)*length/n, 4) for i in range(n)]
        for center in centers:
            left, right = float(center)-span/2, float(center)+span/2
            pads[sign].append((left, right, edge+reach))
            # The end of each pad is free of cuts in the test set. Check
            # continuous material from the profile to its true outer edge.
            for x in [left+.05, right-.05]:
                hits = intersections(tri, 1, bottom+.12, x)*sign
                near(max(hits), edge+reach)
                require(not np.any(abs(hits-edge)<.0002), "internal wall at lug root")
    volume = length*area(side)-count*area(floor)*5.2324+net*thickness
    for kind, metric, x, y in cuts:
        sign = 1 if y > 0 else -1
        face = intersections(tri, 2, x, y)
        if kind == "magnet":
            near(face, [bottom+3.2, -9.3218])
            net -= unit*5.15**2
            volume -= unit*5.15**2*3.2
            continue
        require(not len(face), "blocked opening")
        radius, width, depth = (2.75, 8.2, 4.9) if metric == "M5" else (2.25, 7.2, 3.4)
        opening = 26 if kind == "band" else unit*radius**2
        net -= opening
        volume -= opening*thickness
        if kind == "nuts":
            # Use local edges at both sides and the centre of the mouth.
            outer = [next((e for a, b, e in pads[sign] if a < x+d < b), edges[sign])
                     for d in (-width/2, 0, width/2)]
            require(len(set(outer)) == 1, "stepped exit")
            reach = outer[0]-abs(y)
            channel = width*reach+width**2*math.sqrt(3)/4
            volume -= depth*(channel-opening)
            for pos in [abs(y)+.1, outer[0]-.01]:
                hits = intersections(tri, 0, sign*pos, mid)
                near([max(t for t in hits if t<x), min(t for t in hits if t>x)], [x-width/2, x+width/2])
            near(intersections(tri, 2, x, sign*(outer[0]-.01)),
                 [bottom, mid-depth/2, mid+depth/2, -9.3218])
    flat = np.all(abs(tri[:, :, 2]-bottom)<.0001, axis=1)
    actual = mesh.area_faces[flat].sum()
    near(actual, net, .005)
    near(mesh.volume, volume, max(.001, volume*1e-5))
    return dict(name=path.name, area_error=abs(actual-net), error=abs(mesh.volume-volume))


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


models = sorted((out/"models").glob("*.stl"))
require(len(models) == 29, "run verify:strip-models")
rows = [check(p) for p in models]
parts = ["rail", "clamp_left", "clamp_center", "clamp_right", "stop_left", "stop_right"]
for engine in sys.argv[1:]:
    folder = out/engine
    require((folder/"amps.stl").read_bytes() == (out/"models/strip-amps.stl").read_bytes(), "AMPS")
    for ext in ["stl", "step"]:
        with zipfile.ZipFile(folder/("assembly-"+ext+".zip")) as archive:
            require(archive.namelist() == ["picatinny_"+part+"_mm."+ext for part in parts], "inventory")
            for part, file in zip(parts, archive.namelist()):
                data = archive.read(file)
                if ext == "step":
                    require(normalized(data) == normalized((matrix/("strip-cam_"+part+".step")).read_bytes()), file)
                else:
                    require(data == (out/"models/assembly"/(part+".stl")).read_bytes(), file)
    print(engine, len(parts), "STL and STEP")
print(len(rows), "rails, max volume difference", max(r["error"] for r in rows),
      "max area difference", max(r["area_error"] for r in rows))
(out/"sections.json").write_text(json.dumps(rows, indent=2))
