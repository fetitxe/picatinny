"""Independent P1-H checks on the actual binary browser downloads."""
import json
import math
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh
from check_rail import area, floor, intersections, require, side, surface

root = Path("artifacts/p1-7")
names = [f"picatinny_{part}_mm.stl" for part in
         ["rail", "tube_bridge", "clamp_a", "clamp_b", "stop_left", "stop_right"]]
unit = 64*math.sin(math.pi/64)
errors, volumes, cylinders, reference = [], [], [], {}
count = archives = 0


def near(value, expected):
    np.testing.assert_allclose(value, expected, rtol=0, atol=.0001)
    errors.append(float(np.max(np.abs(np.asarray(value)-expected))))


def sample(path, holes):
    global count
    raw, mesh, tri, _ = surface(path, holes)
    require(reference.setdefault(path.name, raw) == raw, path.name)
    count += 1
    return mesh, tri


def check(path, d=25, chord=15.6718, minimum=3, width=15.6718, slots=6, x=None,
          lower=False, mixed=False):
    mesh, tri = sample(path, 4 if mixed else 2 if x is not None else 0)
    r = d/2
    dz = math.sqrt(r*r-chord**2/4)
    sag = r-dz
    centre = -9.3218-minimum-r
    section_loss = r*r*math.asin(chord/d)-chord/2*dz
    sign = -1 if lower else 1
    plane = centre+sign*dz
    thickness = (4 if lower else minimum)+sag
    if lower:
        origin, length = x, 20
        near(mesh.bounds, [[x-10, -width/2, centre-r-4], [x+10, width/2, plane]])
        expected = 0
    else:
        origin, length = 0, slots*10.0076
        outer = max(10.6045, width/2)
        near(mesh.bounds, [[-length/2, -outer, plane], [length/2, outer, 0]])
        expected = length*area(side)-slots*area(floor)*5.2324
        if width > 16:
            expected -= .18*thickness
    # Compare against an ideal cylinder, without copying the polygon algorithm.
    expected += length*(width*thickness-section_loss)
    for station in [-.42, 0, .37]:
        for frac in [-.99, -.77, -.41, 0, .35, .63, .995]:
            y = frac*chord/2
            hits = intersections(tri, 2, origin+station*length, y)
            require(len(hits) >= 2, (path, station, frac))
            z = hits[-1 if lower else 0]
            near(z, centre+sign*math.sqrt(r*r-y*y))
            cylinders.append(math.hypot(y, z-centre)-r)
            if lower:
                near(hits[0], centre-r-4)
        if width > chord+.1:
            for y in [-(chord/2+.03), chord/2+.03]:
                hits = intersections(tri, 2, origin+station*length, y)
                near(hits[-1 if lower else 0], plane)
    # Minimum distance of each projected triangle edge to the tube axis,
    # including interior tangencies between vertices. No solid may enter it.
    edge = tri[:, :, 1:].reshape(-1, 2)-[0, centre]
    delta = np.roll(tri[:, :, 1:], -1, axis=1).reshape(-1, 2)-[0, centre]-edge
    denom = np.sum(delta**2, axis=1)
    t = np.clip(-np.sum(edge*delta, axis=1)/np.maximum(denom, 1e-20), 0, 1)
    clearance = np.linalg.norm(edge+t[:, None]*delta, axis=1).min()-r
    near(clearance, 0)
    cylinders.append(clearance)
    if x is not None:
        for y in [-22, 22]:
            require(not len(intersections(tri, 2, x, y)), "blocked M4 shaft")
            hits = intersections(tri, 0, y, plane+sign*.25)
            near([max(t for t in hits if t < x), min(t for t in hits if t > x)], [x-2.25, x+2.25])
        expected -= 2*unit*2.25**2*thickness
    if mixed:
        for y in [-32.25, 32.25]:
            require(not len(intersections(tri, 2, -35.52, y)), "blocked fastening")
            near(intersections(tri, 2, 0, y), [plane+3.2, -9.3218])
        expected -= 2*unit*(2.25**2*thickness+5.15**2*3.2)
    require(abs(mesh.volume-expected) <= max(.001, expected*1e-5), (path, mesh.volume, expected))
    volumes.append(float(abs(mesh.volume/expected-1)))


for engine in sys.argv[1:] or ["chrome"]:
    folder = root / engine
    project = json.loads((folder/"picatinny_assembly_mm.json").read_bytes())
    require(project["schema"] == 8 and project["tube"]["x"] == "-22", "tube")
    require(len(project["definition"]["auxiliaries"]) == 2, "stops")
    check(folder/"seat.stl")
    check(folder/"rod.stl", d=15, chord=12, minimum=5)
    check(folder/"wide.stl", d=40, chord=8, minimum=5)
    check(folder/"paired.stl", width=56, x=0)
    check(folder/"bridge.stl", width=56, x=0, lower=True)
    check(folder/"mixed.stl", minimum=7, width=104, slots=12, x=-22, mixed=True)
    check(folder/names[0], width=64, slots=12, x=-22)
    check(folder/names[1], width=56, x=-22, lower=True)
    for filename, holes in zip(names[2:], [1, 1, 2, 2]):
        sample(folder/filename, holes)
    for pack, contents in [("pair.zip", ["paired.stl", "bridge.stl"]), ("group.zip", names[:2]),
                           ("picatinny_assembly_mm.zip", names)]:
        with ZipFile(folder/pack) as archive:
            require(archive.namelist() == names[:len(contents)] and archive.testzip() is None, pack)
            for info, filename in zip(archive.infolist(), contents):
                require(info.compress_type == ZIP_STORED and archive.read(info) == reference[filename], filename)
            archives += 1

report = dict(trimesh=trimesh.__version__, numpy=np.__version__, stl=count, zip=archives,
              volumes=len(volumes), max_error_mm=max(errors), max_relative_volume_error=max(volumes),
              radial_min_mm=float(min(cylinders)), radial_max_mm=float(max(cylinders)))
print(report)
(root/"trimesh.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
