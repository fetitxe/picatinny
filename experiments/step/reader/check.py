"""P1-B exact checks using native OCP, independent of the WASM builders."""
from collections import Counter
import hashlib
import json
from math import acos, cos, isclose, pi, sin, sqrt
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from importlib.metadata import version

from OCP.BRep import BRep_Tool
from OCP.BRepAdaptor import BRepAdaptor_Curve, BRepAdaptor_Surface
from OCP.BRepAlgoAPI import BRepAlgoAPI_Section
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepGProp import BRepGProp
from OCP.Bnd import Bnd_Box
from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Plane, GeomAbs_Cylinder
from OCP.GProp import GProp_GProps
from OCP.IFSelect import IFSelect_RetDone
from OCP.IntCurvesFace import IntCurvesFace_ShapeIntersector
from OCP.STEPControl import STEPControl_Reader
from OCP.TColStd import TColStd_SequenceOfAsciiString as Seq
from OCP.TopAbs import (TopAbs_SOLID, TopAbs_SHELL, TopAbs_FACE, TopAbs_WIRE,
                        TopAbs_EDGE, TopAbs_VERTEX)
from OCP.TopExp import TopExp
from OCP.TopTools import TopTools_IndexedMapOfShape
from OCP.TopoDS import TopoDS
from OCP.gp import gp_Dir, gp_Lin, gp_Pln, gp_Pnt

OUT = Path(__file__).resolve().parents[3] / "artifacts/p1-1"
study = json.loads((OUT / "study.json").read_text())
limits = study["limits"]
mm = limits["mm"]


def require(good, detail):
    if not good:
        raise ValueError(detail)


def close(actual, expected, tolerance=mm):
    require(len(actual) == len(expected) and all(
        isclose(a, e, abs_tol=tolerance, rel_tol=0) for a, e in zip(actual, expected)
    ), (actual, expected))


def area(yz):
    return abs(sum(y*v-z*u for (y, z), (u, v) in zip(yz, yz[1:]+yz[:1]))) / 2


# Fixed control sections from P0. No curve or dimension is inferred from STEP.
side = [(7.8359, -9.3218), (7.8359, -5.8293), (10.6045, -3.0607),
        (10.6045, -2.5273), (8.0772, 0)]
section = side + [(-y, z) for y, z in reversed(side)]
removed = [(8.0772, 0), (10.6045, -2.5273), (10.6045, -2.9972),
           (-10.6045, -2.9972), (-10.6045, -2.5273), (-8.0772, 0)]
rail_volume = (area(section) + 50*3)*60.0456 - 6*area(removed)*5.2324 - 4*pi*2.25**2*3
half = [(-.3, 12.6), (-24, 12.6), (-24, -5.4), (-8.2652, -5.4),
        (-10.3045, -3.3607), (-10.9045, -3.0607), (-10.9045, -2.5273),
        (-8.3772, 0), (-.3, 0)]
r, z = 2.25, .75
# Integrate the circular segment below Z=0 against the sloping internal face.
a = sqrt(r*r-z*z)
lower = r*r*acos(z/r)-z*a
moment = z*lower-2*a**3/3
shaft = (pi*r*r-lower)*(12.7-.3) + lower*(12.7-8.3772) + moment
seat = pi*3.7**2*(24-12.7)
slot = 7.2*(24-17.4523)+sqrt(3)*7.2**2/4
nut = pi*r*r*(18-3.4) + slot*3.4
insert = pi*2.85**2*5
clamp_volume = 50*area(half)-shaft-seat-nut-insert-18*.3**2

# Cylinders described by axis index, transverse center coordinates and radius.
nominal = {
    "plate": dict(box=[-20, -12, -2, 20, 12, 2], volume=40*24*4-pi*16*2.5,
                  euler=2, faces=8, cylinders=[[2, 4, -2, 4]]),
    "rail": dict(box=[-30.0228, -25, -12.3218, 30.0228, 25, 0], volume=rail_volume,
                 euler=-6, faces=58, cylinders=[[2, x, y, 2.25] for x in (-18.9992, 18.9992)
                                               for y in (-14.9987, 14.9987)]),
    "clamp_a": dict(box=[-30.0038, -24, -5.4, 19.9962, -.3, 12.6], volume=clamp_volume,
                    euler=-4, faces=27, cylinders=[[1, -5.0038, .75, 2.25], [1, -5.0038, .75, 3.7],
                        [2, -19.5823, -17.4523, 2.25], [2, -19.5823, -17.4523, 2.25],
                        [2, 9.5747, -17.4523, 2.85]]),
    "tube": dict(box=[-9, -9, -16, 16, 15, 8], volume=25*pi*(144-81),
                 euler=0, faces=4, cylinders=[[0, 3, -4, 9], [0, 3, -4, 12]]),
}


