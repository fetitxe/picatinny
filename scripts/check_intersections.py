"""Run as a Blender background script. Build indexed geometry from raw STL records."""
from pathlib import Path
import struct
import json
import sys

import bpy
from mathutils.bvhtree import BVHTree


def crossings(points, faces):
    tree = BVHTree.FromPolygons(points, faces, all_triangles=True, epsilon=0.00001)
    return tree.overlap(tree)


def read(path):
    data = path.read_bytes()
    index, faces = {}, []
    for record in struct.iter_unpack("<12x9f2x", data[84:]):
        face = []
        for i in [0, 3, 6]:
            coord = record[i:i+3]
            face.append(index.setdefault(coord, len(index)))
        faces.append(face)
    return list(index.keys()), faces


if __name__ == "__main__":
    points = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (.1, .1, -1), (.1, .1, 1), (.2, .2, 1)]
    if not crossings(points, [(0, 1, 2), (3, 4, 5)]):
        raise ValueError("missed crossing triangles")
    fixings = "fixings" in sys.argv
    assembly = "assembly" in sys.argv
    root = Path("artifacts/stage4" if assembly else "artifacts/stage3" if fixings else "artifacts/stage2")
    files = sorted((root / "models").glob("*/*.stl" if assembly else "*.stl"))
    if len(files) != (72 if assembly else 20 if fixings else 48):
        raise ValueError("run the corresponding model verification first")
    failed = {}
    for path in files:
        found = crossings(*read(path))
        if found:
            failed[str(path.relative_to(root))] = len(found)
    report = dict(blender=bpy.app.version_string, files=len(files), positive_control=True, overlaps=failed)
    print(report)
    (root / "intersections.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if failed:
        raise ValueError("self-intersection reported")
