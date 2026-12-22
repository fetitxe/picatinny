"""Independent dimensional checks on P1-G browser downloads. No product code."""
import json
import math
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh
from check_rail import area, floor, intersections, require, side, surface

root = Path("artifacts/p1-6")
files = [f"picatinny_{s}_mm.stl" for s in ("rail", "clamp_a", "clamp_b", "stop_left", "stop_right")]
unit = 64*math.sin(math.pi/64)
errors, volumes, reference = [], [], {}
count = archives = 0


def near(value, expected):
    np.testing.assert_allclose(value, expected, rtol=0, atol=.0001)
    errors.append(float(np.max(np.abs(np.asarray(value)-expected))))


def clamp_volume(width, length, sign):
    # Half of the digital reference Section, before pockets. Integrate the shared
    # M4 bore in strips split at the plane of the cavity and each mesh chord.
    half = width/2
    levels = [-5.4, -3.3607, -3.0607, -2.5273, 0]
    inside = [8.2652, 10.3045, 10.9045, 10.9045, 8.3772]
    base = sum((levels[i+1]-levels[i])*(half-(inside[i]+inside[i+1])/2) for i in range(4))
    gross = length*(base+21.6*(half-.3))-.09*27
    z = .75+2.25*np.sin(np.linspace(-math.pi/2, math.pi/2, 65))
    chord = 4.5*np.cos(np.linspace(-math.pi/2, math.pi/2, 65))
    heights = sorted([*z, 0])
    for lo, hi in zip(heights, heights[1:]):
        mid = (lo+hi)/2
        span = np.interp([lo, mid, hi], z, chord)
        depth = 12.7-8.3772+np.array([lo, mid, hi]) if mid < 0 else np.full(3, 12.4)
        gross -= (hi-lo)*np.dot([1, 4, 1], span*depth)/6
    seat = unit*3.7**2 if sign == -1 else math.sqrt(3)*7.2**2/2
    return gross-seat*(half-12.7)


def pockets(tri, points, z, direction, features):
    removed = 0

    def depth(x, y, expected):
        hits = intersections(tri, 2, x, y)
        require(len(hits) >= 2, (x, y, hits))
        near(hits[0 if direction == 1 else -1], z+direction*expected)

    def extent(x, y, d, axis, radius, travel=0):
        local = points[np.abs(points[:, 2]-(z+direction*d)) < .00001, :2]-[x, y]
        rim = local[np.linalg.norm(local, axis=1) < radius+travel/2+.001]
        radial, tangent = rim @ axis, rim @ [-axis[1], axis[0]]
        near([radial.min(), radial.max(), tangent.min(), tangent.max()],
             [-radius-travel/2, radius+travel/2, -radius, radius])

    for kind, x, y in features:
        if kind == "tape":
            depth(x, y, .3)
            for s in [-1, 1]:
                for offset in [-.001, .001]:
                    depth(x+s*(15+offset), y, .3 if offset < 0 else 0)
                    depth(x, y+s*(6.2+offset), .3 if offset < 0 else 0)
            removed += 30*12.4*.3
        elif kind == "magnet":
            depth(x, y, 3.2)
            extent(x, y, 3.2, [1, 0], 5.15)
            removed += unit*5.15**2*3.2
        else:
            require(kind == "pinlock", kind)
            depth(x, y, 16)
            extent(x, y, 16, [1, 0], 7.9375/2)
            removed += unit*(7.9375/2)**2*16
            # The front view reverses Y for a receiver accessed from below.
            for i in range(16):
                a = i*math.pi/8
                u, v = math.cos(a), -direction*math.sin(a)
                depth(x+10.99*u, y+10.99*v, 0)
                if i % 2:
                    continue
                travel = 0 if i < 8 else .4
                cx, cy = x+7.5*u, y+7.5*v
                depth(cx, cy, 5.2)
                extent(cx, cy, 5.2, [u, v], 1.5, travel)
                removed += (unit*1.5**2+3*travel)*5.2
    return removed


