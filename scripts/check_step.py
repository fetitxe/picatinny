"""P1-L. Native re-import of actual files and ZIPs, never the WASM shape."""
import hashlib
from importlib.metadata import version
import json
from itertools import combinations
from math import isclose, pi
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from OCP.GeomAbs import GeomAbs_Cone
from OCP.BRep import BRep_Tool
from OCP.BRepAdaptor import BRepAdaptor_Surface
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepGProp import BRepGProp
from OCP.Bnd import Bnd_Box
from OCP.GeomAbs import GeomAbs_Plane, GeomAbs_Cylinder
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
from OCP.gp import gp_Dir, gp_Lin, gp_Pnt


OUT = Path(__file__).resolve().parents[1] / "artifacts/p1-11"
mm = 0.0001
limits = {"volumeAbsolute": .001, "volumeRelative": .00001}
def require(good, detail):
    if not good:
        raise ValueError(detail)


def close(actual, expected, tolerance=mm):
    require(len(actual) == len(expected) and all(
        isclose(a, e, abs_tol=tolerance, rel_tol=0) for a, e in zip(actual, expected)
    ), (actual, expected))


def shapes(shape, kind):
    items = TopTools_IndexedMapOfShape()
    TopExp.MapShapes_s(shape, kind, items)
    return [items.FindKey(i+1) for i in range(items.Extent())]


def axis_data(obj):
    d = obj.Axis().Direction().Coord()
    i = max(range(3), key=lambda k: abs(d[k]))
    close(list(map(abs, d)), [int(k == i) for k in range(3)], 1e-8)
    return [i, *[x for k, x in enumerate(obj.Location().Coord()) if i != k], obj.Radius()]



def match_axes(actual, expected):
    def matches(a, b):
        return all(abs(x-y) <= mm for x, y in zip(a, b))
    # A CAD seam can divide one analytic wall into more than one face.
    for group, other in [(actual, expected), (expected, actual)]:
        for a in group:
            require(any(matches(a, b) for b in other), ("axis", a, other))


