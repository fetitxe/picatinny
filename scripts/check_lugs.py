"""Independent P1-F measurements on the actual browser downloads."""
import json
import math
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh
from check_rail import area, floor, intersections, require, side, surface

root = Path("artifacts/p1-5")
errors, volumes, reference = [], [], {}
neck = 7.8359
unit = 64*math.sin(math.pi/64)
normal = ([-15.0114, 15.0114], 18, 16)
empty = ([], 0, 0)
asym = (([-21, 0, 20.0152], 12, 10.25), ([-17, 15.0114], 18, 16))
names = ["rail", "clamp_a", "clamp_b", "stop_left", "stop_right"]
files = [f"picatinny_{part}_mm.stl" for part in names]
count = archives = 0


def near(value, expected):
    np.testing.assert_allclose(value, expected, rtol=0, atol=.0001)
    errors.append(float(np.max(np.abs(np.asarray(value)-expected))))


def check_rail(path, rows, holes=0, radius=None, mixed=False):
    data, mesh, tri, _ = surface(path, holes)
    thickness = 7 if mixed else 3
    bottom = -9.3218-thickness
    near(mesh.bounds, [[-30.0228, -max(10.6045, neck+rows[0][2]), bottom],
                       [30.0228, max(10.6045, neck+rows[1][2]), 0]])
    # Sweep through the base just above its bottom, clear of the service slots.
    # A line near each root records every actual X edge, including the gaps.
    expected = area(side)*60.0456-6*area(floor)*5.2324+2*neck*60.0456*thickness
    z = bottom+.12
    near(intersections(tri, 0, 0, z), [-30.0228, 30.0228])
    for sign, (xs, span, reach) in zip([-1, 1], rows):
        edges = [x+offset for x in xs for offset in (-span/2, span/2)]
        hits = intersections(tri, 0, sign*(neck+.5), z)
        if edges:
            near(hits, edges)
        else:
            require(len(hits) == 0, "inactive side")
        expected += len(xs)*span*reach*thickness
        for x in xs:
            hits = intersections(tri, 1, z, x)*sign
            near(max(hits), neck+reach)
            # Check material continuity across the joint at the inner edge.
            require(not np.any(abs(hits-neck)<.01), "internal wall at lug root")
    if radius:
        for x in [-18.9992, 18.9992]:
            for y in [-14.9987, 14.9987]:
                require(not len(intersections(tri, 2, x, y)), "blocked AMPS")
                hits = intersections(tri, 0, y, z)
                near([max(t for t in hits if t<x), min(t for t in hits if t>x)], [x-radius, x+radius])
        expected -= 4*unit*radius**2*thickness
    if mixed:
        # Two M4 nuts in side channels and two 13 by 2 mm strap passages.
        mid = bottom+thickness/2
        for sign in (-1, 1):
            y = sign*17.2202
            for x, half in [(-15.0114, 2.25), (15.0114, 6.5)]:
                require(not len(intersections(tri, 2, x, y)), "blocked opening")
                hits = intersections(tri, 0, y, z)
                near([max(t for t in hits if t<x), min(t for t in hits if t>x)], [x-half, x+half])
            for yy in (17.2202, 19, 21, 23.8):
                hits = intersections(tri, 0, sign*yy, mid)
                near([t for t in hits if -21<t<-9], [-18.6114,-11.4114])
            near(intersections(tri, 2, -15.0114, sign*23.8), [bottom,mid-1.7,mid+1.7,-9.3218])
        channel = 7.2*(23.8359-17.2202)+7.2**2*math.sqrt(3)/4
        expected -= 2*(unit*2.25**2*(thickness-3.4)+3.4*channel+26*thickness)
    delta = abs(expected-mesh.volume)
    require(delta <= max(.001, expected*1e-5), (path, mesh.volume, expected))
    volumes.append(float(delta/expected))
    return data


for engine in sys.argv[1:] or ["chrome"]:
    folder = root / engine
    project = json.loads((folder/"picatinny_assembly_mm.json").read_bytes())
    require(project["schema"] == 19 and project["rail"]["base"] == "lugs" and len(project["auxiliaries"]) == 2, "assembly")
    require(project["rail"]["blocks"][0]["metric"] == "M3", "metric")
    for filename, rows, holes, radius in [
        ("bare.stl", (normal,normal), 0, None),
        ("negative.stl", (normal,empty), 0, None),
        ("positive.stl", (empty,normal), 0, None),
        ("asymmetric.stl", asym, 0, None),
        ("amps.stl", (normal,normal), 4, 2.25),
        ("channels.stl", (normal,normal), 6, None),
        (files[0], (normal,normal), 4, 1.7),
    ]:
        raw = check_rail(folder/filename, rows, holes, radius, filename=="channels.stl")
        require(reference.setdefault(filename, raw) == raw, (engine,filename))
        count += 1
    for filename, holes in zip(files[1:], [1,1,2,2]):
        raw, mesh, _, _ = surface(folder/filename, holes)
        require(reference.setdefault(filename, raw) == raw, (engine,filename))
        count += 1
    with ZipFile(folder/"picatinny_assembly_mm.zip") as archive:
        require(archive.namelist()==files and archive.testzip() is None, "ZIP CRC or names")
        for info in archive.infolist():
            require(info.compress_type==ZIP_STORED and archive.read(info)==reference[info.filename], info.filename)
        archives += 1

report = dict(trimesh=trimesh.__version__, numpy=np.__version__, stl=count, zip=archives,
              rails=len(volumes), max_error_mm=max(errors), max_relative_volume_error=max(volumes))
print(report)
(root/"trimesh.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
