"""Check exported files without running any code from the generator."""
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
import io
import json
import struct
import sys

import numpy as np
import trimesh

root = Path("artifacts/stage2")
atol = 0.0001
pitch = Decimal("10.0076")
# Half-width, z at contour breakpoints, in mm. Taken from the reviewed drawing.
side = np.array([[7.8359, -9.3218], [7.8359, -5.8293], [10.6045, -3.0607],
                 [10.6045, -2.5273], [8.0772, 0.0]])
floor = np.array([[10.6045, -2.9972], [10.6045, -2.5273], [8.0772, 0.0]])


def area(half):
    y, z = np.vstack((half, half[::-1] * [-1, 1])).T
    return (y @ np.roll(z, -1) - z @ np.roll(y, -1)) / 2


def require(condition, label):
    if not condition:
        raise ValueError(label)


def intersections(tri, axis, p, q):
    """Intersect the actual facets with a line parallel to one coordinate axis."""
    i, j = (axis+1) % 3, (axis+2) % 3
    a, b, c = tri.transpose(1, 0, 2)
    u, v = b-a, c-a
    det = u[:, i]*v[:, j] - u[:, j]*v[:, i]
    keep = det != 0
    a, u, v, det = a[keep], u[keep], v[keep], det[keep]
    s = ((p-a[:, i])*v[:, j] - (q-a[:, j])*v[:, i]) / det
    t = ((q-a[:, j])*u[:, i] - (p-a[:, i])*u[:, j]) / det
    inside = (s >= -1e-10) & (t >= -1e-10) & (s+t <= 1+1e-10)
    hits = np.sort((a[:, axis] + s*u[:, axis] + t*v[:, axis])[inside])
    return hits[np.r_[True, np.diff(hits) > 1e-7]] if len(hits) else hits


def surface(path, holes):
    data = path.read_bytes()
    count, = struct.unpack_from("<I", data, 80)
    require(len(data) == 84+50*count and count > 0, "binary length")
    tri = trimesh.load_mesh(io.BytesIO(data), file_type="stl", process=False).triangles
    require(len(tri) == count and np.isfinite(tri).all(), "triangle records")
    points, inverse = np.unique(tri.reshape(-1, 3), axis=0, return_inverse=True)
    mesh = trimesh.Trimesh(vertices=points, faces=inverse.reshape(-1, 3), process=False)
    require(mesh.is_volume and mesh.is_watertight and mesh.is_winding_consistent, "surface")
    require(mesh.euler_number == 2-2*holes and (mesh.area_faces > 0).all(), "topology")
    require(len(np.unique(np.sort(mesh.faces, axis=1), axis=0)) == count, "duplicates")
    adjacency = [[] for _ in mesh.faces]
    for i, j in mesh.face_adjacency:
        adjacency[i].append(j)
        adjacency[j].append(i)
    stack, visited = [0], set()
    while stack:
        f = stack.pop()
        if f not in visited:
            visited.add(f)
            stack.extend(adjacency[f])
    require(len(visited) == count, "disconnected")
    normals = np.ndarray((count, 3), dtype="<f4", buffer=data, offset=84, strides=(50, 4))
    np.testing.assert_allclose(normals, mesh.face_normals, atol=1e-6, rtol=0)
    return data, mesh, tri, points


