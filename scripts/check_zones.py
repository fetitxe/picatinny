"""Independent P1-J checks of browser exports, including mounted positions."""
import json
import math
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh
from check_rail import intersections, require, surface

root = Path("artifacts/p1-9")
unit = 64*math.sin(math.pi/64)
errors, volumes, reference = [], [], {}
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


def archive(path, parts, prefix=""):
    global archives
    with ZipFile(path) as data:
        names = [f"picatinny_{part}_mm.stl" for part in parts]
        require(data.namelist() == names and data.testzip() is None, path.name)
        for info, part in zip(data.infolist(), parts):
            file = prefix+part+".stl" if prefix else info.filename
            require(info.compress_type == ZIP_STORED and data.read(info) == reference[file], file)
    archives += 1


def compare_volume(mesh, expected):
    require(abs(mesh.volume-expected) <= max(.001, expected*1e-5), (mesh.volume, expected))
    volumes.append(float(abs(mesh.volume/expected-1)))


def control(length, half, top, sign, occupied, stepped, split):
    # Integrate the YZ section in horizontal strips, with a separate cut
    # integral for the 128 chords of the circular passage above and below Z=0.
    if sign:
        levels = [-5.4, -3.3607, -3.0607, -2.5273, 0]
        inside = [8.2652, 10.3045, 10.9045, 10.9045, 8.3772]
        base = sum((levels[i+1]-levels[i])*(half-(inside[i]+inside[i+1])/2) for i in range(4))
        edge = 7.8 if stepped else .3+sign*split
        upper = 6.6 if stepped else edge
        volume = occupied*(base+.5*(half-edge))
        volume += length*((top-.5)*(half-edge)+(top-3.8)*(edge-upper)) - .09*(top-.5)
        seat = unit*3.7**2 if sign == -1 else math.sqrt(3)*7.2**2/2
        volume -= seat*(half-12.7)
    else:
        volume = .5*15*occupied+length*(3*15+(top-3.5)*12.6)
    angles = np.linspace(-math.pi/2, math.pi/2, 65)
    z = .75+2.25*np.sin(angles)
    chord = 4.5*np.cos(angles)
    heights = sorted([*z, 0])
    for lo, hi in zip(heights, heights[1:]):
        mid = (lo+hi)/2
        span = np.interp([lo, mid, hi], z, chord)
        depth = np.full(3, 12.7-edge if sign else 15.)
        if mid < 0:
            depth = 12.7-8.3772+np.array([lo, mid, hi]) if sign else np.zeros(3)
        volume -= (hi-lo)*np.dot([1, 4, 1], span*depth)/6
    return volume


def body(path, sign, pads, span=10, length=24, half=18, x=0, split=0, stepped=False, hole=None):
    top = 12.6
    mesh, tri = sample(path, int(bool(sign))+int(hole is not None))
    edge = sign*(6.6 if stepped else .3)+split
    ymin, ymax = sorted([edge, sign*half]) if sign else (-7.5, 7.5)
    ends = [x-length/2, x+length/2]
    near(mesh.bounds, [[ends[0], ymin, -5.4 if sign else 0], [ends[1], ymax, top]])
    target = control(length, half, top, sign, span*len(pads), stepped, split)
    axis = x+min(pads, key=lambda a: (abs(a), a))
    intervals = [x+p+offset for p in pads for offset in (-span/2, span/2)]
    boundaries = [ends[0], *intervals, ends[1]]
    # Probe every pad away from its bore, and each recess including both ends.
    y = sign*7.9
    for i, (a, b) in enumerate(zip(boundaries, boundaries[1:])):
        probe = b-.35 if i%2 else (a+b)/2
        near(intersections(tri, 2, probe, y), [0 if i%2 else .5, top])
    near(intersections(tri, 0, y, top-.5), ends)
    require(len(intersections(tri, 1, .75, axis)) == 0, "shaft")
    if sign:
        near(intersections(tri, 0, sign*11.7, -4), intervals)
        near(intersections(tri, 2, axis, sign*11.7), [-5.4, -1.5, 3, top])
        seat = 3.7 if sign == -1 else 3.6
        radius = 3.7 if sign == -1 else 7.2/math.sqrt(3)
        for t in (12.701, 14.5, half-.01):
            near(intersections(tri, 2, axis, sign*t), [-5.4, .75-seat, .75+seat, top])
            end = length/2-max(0, .3-(half-t))
            near(intersections(tri, 0, sign*t, .75), [x-end, axis-radius, axis+radius, x+end])
        if hole is not None:
            target -= unit*2.25**2*(top+5.4)
            near(intersections(tri, 0, sign*17.4523, 5), [ends[0], hole-2.25, hole+2.25, ends[1]])
    else:
        near(intersections(tri, 0, 0, .75), [ends[0], axis-2.25, axis+2.25, ends[1]])
        near(intersections(tri, 2, axis, 0), [3, top])
        near(intersections(tri, 1, 3.499, x), [-7.5, 7.5])
        near(intersections(tri, 1, 3.501, x), [-6.3, 6.3])
    compare_volume(mesh, target)


pair = ["clamp_a", "clamp_b"]
ids = ["clamp_left", "clamp_center", "clamp_right"]
full = ["rail", "tube_bridge", *ids, "stop_left", "stop_right"]
for engine in sys.argv[1:] or ["chrome"]:
    folder = root / engine
    project = json.loads((folder/"picatinny_assembly_mm.json").read_bytes())
    require(project["schema"] == 21 and project["clamp"]["tripart"]["active"], "architecture")
    require(project["clamp"]["zones"] == dict(enabled=True, count=3, span="14", centers=None), "zones")
    for part, sign in zip(pair, [-1, 1]):
        body(folder/("solo_"+part+".stl"), sign, [-6, 6])
        body(folder/("mounted_"+part+".stl"), sign, [-6, 6], x=.9962)
        body(folder/("mixed_"+part+".stl"), sign, [-17, 17], 12, 48, 24, hole=17)
        body(folder/("six_"+part+".stl"), sign, [-34, -20.4, -6.8, 6.8, 20.4, 34],
             length=80, half=24, split=1.25, hole=-34)
    for part, sign in zip(ids, [-1, 0, 1]):
        body(folder/("picatinny_"+part+"_mm.stl"), sign, [-22, 0, 22], 14, 60, x=-5.0038, stepped=True)
    _, rail = sample(folder/"mounted_rail.stl", 0)
    near(intersections(rail, 2, -5.0038, 0), [-12.3218, -2.9972])
    near(intersections(rail, 2, .9962, 0), [-12.3218, 0])
    for part in ["rail", "tube_bridge", "stop_left", "stop_right"]:
        sample(folder/("picatinny_"+part+"_mm.stl"), 2)
    for name in ("solo", "mixed", "six"):
        archive(folder/(name+".zip"), pair, name+"_")
    archive(folder/"mounted.zip", ["rail", *pair], "mounted_")
    archive(folder/"picatinny_clamp_mm.zip", ids)
    archive(folder/"picatinny_assembly_mm.zip", full)

report = dict(trimesh=trimesh.__version__, numpy=np.__version__, stl=count, zip=archives,
              volumes=len(volumes), max_error_mm=max(errors), max_relative_volume_error=max(volumes))
print(report)
(root/"trimesh.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