def mesh_budget():
    # Predict P0's exact 128-gon deficit per cut, including the oblique wall.
    loss = pi - 64*sin(pi/64)
    points = [(r*cos(i*pi/64), z+r*sin(i*pi/64)) for i in range(128)]
    below = []
    for (x, h), (u, v) in zip(points, points[1:]+points[:1]):
        if h < 0:
            below.append((x, h))
        if (h < 0) != (v < 0):
            below.append((x-(u-x)*h/(v-h), 0))
    poly_moment = sum((x*v-u*h)*(h+v) for (x, h), (u, v) in zip(below, below[1:]+below[:1]))/6
    poly_shaft = ((pi-loss)*r*r-area(below))*12.4 + area(below)*(12.7-8.3772) + poly_moment
    cuts = {"rail": {"fourHoles": 4*loss*r*r*3},
            "clamp_a": {"bore": shaft-poly_shaft, "head": loss*3.7**2*(24-12.7),
                        "nut": loss*r*r*(18-3.4), "insert": loss*2.85**2*5}}
    for name, parts in cuts.items():
        target = nominal[name]["volume"] + sum(parts.values())
        mesh = study["reference"][name]
        close([mesh["volume"]], [target], max(limits["volumeAbsolute"], target*limits["volumeRelative"]))
        close(mesh["min"]+mesh["max"], nominal[name]["box"])
        require(mesh["euler"] == nominal[name]["euler"], "mesh Euler")
        print(name, "mesh - analytic", parts, "residual", mesh["volume"]-target)
    return cuts


def shapes(shape, kind):
    items = TopTools_IndexedMapOfShape()
    TopExp.MapShapes_s(shape, kind, items)
    return [items.FindKey(i+1) for i in range(items.Extent())]


def axis_data(obj):
    d = obj.Axis().Direction().Coord()
    i = max(range(3), key=lambda k: abs(d[k]))
    close(list(map(abs, d)), [int(k == i) for k in range(3)], 1e-8)
    return [i, *[x for k, x in enumerate(obj.Location().Coord()) if i != k], obj.Radius()]


def sections(solid, name):
    hits = IntCurvesFace_ShapeIntersector()
    hits.Load(solid, 1e-7)
    probes = []
    def line(origin, axis, targets):
        hits.Perform(gp_Lin(gp_Pnt(*origin), gp_Dir(*axis)), -100, 100)
        require(hits.IsDone(), "section")
        actual = sorted(set(round(hits.WParameter(i+1), 7) for i in range(hits.NbPnt())))
        close(actual, targets)
        probes.append(dict(point=origin, axis=axis, hits=actual))

    def circles(axis, where, expected):
        p = [0, 0, 0]
        p[axis] = where
        cut = BRepAlgoAPI_Section(solid, gp_Pln(gp_Pnt(*p), gp_Dir(*xyz[axis])))
        require(cut.IsDone(), "section failed")
        angles = Counter()
        for edge in shapes(cut.Shape(), TopAbs_EDGE):
            curve = BRepAdaptor_Curve(TopoDS.Edge_s(edge))
            if curve.GetType() == GeomAbs_Circle:
                circle = curve.Circle()
                close([circle.Location().Coord()[axis]], [where])
                key = tuple(round(v, 7) for v in axis_data(circle))
                angles[key] += curve.LastParameter()-curve.FirstParameter()
        require(len(angles) == len(expected), (name, angles, expected))
        for actual, ref in zip(sorted(angles), sorted(expected)):
            close(actual, ref)
            close([angles[actual]], [2*pi], 1e-6)
        probes.append(dict(plane=axis, at=where, circles=sorted(angles)))

    xyz = [(1, 0, 0), (0, 1, 0), (0, 0, 1)]
    x, y, vertical = xyz
    cylinders = nominal[name]["cylinders"]
    if name == "plate":
        circles(2, 1, cylinders)
        line((4, -2, 0), vertical, [-2, -.5])
        line((9, -2, 0), vertical, [-2, 2])
    if name == "tube":
        circles(0, 2, cylinders)
        line((2, 0, -4), y, [-9, -6, 12, 15])
        line((0, 3, -4), x, [])
    if name == "rail":
        circles(2, -11, cylinders)
        # Intersect every shoulder and every groove and verify floor height.
        centers = [(i-2.5)*10.0076 for i in range(6)]
        line((0, 0, -1), x, [-30.0228, *[p+s for p in centers for s in (-2.6162, 2.6162)], 30.0228])
        for cx in centers:
            line((cx, 0, 0), vertical, [-12.3218, -2.9972])
        for height, width in [(-1, 9.0772), (-2.7, 10.6045), (-6, 7.8359)]:
            line((0, 0, height), y, [-width, width])
    if name == "clamp_a":
        circles(1, -18, [cylinders[1]])
        circles(1, -12, [cylinders[0]])
        circles(2, 10, [cylinders[2], cylinders[4]])
        circles(2, -3, [cylinders[2]])
        line((-19.5823, -23, 0), vertical, [-5.4, 1.9, 5.3, 12.6])
        line((0, -23, 3.6), x, [-30.0038, -23.1823, -15.9823,
                                -5.0038-sqrt(3.7**2-2.85**2), -5.0038+sqrt(3.7**2-2.85**2), 19.9962])
        line((-19.5823, 0, 3.6), y, [-17.4523+7.2/sqrt(3), -.3])
        line((9.5747, -17.4523, 0), vertical, [-5.4, 7.6])
        line((-5.0038, 0, 3.6), y, [-12.7, -.3])
        line((-5.0038, 0, .75), y, [])
    return probes


