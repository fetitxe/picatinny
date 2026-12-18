"""Independent check of the tetrahedra downloaded by npm run verify:inventory."""
from itertools import combinations
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED

import numpy as np
import trimesh

root = Path("artifacts/p1-0")
clamp = ["clamp_a", "sample_center", "clamp_b"]
checked = archives = 0


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def name(part):
    return f"picatinny_{part}_mm.stl"


for count in (3, 4, 5):
    folder = root / str(count)
    pieces = (["rail"] if count > 3 else []) + clamp + (["sample_extra"] if count == 5 else [])
    for i, part in enumerate(pieces):
        path = folder / name(part)
        mesh = trimesh.load_mesh(path)
        faces = {tuple(sorted(face)) for face in mesh.faces}
        require(mesh.is_volume and len(mesh.vertices) == len(mesh.faces) == 4, path)
        require(faces == set(combinations(range(4), 3)), path)
        expected = {(3*i, 0, 0), (3*i+2, 0, 0), (3*i, 2, 0), (3*i, 0, 2)}
        require(set(map(tuple, mesh.vertices)) == expected, path)
        np.testing.assert_allclose(mesh.volume, 4/3, rtol=0, atol=1e-8)
        np.testing.assert_allclose(mesh.bounds, [[3*i, 0, 0], [3*i+2, 2, 2]], rtol=0, atol=1e-8)
        checked += 1
    groups = {"clamp": clamp}
    if count > 3:
        groups["assembly"] = pieces
    for scope, parts in groups.items():
        path = folder / f"picatinny_{scope}_mm.zip"
        with ZipFile(path) as z:
            require(z.namelist() == [name(p) for p in parts] and z.testzip() is None, path)
            for info in z.infolist():
                require(info.compress_type == ZIP_STORED, path)
                require(z.read(info) == (folder / info.filename).read_bytes(), info.filename)
            archives += 1

print(dict(trimesh=trimesh.__version__, stl=checked, zip=archives))
