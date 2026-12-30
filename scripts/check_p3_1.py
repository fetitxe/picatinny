"""Independent checks of browser downloads from verify-p3-1.mjs."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import os
import numpy as np
import trimesh
from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.TopAbs import TopAbs_SOLID, TopAbs_IN, TopAbs_OUT
from OCP.BRepClass3d import BRepClass3d_SolidClassifier
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.GProp import GProp_GProps
from OCP.BRepGProp import BRepGProp
from OCP.BRepBndLib import BRepBndLib
from OCP.Bnd import Bnd_Box
from OCP.gp import gp_Pnt
from check_step import contacts

root = Path(os.environ.get("P31_OUT", "artifacts/p3-1"))
checks = []
pairs = []
probes = 0


def contents(folder, name, ids, fmt):
    if len(ids) == 1:
        return {ids[0]: (folder/f"{name}-{fmt}.{fmt}").read_bytes()}
    with ZipFile(folder/f"{name}-{fmt}.zip") as z:
        assert z.testzip() is None
        assert z.namelist() == [f"picatinny_{part}_mm.{fmt}" for part in ids]
        return dict(zip(ids, map(z.read, z.namelist())))


def positions(name, part):
    if part.startswith("clamp_"):
        sign = -1 if part == "clamp_a" else 1
        for x in (-15.0114, 15.0114):
            yield x, sign*6, .75, False
            yield x+2.35, sign*6, .75, True
        return
    if part == "tube_bridge":
        for y in (-22, 22):
            yield -14, y, -39, False
            yield -11.65, y, -39, True
        return
    if name == "adjusted":
        for x in (-22.5628, -7.6528, 22.5628):
            yield x, 2.4, -6, False
            yield x, 2.5, -6, True
            for sign in (-1, 1):
                yield x+sign*7.4, 0, -6, False
                yield x+sign*7.455, 0, -6, True
    elif name == "assembly":
        for x in (-25.019, -15.0114, -5.0038, 5.0038, 15.0114, 25.019):
            yield x, 0, -10, False
            yield x, 2.35, -10, True
    else:
        for sign in (-1, 1):
            x = -15.0114 if name == "loops" else 0
            y = sign*(26 if name == "diameter" else 22.25)
            yield x, y, -11, False
            yield x+2.35, y, -11, True
            if name == "bridge":
                yield -14, sign*22, -11, False
        if name == "loops":
            yield 0, 0, -10.8218, False
            yield 3, 0, -10.8218, True


def compare_points(name, part, mesh, solid, samples=positions):
    global probes
    classifier = BRepClass3d_SolidClassifier(solid)
    # Oblique ray, count distinct intersections with the STL surface.
    a, b, c = np.moveaxis(mesh.triangles, 1, 0)
    direction = np.array([.11371, .31747, 1.])
    edge = b-a
    h = np.cross(direction, c-a)
    def dot(u, v):
        return np.einsum("ij,ij->i", u, v)
    det = dot(edge, h)
    scale = np.divide(1., det, out=np.zeros_like(det), where=abs(det)>1e-10)
    for x, y, z, inside in samples(name, part):
        classifier.Perform(gp_Pnt(x, y, z), 1e-7)
        assert classifier.State() == (TopAbs_IN if inside else TopAbs_OUT), (name, part, "STEP", x, y, z)
        s = np.array([x, y, z])-a
        q = np.cross(s, edge)
        u, v, t = scale*dot(s, h), scale*(q@direction), scale*dot(c-a, q)
        hits = t[(u>=0) & (v>=0) & (u+v<=1) & (t>1e-8)]
        assert len(np.unique(hits.round(7))) % 2 == inside, (name, part, "STL", x, y, z)
        probes += 1


def check(folder, model, tmp, samples=positions):
    name = model["name"]
    ids = [part["id"] for part in model["parts"]]
    solids = {}
    stl, step = [contents(folder, name, ids, fmt) for fmt in ("stl", "step")]
    for item in model["parts"]:
        part = item["id"]
        mesh = trimesh.load_mesh(BytesIO(stl[part]), file_type="stl")
        assert mesh.is_volume and mesh.is_watertight
        path = tmp/"part.step"
        path.write_bytes(step[part])
        reader = STEPControl_Reader()
        assert reader.ReadFile(str(path)) == IFSelect_RetDone
        assert reader.TransferRoots() == reader.NbShapes() == 1
        solid = reader.OneShape()
        assert solid.ShapeType() == TopAbs_SOLID
        assert BRepCheck_Analyzer(solid, True, False, True).IsValid()
        solids[part] = solid
        props, bounds = GProp_GProps(), Bnd_Box()
        BRepGProp.VolumeProperties_s(solid, props, 1e-10, True, False)
        BRepBndLib.AddOptimal_s(solid, bounds, False, False)
        box = item["min"] + item["max"]
        for actual in [mesh.bounds.flatten(), bounds.Get()]:
            assert np.allclose(actual, box, atol=.0001, rtol=0), (name, part, actual, box)
        delta = [abs(v / item["volume"] - 1) for v in (props.Mass(), mesh.volume)]
        assert delta[0] < 1e-5 and delta[1] < .001, (name, part, delta)
        compare_points(name, part, mesh, solid, samples)
        checks.append(dict(engine=folder.name, name=name, part=part, step=delta[0], stl=delta[1]))
    pairs.extend(contacts(solids))


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        for engine in ("chrome", "webkit"):
            folder = root/engine
            report = json.loads((folder/"report.json").read_text())
            assert len(report["results"]) == 6 and not report["errors"]
            assert {m["name"] for m in report["models"]} == {"diameter","bridge","loops","adjusted","assembly"}
            for model in report["models"]:
                check(folder, model, Path(tmp))

    (root/"reimport.json").write_text(json.dumps(dict(checks=checks, probes=probes, pairs=pairs), indent=2)+"\n")
    print(len(checks), "STL/STEP pairs,", probes, "positions,", len(pairs), "component pairs")
