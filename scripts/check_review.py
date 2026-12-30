"""Independent reimport of paired exports from review-models.mjs."""
from pathlib import Path
import json
import sys
import numpy as np
import trimesh
from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.TopAbs import TopAbs_SOLID
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.GProp import GProp_GProps
from OCP.BRepGProp import BRepGProp
from OCP.BRepBndLib import BRepBndLib
from OCP.Bnd import Bnd_Box

subset = sys.argv[1] if len(sys.argv) > 1 else "solids"
assert subset in ("limits", "ends", "solids")
root = Path("artifacts/pre-p3") / subset
targets = json.loads((root / "targets.json").read_text())
assert targets, "no pairs to check"
errors = json.loads((root / "errors.json").read_text())
def connected(mesh):
    # Count connected components without optional SciPy / networkx.
    links = [set() for _ in mesh.vertices]
    for i, j in mesh.edges:
        links[i].add(j)
        links[j].add(i)
    active, visited = {0}, set()
    while active:
        index = active.pop()
        visited.add(index)
        active.update(links[index] - visited)
    return len(visited) == len(links)


deviations = []
for row in targets:
    name = row["file"]
    try:
        box = row["min"] + row["max"]
        target = row["volume"]
        reader = STEPControl_Reader()
        assert reader.ReadFile(str(root / (name + ".step"))) == IFSelect_RetDone
        assert reader.TransferRoots() == 1
        solid = reader.OneShape()
        assert solid.ShapeType() == TopAbs_SOLID
        assert BRepCheck_Analyzer(solid, True, False, True).IsValid(), "STEP topology"
        props, bounds = GProp_GProps(), Bnd_Box()
        BRepGProp.VolumeProperties_s(solid, props, 1e-10, True, False)
        BRepBndLib.AddOptimal_s(solid, bounds, False, False)
        assert np.allclose(bounds.Get(), box, atol=.0001, rtol=0), ("STEP", bounds.Get(), box)
        mesh = trimesh.load(root / (name + ".stl"), force="mesh")
        assert mesh.is_volume and mesh.is_watertight and connected(mesh), "STL topology"
        assert np.allclose(mesh.bounds.flatten(), box, atol=.0001, rtol=0), ("STL", mesh.bounds, box)
        delta = [abs(v / target - 1) for v in (props.Mass(), mesh.volume)]
        assert delta[0] < 1e-5 and delta[1] < .001, delta
        deviations.append(delta)
    except Exception as exc:
        errors.append([name, str(exc)])
print(len(deviations), "pairs checked. Maximum relative volume deviations STEP, STL",
      np.max(deviations, axis=0) if deviations else None)
if errors:
    for case in errors:
        print(case)
    raise SystemExit(1)
