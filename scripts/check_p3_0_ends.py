"""Second check for the long free ends, without assuming the old tip section."""
from pathlib import Path
import json
import os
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

root = Path("artifacts/p3-6") if os.getenv("P36") else Path("artifacts/p3-0")
folder = Path("artifacts/p1-11/matrix") if os.getenv("P36") else root / "reference/artifacts/p1-11/matrix"
ends = root / "ends"
rows = json.loads((ends/"ends.json").read_text())
assert len(rows) == 43
for r in rows:
    key = r["key"]
    assert not r["errors"]
    stl = ends/(key+".stl")
    if key == "nose-640.4864-92.4444":
        for browser in ("chrome", "webkit"):
            assert stl.read_bytes() == (root/(browser+"-C.stl")).read_bytes()
    mesh = trimesh.load_mesh(stl)
    assert mesh.is_volume and mesh.is_watertight, key
    assert np.allclose(mesh.bounds.flatten(), r["box"], atol=.0001, rtol=0), key
    r["mesh_delta"] = abs(mesh.volume / r["volume"] - 1)
    assert r["mesh_delta"] < .001, key
    if r["rejected"]:
        continue
    reader = STEPControl_Reader()
    assert reader.ReadFile(str(folder/(key+"_rail.step"))) == IFSelect_RetDone, key
    assert reader.TransferRoots() == 1
    solid = reader.OneShape()
    assert solid.ShapeType() == TopAbs_SOLID
    assert BRepCheck_Analyzer(solid, True, False, True).IsValid(), key
    props, bounds = GProp_GProps(), Bnd_Box()
    BRepGProp.VolumeProperties_s(solid, props, 1e-10, True, False)
    BRepBndLib.AddOptimal_s(solid, bounds, False, False)
    assert np.allclose(bounds.Get(), r["box"], atol=.0001, rtol=0), key
    r["solid_delta"] = abs(props.Mass()/r["volume"]-1)
    assert r["solid_delta"] < 1e-5, key

(ends/"measured.json").write_text(json.dumps(rows, indent=2)+"\n")
print(len(rows), "STL", sum("solid_delta" in r for r in rows), "STEP")
