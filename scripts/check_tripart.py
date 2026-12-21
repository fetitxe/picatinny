"""Independent P1-I checks of browser exports, including mounted positions."""
import json
import math
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh
from check_rail import intersections, require, surface

root = Path("artifacts/p1-8")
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


def control(length, half, top, sign, bevel=True):
    # Integrate the YZ section in horizontal strips, with a separate cut
    # integral for the 128 chords of the circular passage above and below Z=0.
    if sign:
        levels = [-5.4, -3.3607, -3.0607, -2.5273, 0]
        inside = [8.2652, 10.3045, 10.9045, 10.9045, 8.3772]
        base = sum((levels[i+1]-levels[i])*(half-(inside[i]+inside[i+1])/2) for i in range(4))
        volume = length*(base+3.8*(half-7.8)+(top-3.8)*(half-6.6))
        if bevel:
            volume -= .09*(top+5.4)
        seat = unit*3.7**2 if sign == -1 else math.sqrt(3)*7.2**2/2
        volume -= seat*(half-12.7)
    else:
        volume = length*(3.5*15+(top-3.5)*12.6)
    angles = np.linspace(-math.pi/2, math.pi/2, 65)
    z = .75+2.25*np.sin(angles)
    chord = 4.5*np.cos(angles)
    heights = sorted([*z, 0])
    for lo, hi in zip(heights, heights[1:]):
        mid = (lo+hi)/2
        span = np.interp([lo, mid, hi], z, chord)
        depth = np.full(3, 4.9 if sign else 15.)
        if mid < 0:
            depth = 12.7-8.3772+np.array([lo, mid, hi]) if sign else np.zeros(3)
        volume -= (hi-lo)*np.dot([1, 4, 1], span*depth)/6
    return volume


def body(path, sign, x=0, length=24, half=18, top=12.6, pocket=False):
    mesh, tri = sample(path, int(bool(sign))*(2 if pocket else 1))
    edge = sign*half
    ymin, ymax = sorted([sign*6.6, edge]) if sign else (-7.5, 7.5)
    near(mesh.bounds, [[x-length/2, ymin, -5.4 if sign else 0], [x+length/2, ymax, top]])
    target = control(length, half, top, sign)
    probe = x+length/2-.35
    require(len(intersections(tri, 1, .75, x)) == 0, "shaft")
    if sign:
        for z, inner in [(-5.3, 8.3652), (-4, 9.6652), (-2.8, 10.9045), (-1, 9.3772),
                         (.1, 7.8), (3.799, 7.8), (3.801, 6.6), (top-.2, 6.6)]:
            near(intersections(tri, 1, z, probe), sorted([sign*inner, edge]))
        near(intersections(tri, 2, probe, sign*7), [3.8, top])
        near(intersections(tri, 2, probe, sign*7.9), [0, top])
        near(intersections(tri, 1, .75, x+3), sorted([sign*7.8, sign*12.7]))
        near(intersections(tri, 2, x, sign*11.7), [-5.4, -1.5, 3, top])
        seat = 3.7 if sign == -1 else 3.6
        radius = 3.7 if sign == -1 else 7.2/math.sqrt(3)
        if pocket:
            target -= unit*2.25**2*(top+5.4)
            near(intersections(tri, 0, sign*17.4523, 5), [-23, -15.8285, -11.3285, 23])
        for y in [12.701, 14.5, half-.01]:
            near(intersections(tri, 2, x, sign*y), [-5.4, .75-seat, .75+seat, top])
            end = length/2-max(0, .3-(half-y))
            near(intersections(tri, 0, sign*y, .75), [x-end, x-radius, x+radius, x+end])
    else:
        near(intersections(tri, 1, 3.499, probe), [-7.5, 7.5])
        near(intersections(tri, 1, 3.501, probe), [-6.3, 6.3])
        near(intersections(tri, 2, probe, 7), [0, 3.5])
        near(intersections(tri, 2, probe, 0), [0, top])
        near(intersections(tri, 2, x, 0), [3, top-3.2 if pocket else top])
        near(intersections(tri, 0, 0, .75), [x-length/2, x-2.25, x+2.25, x+length/2])
        if pocket:
            target -= unit*5.15**2*3.2
            near(intersections(tri, 1, top-.1, x), [-6.3, -5.15, 5.15, 6.3])
    compare_volume(mesh, target)


ids = ["clamp_left", "clamp_center", "clamp_right"]
full = ["rail", "tube_bridge", *ids, "stop_left", "stop_right"]
for engine in sys.argv[1:] or ["chrome"]:
    folder = root / engine
    project = json.loads((folder/"picatinny_assembly_mm.json").read_bytes())
    require(project["schema"] == 9 and project["tripart"] == {"active": True, "pending": []}, "layout")
    require(project["definition"]["tube"]["x"] == "-22", "tube")
    require(len(project["definition"]["definition"]["auxiliaries"]) == 2, "stops")
    for part, sign in zip(ids, [-1, 0, 1]):
        body(folder/("solo_"+part+".stl"), sign)
        body(folder/("mounted_"+part+".stl"), sign, -5.0038)
        body(folder/("mixed_"+part+".stl"), sign, length=46, half=24, pocket=True)
        body(folder/("picatinny_"+part+"_mm.stl"), sign, -5.0038)
    _, rail = sample(folder/"mounted_rail.stl", 0)
    near(intersections(rail, 2, -5.0038, 0), [-12.3218, -2.9972])
    near(intersections(rail, 2, 0, 0), [-12.3218, 0])
    near(intersections(rail, 1, -4, 0), [-9.6652, 9.6652])
    for sign in [-1, 1]:
        near(intersections(rail, 2, 0, sign*7.9)[-1], 0)
    for part in ["rail", "tube_bridge", "stop_left", "stop_right"]:
        sample(folder/("picatinny_"+part+"_mm.stl"), 2)
    archive(folder/"solo.zip", ids, "solo_")
    archive(folder/"mixed.zip", ids, "mixed_")
    archive(folder/"mounted.zip", ["rail", *ids], "mounted_")
    archive(folder/"picatinny_clamp_mm.zip", ids)
    archive(folder/"picatinny_assembly_mm.zip", full)
    for name in ids:
        require(reference["mounted_"+name+".stl"] == reference["picatinny_"+name+"_mm.stl"], name)

report = dict(trimesh=trimesh.__version__, numpy=np.__version__, stl=count, zip=archives,
              volumes=len(volumes), max_error_mm=max(errors), max_relative_volume_error=max(volumes))
print(report)
(root/"trimesh.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
