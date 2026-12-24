"""Reopen the actual two archives for the seven-part P2 combination."""
import io
import json
from zipfile import ZipFile

import numpy as np
import trimesh

from check_step import OUT, contacts, inspect, require

def connected(mesh):
    # Traverse triangles across shared edges without an optional SciPy backend.
    neighbors = [set() for _ in mesh.faces]
    owner = {}
    for i, face in enumerate(mesh.faces):
        for j in range(3):
            edge = tuple(sorted((face[j], face[j-1])))
            prev = owner.setdefault(edge, i)
            neighbors[prev].add(i)
            neighbors[i].add(prev)
    seen, todo = {0}, [0]
    while todo:
        extra = neighbors[todo.pop()] - seen
        seen.update(extra)
        todo.extend(extra)
    return len(seen) == len(mesh.faces)


folder = OUT / "seven"
refs = json.loads((folder / "refs.json").read_text())
require(len(refs) == 7, "inventory")
solids, files = {}, []
for ext in ("stl", "step"):
    with ZipFile(folder / (ext + ".zip")) as archive:
        names = [f"picatinny_{r['id']}_mm.{ext}" for r in refs]
        require(archive.testzip() is None and archive.namelist() == names, ext)
        for ref, name in zip(refs, names):
            data = archive.read(name)
            if ext == "stl":
                mesh = trimesh.load_mesh(io.BytesIO(data), file_type="stl")
                require(mesh.is_volume and connected(mesh), name)
                require(mesh.euler_number == ref["euler"], name)
                np.testing.assert_allclose(mesh.bounds.flatten(), ref["box"], rtol=0, atol=.0001)
            else:
                path = folder / name
                path.write_bytes(data)
                solid, info = inspect(path, ref)
                solids[ref["id"]] = solid
                files.append(info)
pairs = contacts(solids)
require(len(pairs) == 21, "pairs")
(folder / "native.json").write_text(json.dumps(dict(files=files, pairs=pairs), indent=2))
print("7 STL, 7 STEP,", len(pairs), "pairs")
