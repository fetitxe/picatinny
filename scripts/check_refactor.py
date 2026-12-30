"""Point probes of both exported representations, in the nominal Rail frame."""
import json
from pathlib import Path
import numpy as np
import trimesh
from OCP.STEPControl import STEPControl_Reader
from OCP.BRepClass3d import BRepClass3d_SolidClassifier
from OCP.TopAbs import TopAbs_IN, TopAbs_OUT
from OCP.gp import gp_Pnt

root = Path("artifacts/pre-p3/solids")
total = 0


def probes(name):
    rail = json.loads((root / (name + ".json")).read_text())["rail"]
    step = STEPControl_Reader()
    step.ReadFile(str(root / (name + "_rail.step")))
    assert step.TransferRoots() == 1
    classifier = BRepClass3d_SolidClassifier(step.OneShape())
    mesh = trimesh.load(root / (name + "_rail.stl"), force="mesh")
    # Odd/even ray crossings. Oblique ray avoids edges of faceted cylinders.
    a, b, c = np.moveaxis(mesh.triangles, 1, 0)
    direction = np.array([0.11371, 0.31747, 1.])
    edge = b - a
    h = np.cross(direction, c - a)
    dot = lambda x, y: np.einsum("ij,ij->i", x, y)
    det = dot(edge, h)
    scale = np.divide(1., det, out=np.zeros_like(det), where=abs(det) > 1e-10)

    def verify(x, y, z, inside):
        global total
        classifier.Perform(gp_Pnt(x, y, z), 1e-7)
        assert classifier.State() == (TopAbs_IN if inside else TopAbs_OUT), (name, "STEP", x, y, z)
        s = np.array([x, y, z]) - a
        q = np.cross(s, edge)
        u, v, t = scale * dot(s, h), scale * (q @ direction), scale * dot(c - a, q)
        crossings = t[(u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-8)]
        assert len(np.unique(crossings.round(7))) % 2 == inside, (name, "STL", x, y, z)
        total += 1
    return rail, verify


for metric, bore, depth, width in [(3, 1.7, 4., 5.7), (4, 2.25, 5., 7.2), (5, 2.75, 6.8, 8.2)]:
    floor = -9.3218 - 8
    for kind in ("slots", "nuts", "inserts"):
        rail, check = probes("refactor-" + kind + "M" + str(metric))
        for item in rail["blocks"][0]["items"]:
            x = float(item["x"])
            if kind == "slots":
                for sign in (-1, 1):
                    end = x + sign * (3.25 + bore)
                    check(end - sign * .05, 0, -6, False)
                    check(end + sign * .05, 0, -6, True)
                check(x, bore - .05, -6, False)
                check(x, bore + .05, -6, True)
            if kind == "nuts":
                check(x, 7.5, floor + 4, False)
                check(x, -7.5, floor + 4, True)
                check(x + width / 2 + .05, 7.5, floor + 4, True)
                check(x, 0, floor + .1, False)
            if kind == "inserts":
                check(x, 0, floor + depth - .05, False)
                check(x, 0, floor + depth + .05, True)
                check(x, 0, -4, True)

print(total, "positions matched in both STL and STEP")