def inspect(path, ref):
    name = ref["id"]
    data = path.read_bytes()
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
    euler = len(shapes(solid, TopAbs_VERTEX)) - len(shapes(solid, TopAbs_EDGE))
    cylinders, cones = [], []
    for face in faces:
        euler += 2-len(shapes(face, TopAbs_WIRE))
        surface = BRepAdaptor_Surface(TopoDS.Face_s(face))
        if surface.GetType() == GeomAbs_Cylinder:
            cylinders.append(axis_data(surface.Cylinder()))
        elif surface.GetType() == GeomAbs_Cone:
            cone = surface.Cone()
            x, y, z = cone.Apex().Coord()
            close([abs(cone.SemiAngle()), abs(cone.Axis().Direction().Z())], [pi/4, 1], 1e-8)
            cones.append([x, y, z])
        else:
            require(surface.GetType() == GeomAbs_Plane, "non-analytic face")
    require(euler == ref["euler"], ("Euler", euler, ref["euler"]))
    match_axes(cylinders, ref["cylinders"])
    match_axes(cones, [[x, y, z-r] for x, y, r, z in ref["cones"]])
    if ref.get("raised"):
        raised = ref["raised"]
        x, side = raised["at"], raised["side"]
        small = raised["metric"] == "M3"
        seat, bore, head, nut = (13.2, 1.7, 2.95, 2.85) if small else (12.7, 2.25, 3.7, 3.6)
        hits = IntCurvesFace_ShapeIntersector()
        hits.Load(solid, 1e-7)
        if side:
            hits.Perform(gp_Lin(gp_Pnt(x+2.55, 0, 6.5), gp_Dir(0, 1, 0)), -100, 100)
            require(hits.IsDone(), "upper seat")
            close([max(side*hits.WParameter(i+1) for i in range(hits.NbPnt()))], [seat])
        probes = [(12, bore), (14, head if side < 0 else nut)] if side else [(0, bore)]
        for y, r in probes:
            hits.Perform(gp_Lin(gp_Pnt(x, side*y, 0), gp_Dir(0, 0, 1)), -100, 200)
            require(hits.IsDone(), "upper bore")
            levels = [hits.WParameter(i+1) for i in range(hits.NbPnt())]
            for z in (6.5-r, 6.5+r):
                close([min(levels, key=lambda a: abs(a-z))], [z])
    if ref.get("small"):
        x, side = ref["small"]["at"], ref["small"]["side"]
        hits = IntCurvesFace_ShapeIntersector()
        hits.Load(solid, 1e-7)

        def section_hits(origin, direction):
            hits.Perform(gp_Lin(gp_Pnt(*origin), gp_Dir(*direction)), -100, 200)
            require(hits.IsDone(), "M3 section")
            return [hits.WParameter(i+1) for i in range(hits.NbPnt())]

        if side:
            seats = section_hits((x+2.55, 0, .75), (0, 1, 0))
            close([max(side*y for y in seats)], [13.2])
            for y, r in [(12.5, 1.7), (14.2, 2.95 if side < 0 else 2.85)]:
                levels = section_hits((x, side*y, 0), (0, 0, 1))
                close([min(levels, key=lambda a: abs(a-z)) for z in (.75-r, .75+r)], [.75-r, .75+r])
        else:
            close([min(section_hits((x, 0, 0), (0, 0, 1)))], [2.45])
    if ref.get("lid"):
        h = ref["lid"]
        y, z = h["y"], h["roof"]
        a, b = y-h["diameter"]-3.6, y+3
        hits = IntCurvesFace_ShapeIntersector()
        hits.Load(solid, 1e-7)
        for pos in [h["lo"]+.1, h["x"], h["hi"]-.1]:
            for station, bottom in [(a-1, 4), (a+1, 8), (h["cable"]["y"], 11.3), (b-1, 10), (b+1, 6)]:
                hits.Perform(gp_Lin(gp_Pnt(h["origin"]+pos, station, 0), gp_Dir(0, 0, 1)), -100, 200)
                require(hits.IsDone(), "lid section")
                close(sorted(hits.WParameter(i+1) for i in range(hits.NbPnt())), [z+bottom, z+14.3])
        for station, ranges in [(7, [a-2.3, a-.3, b+.3, b+2.3]), (11, [a-2.3, a+3, y, b+2.3])]:
            hits.Perform(gp_Lin(gp_Pnt(h["origin"]+h["x"], 0, z+station), gp_Dir(0, 1, 0)), -100, 100)
            require(hits.IsDone(), "lid skirts")
            close(sorted(hits.WParameter(i+1) for i in range(hits.NbPnt())), ranges)
    if ref.get("hook"):
        h = ref["hook"]
        hits = IntCurvesFace_ShapeIntersector()
        hits.Load(solid, 1e-7)
        edge, y, z = h["outer"], h["y"], h["roof"]
        for pos in [h["lo"]+.1, h["x"], h["hi"]-.1]:
            x = h["origin"]+pos
            for dz, spans in [(1, [edge, y+3]), (3.1, [edge, edge+3, y, y+3]),
                              (7.9, [edge, edge+3, y, y+3]), (8.1, [y, y+3])]:
                hits.Perform(gp_Lin(gp_Pnt(x, 0, z+dz), gp_Dir(0, 1, 0)), -100, 100)
                require(hits.IsDone(), "hook section")
                close(sorted(hits.WParameter(i+1) for i in range(hits.NbPnt())), spans)
            hits.Perform(gp_Lin(gp_Pnt(x, y+1.5, 0), gp_Dir(0, 0, 1)), -100, 200)
            levels = sorted(hits.WParameter(i+1) for i in range(hits.NbPnt()))
            require(hits.IsDone() and len(levels) >= 2 and levels[-2] < z, "hook root")
            close([levels[-1]], [z+10])
        close([y-edge-3], [h["diameter"]+.6])
    if ref.get("wall"):
        w = ref["wall"]
        hits = IntCurvesFace_ShapeIntersector()
        hits.Load(solid, 1e-7)

        def along_y(x, z):
            hits.Perform(gp_Lin(gp_Pnt(x, 0, z), gp_Dir(0, 1, 0)), -100, 100)
            require(hits.IsDone(), "wall")
            return sorted(hits.WParameter(i+1) for i in range(hits.NbPnt()))

        x0, z0 = w["origin"], w["roof"]
        for sign in (-1, 1):
            x = x0+sign*(w["length"]/2-.3)
            for h in (.1, w["height"]/2, w["height"]-.1):
                close(along_y(x, z0+h), [w["y"], w["inner"]])
            hits.Perform(gp_Lin(gp_Pnt(x, (w["y"]+w["inner"])/2, 0), gp_Dir(0, 0, 1)), -100, 200)
            levels = sorted(hits.WParameter(i+1) for i in range(hits.NbPnt()))
            require(hits.IsDone() and len(levels) >= 2 and levels[-2] < z0, "wall joint")
            close([levels[-1]], [z0+w["height"]])
        if "hole" in w:
            p = w["hole"]
            close(along_y(x0+p["x"], p["z"]), [])
            for sign in (-1, 1):
                close(along_y(x0+p["x"]+sign*(p["radius"]+.1), p["z"]), [w["y"], w["inner"]])
    if ref["grooves"]:
        hits = IntCurvesFace_ShapeIntersector()
        hits.Load(solid, 1e-7)
        def levels(x, y):
            hits.Perform(gp_Lin(gp_Pnt(x, y, 0), gp_Dir(0, 0, 1)), -200, 200)
            require(hits.IsDone(), "section")
            return sorted(hits.WParameter(i+1) for i in range(hits.NbPnt()))

        for x in ref["grooves"]:
            for y in ([-5, 5] if ref.get("axial") else [0]):
                close([max(levels(x, y))], [-2.9972])
        for sign, half, length, rise in ref.get("ends", []):
            close(levels(sign*(half+1.99), .15), [-9.3218, rise])
            run = length-2
            # At the midpoint the roof is already on the tangent line.
            drop = min(3, .5*run)
            m = (run*(drop-1)+(run**2+(drop-1)**2-1)**.5)/(run**2-1)
            z = rise/2 if rise else -drop+m*run/2
            close(levels(sign*(half+2+run/2), .15), [-9.3218, z])
            # Cross the rounded tip 0.1 mm inside its front face.
            x = sign*(half+length-.1)
            r = 3 if rise else .35
            inset = 3 if rise else min(3.7, .6*run)
            y = 10.6045-inset+(.2*r-.01)**.5
            hits.Perform(gp_Lin(gp_Pnt(x, 0, -3.03), gp_Dir(0, 1, 0)), -20, 20)
            require(hits.IsDone(), "tip")
            close(sorted(hits.WParameter(i+1) for i in range(hits.NbPnt())), [-y, y])
        for x, bore, rim, seat in ref.get("axial", []):
            require(not levels(x, 0), "through")
            for sign in (-1, 1):
                close(levels(x, sign*(bore+rim)/2), [ref["box"][2], seat])
                require(max(levels(x, sign*(rim+.1))) > seat, "rim")
    return solid, dict(file=path.name, volume=props.Mass(), faces=len(faces), euler=euler,
                       sha256=hashlib.sha256(data).hexdigest(), box=box.Get(),
                       cylinders=cylinders, cones=cones, delta=abs(props.Mass()-ref["volume"]))


