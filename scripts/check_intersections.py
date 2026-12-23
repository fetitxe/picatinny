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
    catalog = "catalog" in sys.argv
    stage = 5 if catalog else 4 if assembly else 3 if fixings else 2
    if "center" in sys.argv:
        root = Path("artifacts/p2-6/models")
        files = sorted(root.glob("*.stl"))
        count = 179
    elif "dual" in sys.argv:
        root = Path("artifacts/p2-5b/models")
        files = sorted(root.glob("*.stl"))
        count = 208
    elif "metric" in sys.argv:
        root = Path("artifacts/p2-5a/models")
        files = sorted(root.glob("*.stl"))
        count = 129
    elif "lid" in sys.argv:
        root = Path("artifacts/p2-4/models")
        files = sorted(root.glob("*.stl"))
        count = 44
    elif "hook" in sys.argv:
        root = Path("artifacts/p2-3/models")
        files = sorted(root.glob("*.stl"))
        count = 31
    elif "bracket" in sys.argv:
        root = Path("artifacts/p2-2/models")
        files = sorted(root.glob("*.stl"))
        count = 31
    elif "ends" in sys.argv:
        root = Path("artifacts/p2-1e/models")
        files = sorted(root.glob("*.stl"))
        count = 38
    elif "strip" in sys.argv:
        root = Path("artifacts/p2-1d/models")
        files = sorted(root.glob("*.stl"))
        count = 29
    elif "axial" in sys.argv:
        root = Path("artifacts/p2-1c/models")
        files = sorted(root.glob("*.stl"))
        count = 31
    elif "face-controls" in sys.argv:
        root = Path("artifacts/p1-6/controls")
        files = sorted(root.glob("*.stl"))
        count = 2
    elif "controls" in sys.argv:
        root = Path("artifacts/p1-10")
        files = sorted((root / "chrome").glob("*.stl"))
        count = 30
    elif "zones" in sys.argv:
        root = Path("artifacts/p1-9")
        files = sorted((root / "chrome").glob("*.stl"))
        count = 16
    elif "tripart" in sys.argv:
        root = Path("artifacts/p1-8")
        files = sorted((root / "chrome").glob("*.stl"))
        count = 17
    elif "tube" in sys.argv:
        root = Path("artifacts/p1-7")
        files = sorted((root / "chrome").glob("*.stl"))
        count = 12
    elif "lugs" in sys.argv or "faces" in sys.argv:
        root = Path("artifacts/p1-6" if "faces" in sys.argv else "artifacts/p1-5")
        files = sorted((root / "chrome").glob("*.stl"))
        count = 11
    elif "auxiliary" in sys.argv:
        root = Path("artifacts/p1-4")
        files = sorted((root / "chrome").glob("picatinny_*.stl"))
        count = 5
    else:
        root = Path("artifacts/stage"+str(stage))
        files = sorted((root / "models").glob("*/*.stl" if stage>=4 else "*.stl"))
        count = {2:48,3:20,4:72,5:114}[stage]
    if len(files) != count:
        raise ValueError("run the corresponding model verification first")
    failed = {}
    for path in files:
        found = crossings(*read(path))
        if found:
            failed[str(path.relative_to(root))] = len(found)
    if any(option in sys.argv for option in ("tripart", "zones", "controls")):
        prefixes = ["solo_", "mixed_", "mounted_", "picatinny_"]
        if "controls" in sys.argv:
            prefixes = ["mounted_", "picatinny_"] + [
                f"{key}{i}_" for key in ("knob", "cam") for i in range(4)]
        if "zones" in sys.argv:
            prefixes.append("six_")
        for prefix in prefixes:
            clamp = [p for p in files if p.stem.startswith(prefix+"clamp_")]
            stepped = "tripart" in sys.argv or prefix == "picatinny_" or prefix.endswith(("1_", "3_"))
            if len(clamp) != (3 if stepped else 2):
                raise ValueError(prefix)
            for i, path in enumerate(clamp):
                tree = BVHTree.FromPolygons(*read(path), all_triangles=True, epsilon=0.00001)
                for other in clamp[:i]:
                    target = BVHTree.FromPolygons(*read(other), all_triangles=True, epsilon=0.00001)
                    if tree.overlap(target):
                        failed[path.name + " / " + other.name] = "intersection"
    if any(option in sys.argv for option in ("auxiliary", "lugs", "faces", "tube", "tripart", "zones", "controls")):
        trees = {p.stem: BVHTree.FromPolygons(*read(p), all_triangles=True, epsilon=0.00001)
                 for p in files if p.stem.startswith("picatinny_")}
        for name, tree in trees.items():
            if "_stop_" not in name and "_tube_bridge_" not in name:
                continue
            for other, target in trees.items():
                if other != name and tree.overlap(target):
                    failed[name + " / " + other] = "intersection"
    report = dict(blender=bpy.app.version_string, files=len(files), positive_control=True, overlaps=failed)
    print(report)
    (root / "intersections.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if failed:
        raise ValueError("self-intersection reported")
