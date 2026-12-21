"""Independent P1-E readback of browser downloads, without mesh repair."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh

root = Path("artifacts/p1-4")
clamp = ["clamp_a", "clamp_b"]
stops = ["stop_left", "stop_right"]
parts = ["rail", *clamp, *stops]
sizes = [[60.0456, 21.209, 12.3218], [24, 17.7, 18], [24, 17.7, 18],
         [9.8, 25.4, 11], [9.8, 25.4, 11]]
groups = {"picatinny_clamp_mm.zip": clamp, "picatinny_aux_mm.zip": stops,
          "picatinny_assembly_mm.zip": ["rail", *stops], "five.zip": parts}
checked = archives = 0
errors, volumes = [], []


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def name(part):
    return f"picatinny_{part}_mm.stl"


def compare(actual, target):
    error = float(np.max(np.abs(actual - np.asarray(target))))
    errors.append(error)
    require(error <= .0001, (actual, target))


def connected(mesh):
    neighbours = [set() for _ in mesh.faces]
    for a, b in mesh.face_adjacency:
        neighbours[a].add(b)
        neighbours[b].add(a)
    seen, stack = set(), [0]
    while stack:
        f = stack.pop()
        if f not in seen:
            seen.add(f)
            stack.extend(neighbours[f] - seen)
    return len(seen) == len(mesh.faces)


def nominal_volume():
    # Integrate the empty space as three trapezoids in the YZ section.
    # Subtract each XZ strip of the polygonal bore, crossing only the side
    # walls below the cavity roof. The regular 128-gon is symmetric in X.
    cavity = (8.0772+10.9045)*2.8273 + 21.809*.5334 + (10.9045+8.5652)*2.3393
    volume = 9.8*(25.4*11-cavity)
    angle = np.linspace(-np.pi/2, np.pi/2, 65)
    z = .75 + 2.25*np.sin(angle)
    x = 2.25*np.cos(angle)
    edges = sorted([*z, .3])
    for a, b in zip(edges, edges[1:]):
        mid = (a+b)/2
        area = 0
        for height, weight in [(a, 1), (mid, 4), (b, 1)]:
            width = 25.4 if mid > .3 else 25.4 - 2*(8.3772-height)
            area += weight * 2*np.interp(height, z, x)*width
        volume -= area*(b-a)/6
    return float(volume)


target_volume = nominal_volume()
reference = {}
for engine in sys.argv[1:] or ["chrome"]:
    folder = root / engine
    project = json.loads((folder / "picatinny_assembly_mm.json").read_bytes())
    require(project["schema"] == 5 and project["support"]["schema"] == 4, project)
    require(project["auxiliaries"] == [dict(kind="stop", side=s) for s in ("left", "right")], project)
    for i, part in enumerate(parts):
        path = folder / name(part)
        data = path.read_bytes()
        require(data == reference.setdefault(part, data), (engine, part))
        mesh = trimesh.load_mesh(path, process=False)
        mesh.merge_vertices()
        require(mesh.is_volume and connected(mesh), path)
        compare(mesh.extents, sizes[i])
        if part in stops:
            center = -25.019 if part == "stop_left" else 25.019
            compare(mesh.bounds.mean(axis=0), [center, 0, .1])
            require(mesh.euler_number == -2, path)
            delta = abs(mesh.volume-target_volume)
            volumes.append(float(delta/target_volume))
            require(delta <= max(.001, target_volume*1e-5), mesh.volume)
            # Locate the full circular bore at both external faces.
            for sign in (-1, 1):
                face = mesh.vertices[np.isclose(mesh.vertices[:, 1], sign*12.7)]
                radii = np.hypot(face[:, 0]-center, face[:, 2]-.75)
                ring = radii[radii < 3]
                require(len(ring) == 128, (path, sign, len(ring)))
                compare(ring, 2.25)
            # End sections, including both inner flanks and the roof.
            for sign in (-1, 1):
                end = mesh.vertices[abs(mesh.vertices[:, 0]-center-sign*4.9)<.0001, 1:]
                for y, h in [(8.0772, .3), (10.9045, -2.5273), (10.9045, -3.0607),
                             (8.5652, -5.4), (12.7, -5.4), (12.7, 5.6)]:
                    for side in (-1, 1):
                        point = [y*side, h]
                        compare(end[np.argmin(np.linalg.norm(end-point, axis=1))], point)
        checked += 1
    for filename, ids in groups.items():
        path = folder / filename
        with ZipFile(path) as archive:
            require(archive.namelist() == [name(p) for p in ids] and archive.testzip() is None, path)
            for info in archive.infolist():
                require(info.compress_type == ZIP_STORED, path)
                require(archive.read(info) == (folder / info.filename).read_bytes(), info.filename)
        archives += 1

print(dict(trimesh=trimesh.__version__, stl=checked, zip=archives, target_mm3=target_volume,
           max_error_mm=max(errors), max_relative_volume_error=max(volumes)))
