"""Audit downloaded P3.0 specimens independently of the editor. Run from repo root."""
from hashlib import sha256
from io import BytesIO
import itertools
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import trimesh

root = Path("artifacts/p3-0")
rows, meshes = [], {}
profiles = set(itertools.product(("local", "p2"), (320, 390, 1440), ("es", "en")))


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def connected(mesh):
    # Components by vertex connectivity, without an optional SciPy dependency.
    parent = list(range(len(mesh.vertices)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b in mesh.edges_unique.tolist():
        parent[find(a)] = find(b)
    return len({find(i) for i in range(len(parent))}) == 1


def inspect(raw, identity, holes=None):
    digest = sha256(raw).hexdigest()
    if digest not in meshes:
        mesh = trimesh.load_mesh(BytesIO(raw), file_type="stl")
        require(mesh.is_volume and mesh.is_watertight and connected(mesh), identity)
        meshes[digest] = mesh
    mesh = meshes[digest]
    if holes is not None:
        require(abs(mesh.extents[0] - 60.0456) < 0.0001, identity)
        require(mesh.euler_number == 2 - 2*len(holes), identity)
        v = mesh.vertices
        bottom = v[(v[:, 2] < mesh.bounds[0, 2]+0.0001) & (abs(v[:, 1]) < 3), :2]
        for x in holes:
            circle = bottom[abs(bottom[:, 0]-x) < 3]
            radii = np.linalg.norm(circle-[x, 0], axis=1)
            require(len(circle) >= 16 and np.max(abs(radii-2.25)) < 0.0001, (identity, x))
    rows.append(dict(file=identity, sha256=digest, volume=mesh.volume,
                     bounds=mesh.bounds.tolist(), euler=mesh.euler_number))
    return digest


for engine in ("chrome", "webkit"):
    data = json.loads((root / (engine+".json")).read_text(encoding="utf-8"))
    require(len(data) == len(profiles) and
            {(r["rev"], r["width"], r["lang"]) for r in data} == profiles, engine)
    for row in data:
        folder = root / "runs" / row["id"]
        local = row["rev"] == "local"

        def unpack(name, ids):
            with ZipFile(folder / (name+".zip")) as z:
                expected = sorted(f"picatinny_{part}_mm.stl" for part in ids.split())
                require(sorted(z.namelist()) == expected, (folder, name))
                return [inspect(z.read(f), f"{folder.name}/{name}/{f}",
                                [-19, 1, 21] if part_is_manual(name, f) else None)
                        for f in expected]

        def part_is_manual(name, filename):
            return name in ("assembly", "reloaded") and filename == "picatinny_rail_mm.stl"

        for name, xs in (("bare", []), ("panel", [-20, 20])):
            inspect((folder / (name+".stl")).read_bytes(), f"{folder.name}/{name}", xs)
        if local:
            unpack("tube", "rail tube_bridge")
        unpack("hook", "clamp_a clamp_b hook_lid")
        hook = json.loads((folder/"hook.json").read_text())["clamp"]["hook"]
        require(hook["enabled"] and hook["lid"] and float(hook["diameter"]) == 5.7, folder)
        parts = "rail clamp_left clamp_center clamp_right"
        require(unpack("assembly", parts) == unpack("reloaded", parts), folder)

(root/"stl.json").write_text(json.dumps(rows, indent=2)+"\n", encoding="utf-8")
print(len(rows), "STL entries,", len(meshes), "distinct byte sequences")