def check(path, project, *, openings=None, directory=root):
    definition = json.loads(project.read_text(encoding="utf-8"))
    rail = definition["rail"]
    holes = sum(not i["removed"] for b in definition["rail"].get("blocks", []) for i in b["items"])
    data, mesh, tri, points = surface(path, holes)
    count = len(tri)

    length = Decimal(rail["value"]) * (pitch if rail["driver"] == "count" else 1)
    n = int(length // pitch)
    half = float(length)/2
    centers = [(k-(n-1)/2)*float(pitch) for k in range(n)]
    left, right = [float(rail[k+"Length"]) if rail[k] != "none" else 0 for k in ("left", "right")]
    rise_l, rise_r = [float(rail[k+"Rise"]) if rail[k] == "stop" else 0 for k in ("left", "right")]
    low, high = -7.8359, 7.8359
    if rail["base"] == "expanded":
        if rail["independent"]:
            low -= float(rail["negative"])
            high += float(rail["positive"])
        else:
            high = float(rail["width"])/2
            low = -high
    thickness = float(rail["thickness"])
    bottom = -9.3218-thickness
    xmin, xmax = -half-left, half+right
    expected = area(side)*(xmax-xmin) - n*area(floor)*5.2324
    expected += float(length)*thickness*(high-low) + 16.1544*(rise_l*left + rise_r*right)
    if openings:
        expected -= openings(definition, tri, points, bottom, thickness)*thickness
    require(abs(mesh.volume-expected) <= max(.001, expected*1e-5), "volume")
    deviations = []

    def compare(observed, target):
        np.testing.assert_allclose(observed, target, atol=atol, rtol=0)
        deviations.append(float(np.max(np.abs(np.asarray(observed)-target))))

    compare(mesh.bounds, [[xmin, min(-10.6045, low), bottom], [xmax, max(10.6045, high), max(rise_l, rise_r)]])
    # One longitudinal scan checks every groove side and both end planes.
    slots = [c+d for c in centers for d in (-2.6162, 2.6162)]
    faces = intersections(tri, 0, .173, -1.454)
    compare(faces, [xmin, *slots, xmax])
    measured = faces[1:-1].reshape(-1, 2)
    np.testing.assert_allclose(np.diff(measured, axis=1), 5.2324, atol=2*atol, rtol=0)
    if n > 1:
        np.testing.assert_allclose(np.diff(measured.mean(axis=1)), 10.0076, atol=2*atol, rtol=0)
    compare(intersections(tri, 0, .231, bottom+thickness*.37), [-half, half])
    crest = -half+1.123
    compare(intersections(tri, 2, crest, .137), [bottom, 0])
    for center in centers:
        compare(intersections(tri, 2, center+.105, -.211), [bottom, -2.9972])
    if left:
        compare(intersections(tri, 2, -half-left*.61, .137), [-9.3218, rise_l])
    if right:
        compare(intersections(tri, 2, half+right*.57, .137), [-9.3218, rise_r])
    for z, half_width in [(-.43, 8.5072), (-1.4224, 9.4996), (-2.7, 10.6045),
                          (-4.1656, 9.4996), (-5.1, 8.5652), (-7.81, 7.8359)]:
        compare(intersections(tri, 1, z, crest), [-half_width, half_width])
    base_hits = intersections(tri, 1, bottom+thickness*.37, crest)
    compare(base_hits[[0, -1]] if holes else base_hits, [low, high])
    compare(intersections(tri, 1, -4.1656, centers[0]+.231), [-9.4996, 9.4996])
    return dict(name=str(path.relative_to(directory)), slots=n, triangles=count, sha256=sha256(data).hexdigest(),
                volume=float(mesh.volume), target=float(expected), max_error_mm=max(deviations),
                relative_volume_error=float(abs(mesh.volume/expected-1)))


if __name__ == "__main__":
    models = root / "models"
    cases = [(p, p.with_suffix(".json")) for p in sorted(models.glob("*.stl"))]
    require(len(cases) == 48, "run npm run verify:rail first")
    for browser in sys.argv[1:]:
        directory = root / browser
        for name in ("default", "custom", "reloaded", "same-view"):
            sample = "picatinny_rail_mm" if name == "default" else "free-stop-asymmetric"
            stl = directory / (name+".stl")
            require(stl.read_bytes() == (models / (sample+".stl")).read_bytes(), "browser vs Node")
            cases.append((stl, directory / "custom.json" if name != "default" else models / (sample+".json")))
    results = []
    for path, project in cases:
        try:
            results.append(check(path, project))
        except Exception:
            print("Failed", path)
            raise
    summary = dict(trimesh=trimesh.__version__, numpy=np.__version__, files=len(results),
                   max_error_mm=max(r["max_error_mm"] for r in results),
                   max_relative_volume_error=max(r["relative_volume_error"] for r in results))
    print(json.dumps(summary, indent=2))
    (root / "trimesh.json").write_text(json.dumps({**summary, "results": results}, indent=2), encoding="utf-8")
