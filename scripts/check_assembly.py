"""Read the actual STL and ZIP bytes independently of the generator."""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import json
import sys
import math
import numpy as np
import trimesh

from check_rail import require, surface, intersections, check
from check_fixings import openings

root = Path("artifacts/stage4")
models = root / "models"
samples = sorted(models.glob("*/project.json"))
require(len(samples) == 26, "run npm run verify:assembly first")
deviations = []
volumes = []
files = []
archives = []


def near(value, expected):
    np.testing.assert_allclose(value, expected, atol=.0001, rtol=0)
    deviations.append(float(np.max(np.abs(np.asarray(value)-expected))))


def position(rail, clamp, blocks):
    if not rail:
        return 0
    length = float(rail["value"])*(10.0076 if rail["driver"] == "count" else 1)
    n = int((length+.00001)/10.0076)
    reach = float(clamp["clampLength"])/2
    width = float(clamp["clampWidth"])/2
    def limit(side):
        return length/2 + {"none": 0, "free": float(rail[side+"Length"]), "stop": -.01}[rail[side]]
    candidates = []
    for i in range(n):
        center = (i-(n-1)/2)*10.0076
        if center-reach < -limit("left")-1e-8 or center+reach > limit("right")+1e-8:
            continue
        overlap = False
        for group in blocks:
            require(group["kind"] == "band" and group["preset"] == "t50r", "unexpected fixture")
            for point in group["items"]:
                if point["removed"]:
                    continue
                a, b = float(group["span"])/2, float(group["gap"])/2
                if point["angle"] == 90:
                    a, b = b, a
                overlap |= abs(float(point["x"])-center)<reach+a+.01 and abs(float(point["y"]))<width+b+.01
        if not overlap:
            candidates.append(center)
    return min(candidates, key=lambda x: (abs(x), x))


def check_half(path, clamp, center, sign):
    data, mesh, tri, points = surface(path, 1)
    reach = float(clamp["clampLength"])/2
    width = float(clamp["clampWidth"])/2
    top = float(clamp["clampHeight"])-5.4
    seam = float(clamp["split"])+sign*.3
    edge = sign*width
    near(mesh.bounds, [[center-reach, min(edge, seam), -5.4], [center+reach, max(edge, seam), top]])
    # Actual YZ section outside both pockets. Compare independent ordinates.
    x = center+reach-.3
    for z, inner in [(-5.3, 8.3652), (-4, 9.6652), (-2.8, 10.9045),
                     (-1, 9.3772), (1, sign*seam), (top-.2, sign*seam)]:
        near(intersections(tri, 1, z, x), sorted([sign*inner, edge]))
    near(intersections(tri, 2, x, sign*7.9), [0, top])
    # Pass along the shared axis, inspect the seating planes and the bore.
    require(len(intersections(tri, 1, .75, center)) == 0, "blocked shaft")
    near(intersections(tri, 1, .75, center+3), sorted([seam, sign*12.7]))
    near(intersections(tri, 2, center, sign*11.7), [-5.4, -1.5, 3, top])
    pocket = 3.7 if sign == -1 else 3.6
    near(intersections(tri, 2, center, sign*(width-.2)), [-5.4, .75-pocket, .75+pocket, top])
    radius = 3.7 if sign == -1 else 7.2/math.sqrt(3)
    near(intersections(tri, 0, sign*(width-.2), .75), [center-reach, center-radius, center+radius, center+reach])
    # Integral of the cross-section before the transverse cuts, using strips.
    levels = [-5.4, -3.3607, -3.0607, -2.5273, 0]
    inside = [8.2652, 10.3045, 10.9045, 10.9045, 8.3772]
    base = sum((levels[i+1]-levels[i])*(width-(inside[i]+inside[i+1])/2) for i in range(4))
    gross = 2*reach*(base+top*(width-sign*seam))
    # Simpson integration of the 128-sided bore, split at the datum.
    z = .75+2.25*np.sin(np.linspace(-math.pi/2, math.pi/2, 65))
    chord = 4.5*np.cos(np.linspace(-math.pi/2, math.pi/2, 65))
    heights = sorted([*z, 0])
    length_removed = 0
    for lo, hi in zip(heights, heights[1:]):
        mid = (lo+hi)/2
        span = np.interp([lo, mid, hi], z, chord)
        depth = 12.7-8.3772+np.array([lo, mid, hi]) if mid<0 else np.full(3, 12.7-sign*seam)
        length_removed += (hi-lo)*np.dot([1, 4, 1], span*depth)/6
    seat_area = 64*3.7**2*math.sin(math.pi/64) if sign == -1 else math.sqrt(3)*7.2**2/2
    target = gross-length_removed-seat_area*(width-12.7)
    require(abs(mesh.volume-target)<=max(.001, target*1e-5), "volume")
    volumes.append(float(abs(mesh.volume/target-1)))
    return tri


def archive(path, names):
    with ZipFile(path) as zip_file:
        require(zip_file.namelist() == names, "inventory or duplicate")
        require(zip_file.testzip() is None, "CRC32")
        for record in zip_file.infolist():
            require(record.compress_type == ZIP_STORED, "method")
            require(zip_file.read(record) == (path.parent/record.filename).read_bytes(), "independent bytes")
    archives.append(str(path.relative_to(root)))


for browser in sys.argv[1:]:
    for sample in ["assembly", "clamp"]:
        folder = root / browser / sample
        samples.append(folder/"project.json")
        for reference in (models/sample).glob("*.stl"):
            require((folder/reference.name).read_bytes() == reference.read_bytes(), "browser vs Node")
        for reference in (models/sample).glob("*.zip"):
            require((folder/reference.name).read_bytes() == reference.read_bytes(), "archive vs Node")

for project in samples:
    directory = project.parent
    d = json.loads(project.read_text(encoding="utf-8"))
    rail, clamp = d.get("rail"), d["clamp"]
    x = position(rail, clamp, (rail or {}).get("blocks", []))
    halves = ["picatinny_clamp_a_mm.stl", "picatinny_clamp_b_mm.stl"]
    archive(directory/"picatinny_clamp_mm.zip", halves)
    if rail:
        name = "picatinny_rail_mm.stl"
        archive(directory/"picatinny_assembly_mm.zip", [name]+halves)
        check(directory/name, project, openings=openings, directory=root)
        files.append(str((directory/name).relative_to(root)))
        _, _, body, _ = surface(directory/name, sum(not i["removed"] for b in (rail or {}).get("blocks", []) for i in b["items"]))
        near(intersections(body, 2, x, .111)[-1], -2.9972)
    for sign, name in zip([-1, 1], halves):
        path = directory/name
        try:
            half = check_half(path, clamp, x, sign)
            files.append(str(path.relative_to(root)))
            if rail:
                # At a crest the top bearing plane and lower flanks coincide.
                xx = x+4.49
                near(intersections(half, 2, xx, sign*7.6)[0], intersections(body, 2, xx, sign*7.6)[-1])
                inner = intersections(half, 1, -4.3, xx)
                outer = intersections(body, 1, -4.3, xx)
                near(inner[0 if sign == 1 else -1], outer[-1 if sign == 1 else 0])
        except Exception:
            print("Failed", path)
            raise
summary = dict(projects=len(samples), stl=len(files), zip=len(archives), numpy=np.__version__,
               trimesh=trimesh.__version__, max_half_error_mm=max(deviations),
               max_relative_half_volume_error=max(volumes))
print(json.dumps(summary, indent=2))
(root / "trimesh.json").write_text(json.dumps({**summary, "files":files, "archives":archives}, indent=2), encoding="utf-8")
