"""Independent acceptance check. Trimesh reads the raw triangles without repair."""
from pathlib import Path
from hashlib import sha256
import struct
import io
import sys
import json

import numpy as np
import trimesh


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def check(path):
    data = path.read_bytes()
    count, = struct.unpack_from('<I', data, 80)
    require(count > 0 and len(data) == 84 + 50 * count, 'binary record length')
    model = trimesh.load_mesh(io.BytesIO(data), file_type='stl', process=False)
    triangles = model.triangles
    require(len(triangles) == count and np.isfinite(triangles).all(), 'triangles')
    # STL has no shared indices. Join only byte-equivalent coordinate values.
    points, inverse = np.unique(triangles.reshape(-1, 3), axis=0, return_inverse=True)
    mesh = trimesh.Trimesh(vertices=points, faces=inverse.reshape(-1, 3), process=False)
    require(mesh.is_watertight and mesh.is_winding_consistent and mesh.is_volume, 'surface')
    require(mesh.euler_number == 0 and (mesh.area_faces > 0).all(), 'topology')
    # Traverse pairs of adjacent faces without requiring a graph package.
    edges = [[] for _ in mesh.faces]
    for i, j in mesh.face_adjacency:
        edges[i].append(j)
        edges[j].append(i)
    pending, visited = [0], set()
    while pending:
        f = pending.pop()
        if f not in visited:
            visited.add(f)
            pending.extend(edges[f])
    require(len(visited) == count, 'disconnected parts')
    normals = np.ndarray((count, 3), dtype='<f4', buffer=data, offset=84, strides=(50, 4))
    np.testing.assert_allclose(normals, mesh.face_normals, atol=1e-6, rtol=0)
    np.testing.assert_allclose(mesh.bounds, [[-20, -12, -2], [20, 12, 2]], atol=1e-5, rtol=0)
    np.testing.assert_allclose(mesh.extents, [40, 24, 4], atol=1e-5, rtol=0)
    np.testing.assert_allclose([mesh.volume, mesh.area], [3648, 2448], atol=1e-3, rtol=0)
    # Check location, area and orientation of the ten planar surfaces independently.
    covered = np.zeros(count, dtype=int)
    for axis, planes in enumerate(([(20, 96), (4, 24)], [(12, 160), (3, 32)], [(2, 912)])):
        for idx, (offset, area) in enumerate(planes):
            for sign in (-1, 1):
                mask = (np.abs(triangles[:, :, axis] - sign*offset) <= 1e-5).all(axis=1)
                np.testing.assert_allclose(mesh.area_faces[mask].sum(), area, rtol=0, atol=1e-3)
                expected = sign if idx == 0 else -sign
                np.testing.assert_allclose(mesh.face_normals[mask, axis], expected, rtol=0, atol=1e-6)
                covered += mask
    require((covered == 1).all(), 'unaccounted face')
    return dict(file=path.name, bytes=len(data), sha256=sha256(data).hexdigest(),
                triangles=count, vertices=len(points), euler=int(mesh.euler_number),
                volume_mm3=float(mesh.volume), area_mm2=float(mesh.area),
                extents_mm=mesh.extents.tolist(), planes=10, watertight=True, connected=True)


if __name__ == '__main__':
    paths = [Path(p) for p in sys.argv[1:]] or [
        Path('artifacts/stage1') / f'picatinny_plate_{case}_mm.stl' for case in ('through', 'flush')]
    results = [check(path) for path in paths]
    print(json.dumps(dict(trimesh=trimesh.__version__, numpy=np.__version__, results=results), indent=2))