def check(path, features=(), *, thickness=0, width=15.6718, slots=6, lugs=False, sign=0):
    global count
    raw, mesh, tri, points = surface(path, 1 if sign else 2 if lugs or not thickness else 0)
    require(reference.setdefault(path.name, raw) == raw, path)
    count += 1
    if sign:
        length, offset = (46, 0) if width == 48 else (78, -5.0038)
        near(mesh.bounds[:, 0], [offset-length/2, offset+length/2])
        near(np.sort(sign*mesh.bounds[:, 1]), [.3, width/2])
        near(mesh.bounds[:, 2], [-5.4, 21.6])
        target = clamp_volume(width, length, sign)
        target -= pockets(tri, points, 21.6, -1, [(k, x+offset, y) for k, x, y in features])
    elif thickness:
        length, bottom = 10.0076*slots, -9.3218-thickness
        half = 23.8359 if lugs else max(10.6045, width/2)
        near(mesh.bounds, [[-length/2, -half, bottom], [length/2, half, 0]])
        target = area(side)*length-slots*area(floor)*5.2324
        target += (width*length-(.18 if width > 16 else 0))*thickness
        if lugs:
            for y in [-17.2202, 17.2202]:
                require(not len(intersections(tri, 2, -15.0114, y)), "through holes")
            target += (4*18*16-2*unit*2.25**2)*thickness
        target -= pockets(tri, points, bottom, 1, features)
    else:
        return
    require(abs(mesh.volume-target) <= max(.001, target*1e-5), (path, mesh.volume, target))
    volumes.append(float(abs(mesh.volume/target-1)))


tape = ("tape", 0, 0)
for engine in sys.argv[1:] or ["chrome"]:
    folder = root / engine
    project = json.loads((folder/"picatinny_assembly_mm.json").read_bytes())
    require(project["schema"] == 13 and len(project["auxiliaries"]) == 2, "assembly")
    for support in ["rail", "clamp"]:
        require([b["kind"] for b in project[support]["blocks"] if b["kind"] in {"tape", "magnet", "pinlock"}] == ["tape", "magnet", "pinlock"], support)
    check(folder/"tape.stl", [tape], thickness=3)
    check(folder/"combo.stl", [tape, ("magnet", -20.1601, 0), ("magnet", 20.1601, 0)], thickness=4.2)
    check(folder/"receiver.stl", [("pinlock", 0, 0)], thickness=17, width=26)
    check(folder/"lugs.stl", [tape, ("magnet", 15.0114, -15.8359), ("magnet", 15.0114, 15.8359)],
          thickness=7, lugs=True)
    for name, sign in [("clamp_a.stl", -1), ("clamp_b.stl", 1)]:
        check(folder/name, [("pinlock", 0, sign*12.15)], sign=sign, width=48)
    check(folder/files[0], [tape, ("magnet", -30.0228, 0), ("magnet", 30.0228, 0),
                            ("pinlock", -46.1829, 0)], thickness=17, width=64, slots=12)
    check(folder/files[1], [("magnet", 0, -16.15), ("pinlock", -21.5785, -16.15)], sign=-1, width=64)
    check(folder/files[2], [("tape", 0, 16.15), ("magnet", -21.5785, 16.15)], sign=1, width=64)
    for name in files[3:]:
        check(folder/name)
    for archive, names, contents in [("receiver_pair.zip", files[1:3], ["clamp_a.stl", "clamp_b.stl"]),
                                     ("picatinny_assembly_mm.zip", files, files)]:
        with ZipFile(folder/archive) as bundle:
            require(bundle.namelist() == names and bundle.testzip() is None, archive)
            for info, filename in zip(bundle.infolist(), contents):
                require(info.compress_type == ZIP_STORED and bundle.read(info) == reference[filename], filename)
            archives += 1

report = dict(trimesh=trimesh.__version__, numpy=np.__version__, stl=count, zip=archives,
              volumes=len(volumes), max_error_mm=max(errors), max_relative_volume_error=max(volumes))
print(report)
(root/"trimesh.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