def contacts(parts):
    pairs = []
    for (a, first), (b, second) in combinations(parts.items(), 2):
        intersection = BRepAlgoAPI_Common(first, second)
        require(intersection.IsDone(), (a, b))
        require(not shapes(intersection.Shape(), TopAbs_SOLID), ("overlap", a, b))
        distance = BRepExtrema_DistShapeShape(first, second)
        require(distance.IsDone(), "distance")
        gap = distance.Value()
        if a == "rail" and b.startswith(("clamp", "stop")):
            require(gap <= .3001, (a, b, gap))
        if b == "hook_lid" and a == "clamp_a":
            require(gap < .0001, ("lid seat", gap))
        pairs.append([a, b, gap])
    return pairs


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


def browser(profile, rows):
    folder = OUT / profile
    files, solids = [], {}
    master = {row["id"]: row for row in rows if row["key"] == "assembly"}
    canonical = {}
    groups = {"assembly": list(master), "rail": ["rail", "tube_bridge"],
              "clamp": ["clamp_left", "clamp_center", "clamp_right"],
              "aux": ["stop_left", "stop_right"], "section": list(master)}
    with TemporaryDirectory() as temp:
        for scope, ids in groups.items():
            name = "section.zip" if scope == "section" else f"picatinny_{scope}_step_mm.zip"
            with ZipFile(folder / name) as archive:
                require(archive.testzip() is None, name)
                require(archive.namelist() == [f"picatinny_{i}_mm.step" for i in ids], name)
                for ident, member in zip(ids, archive.namelist()):
                    raw = archive.read(member)
                    path = Path(temp) / member
                    path.write_bytes(raw)
                    solid, result = inspect(path, master[ident])
                    if scope == "assembly":
                        solids[ident] = solid
                    files.append(dict(**result, archive=name))
                    require(canonical.setdefault(ident, normalized(raw)) == normalized(raw), member)
        for file, ident in [("hidden.step", "rail"), ("picatinny_clamp_center_mm.step", "clamp_center"),
                            ("picatinny_tube_bridge_mm.step", "tube_bridge")]:
            raw = (folder / file).read_bytes()
            require(normalized(raw) == canonical[ident], file)
            files.append(inspect(folder / file, master[ident])[1])
    plain = next(r for r in rows if r["key"] == "default")
    files.append(inspect(folder / "picatinny_rail_mm.step", plain)[1])
    pairs = contacts(solids)
    print(profile, len(files), "STEP", len(pairs), "pairs")
    (folder / "native.json").write_text(json.dumps(dict(files=files, pairs=pairs), indent=2))


if __name__ == "__main__":
    rows = json.loads((OUT / "matrix/matrix.json").read_text())
    results, groups = [], {}
    for row in rows:
        try:
            solid, result = inspect(OUT / "matrix" / row["file"], row)
            results.append(result)
            groups.setdefault(row["key"], {})[row["id"]] = solid
        except Exception:
            print(row["file"])
            raise
    pairs = {key: contacts(parts) for key, parts in groups.items() if len(parts) > 1}
    print(len(results), "STEP", sum(map(len, pairs.values())), "pairs", max(r["delta"] for r in results))
    (OUT / "matrix/native.json").write_text(json.dumps(dict(version=version("cadquery-ocp-novtk"),
                                                            results=results, pairs=pairs), indent=2))
    for engine in sys.argv[1:]:
        browser(engine, rows)