def inspect(path, name, sha):
    ref = nominal[name]
    data = path.read_bytes()
    require(hashlib.sha256(data).hexdigest() == sha, "unexpected file")
    text = re.sub(rb"\s+", b"", data)
    require(text.count(b"MANIFOLD_SOLID_BREP(") == text.count(b"CLOSED_SHELL(") == 1, "B-rep")
    require(b"SI_UNIT(.MILLI.,.METRE.)" in text and b"FACETED_BREP(" not in text, "units")
    reader = STEPControl_Reader()
    require(reader.ReadFile(str(path)) == IFSelect_RetDone, name)
    unit = Seq()
    reader.FileUnits(unit, Seq(), Seq())
    require(unit.Length() == 1 and unit.Value(1).ToCString() == "millimetre", "mm")
    require(reader.NbRootsForTransfer() == reader.TransferRoots() == reader.NbShapes() == 1, "roots")
    solid = reader.OneShape()
    require(solid.ShapeType() == TopAbs_SOLID and BRepCheck_Analyzer(solid, True, False, True).IsValid(), name)
    shells = shapes(solid, TopAbs_SHELL)
    require(len(shells) == 1 and BRep_Tool.IsClosed_s(shells[0]), "shell")
    box = Bnd_Box()
    BRepBndLib.AddOptimal_s(solid, box, False, False)
    close(box.Get(), ref["box"])
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(solid, props, 1e-10, True, False)
    close([props.Mass()], [ref["volume"]], max(limits["volumeAbsolute"], ref["volume"]*limits["volumeRelative"]))
    faces = shapes(solid, TopAbs_FACE)
    require(len(faces) == ref["faces"], "face count")
    euler = len(shapes(solid, TopAbs_VERTEX)) - len(shapes(solid, TopAbs_EDGE))
    cylinders = []
    for face in faces:
        euler += 2-len(shapes(face, TopAbs_WIRE))
        surface = BRepAdaptor_Surface(TopoDS.Face_s(face))
        if surface.GetType() == GeomAbs_Cylinder:
            cylinders.append(axis_data(surface.Cylinder()))
        else:
            require(surface.GetType() == GeomAbs_Plane, "non-analytic face")
    require(euler == ref["euler"], ("Euler", euler))
    require(len(cylinders) == len(ref["cylinders"]), "cylinder count")
    for a, b in zip(sorted(cylinders), sorted(ref["cylinders"])):
        close(a, b)
    return dict(name=name, file=path.name, volume=props.Mass(), box=box.Get(), euler=euler,
                cylinders=cylinders, faces=len(faces), sections=sections(solid, name))


out = dict(version=version("cadquery-ocp-novtk"), expected=nominal, profiles={}, meshBudget=mesh_budget())
canonical = {}
for profile, tests in study["profiles"].items():
    results = []
    for name in nominal:
        for i, suffix in [(0, ""), (-1, "-warm")]:
            file = OUT / profile / (name+suffix+".step")
            results.append(inspect(file, name, tests["rows"][name][i]["sha256"]))
            # Compare entire outputs ignoring only the timestamp and OCCT product counter.
            raw = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", file.read_bytes())
            raw = re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", raw)
            require(canonical.setdefault(name, raw) == raw, "non-repeatable STEP geometry")
    out["profiles"][profile] = results
    print(profile, [(r["name"], round(r["volume"], 6), len(r["sections"])) for r in results[::2]])

# A detector that only measures the volume would accept the displaced pocket.
plate = (OUT / "desktop/plate.step").read_bytes()
with TemporaryDirectory(dir=OUT) as tmp:
    for issue, altered in [
            ("unit", plate.replace(b"SI_UNIT(.MILLI.,.METRE.)", b"SI_UNIT($,.METRE.)")),
            ("offset", plate.replace(b"(4.,-2.,", b"(5.,-2.,"))]:
        require(altered != plate, "control mutation")
        path = Path(tmp) / (issue + ".step")
        path.write_bytes(altered)
        try:
            inspect(path, "plate", hashlib.sha256(altered).hexdigest())
        except ValueError as exc:
            if issue == "offset":
                require(exc.args[0] == ([2, 5, -2, 4], [2, 4, -2, 4]), exc)
            else:
                require(str(exc) == "units", exc)
            print("Rejected", issue, exc)
        else:
            raise ValueError("missed control: " + issue)
(OUT / "native.json").write_text(json.dumps(out, indent=2)+"\n")
