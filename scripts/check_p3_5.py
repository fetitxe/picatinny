"""P3.5. Import actual browser downloads, including the P3.4 control set."""
import csv
import os
import hashlib
import json
import re
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import cadquery as cq
import numpy as np
import trimesh
import check_p3_1 as cad
from check_step import contacts

root = Path("artifacts/p3-5")
control = Path(os.environ.get("P34_CONTROL", "artifacts/seo-p34/work/artifacts/p3-4"))
widths = {"low": 4.3, "high": 4.9, "reset": 4.5, "manual": 4.9}
rows, assemblies, sources = [], [], {}


def points(name, part):
    if name in widths:
        radius = widths[name] / 2
        expected = [-22.8628, -8.5528, 22.8628] if name == "low" else [-22.5628, -7.6528, 22.5628]
        if name == "manual":
            expected = [-20, 0, 20]
        for x in expected:
            for d, material in [(-.05, False), (.05, True)]:
                for sign in (-1, 1):
                    yield x, sign * (radius + d), -6, material
                    # Probe the midpoint of the nominal 0.01 mm end margin at both limits.
                    if (x == min(expected) and sign == -1) or (x == max(expected) and sign == 1):
                        yield x+sign*(5+radius+(.005 if material else d)), 0, -6, material
    if name in ("bare", "panel", "corrected") and part == "rail":
        for x in ([-19, 1, 21] if name == "corrected" else [-20, 20]):
            yield x, 0, -10, name == "bare"
            yield x, 2.35, -10, True
    if name == "tube":
        for y in [-22, 22]:
            z = -39 if part == "tube_bridge" else -11
            yield 0, y, z, False
            yield 2.35, y, z, True
    if name == "corrected" and part.startswith("clamp_"):
        y = {"clamp_left": -10, "clamp_right": 10, "clamp_center": 0}[part]
        yield 6.9962, y, 6.5, False
        yield 6.9962, y, 9.0, True


def same_files(folder, name, stl, ids):
    for case in json.loads((folder/"report.json").read_bytes())["report"]:
        run = folder/(str(case["width"])+"-"+case["lang"])
        if name in ("bare", "panel"):
            assert (run/(name+".stl")).read_bytes() == stl["rail"]
        elif name not in widths:
            for file in (["assembly", "reloaded"] if name == "corrected" else [name]):
                with ZipFile(run/(file+".zip")) as z:
                    assert z.namelist() == [f"picatinny_{i}_mm.stl" for i in ids]
                    assert [z.read(f) for f in z.namelist()] == list(stl.values())


def inspect(folder, engine, model, series):
    name = model["name"]
    ids = [p["id"] for p in model["parts"]]
    stl, step = [cad.contents(folder, name, ids, fmt) for fmt in ("stl", "step")]
    if series == "tasks":
        same_files(folder, name, stl, ids)
    result = cq.Assembly(name="group-"+name)
    solids = {}
    for part in model["parts"]:
        key = part["id"]
        label = f"{series}/{name}/{key}"
        raw = step[key]
        assert b"SI_UNIT(.MILLI.,.METRE.)" in raw
        normalized = re.sub(rb"(?<=Model',')\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", raw)
        normalized = re.sub(rb"(Open CASCADE STEP translator [0-9.]+ )\d+'", rb"\1ID'", normalized)
        hashes = [hashlib.sha256(data).hexdigest() for data in (stl[key], normalized)]
        assert sources.setdefault(label, hashes) == hashes, label
        dest = root/"files"/engine/series/name
        dest.mkdir(parents=True, exist_ok=True)
        path = dest/(key+".step")
        path.write_bytes(raw)
        (dest/(key+".stl")).write_bytes(stl[key])
        obj = cq.importers.importStep(str(path))
        assert obj.size() == 1 and obj.solids().size() == 1
        solid = obj.val()
        assert solid.ShapeType() == "Solid" and solid.isValid()
        solids[key] = solid.wrapped
        result.add(solid, name=key)
        mesh = trimesh.load_mesh(BytesIO(stl[key]), file_type="stl")
        assert mesh.is_volume and mesh.is_watertight and mesh.body_count == 1
        box = solid.BoundingBox()
        bounds = [box.xmin, box.ymin, box.zmin, box.xmax, box.ymax, box.zmax]
        nominal = np.array(part["min"]+part["max"])
        step_error = float(np.max(np.abs(nominal-bounds)))
        stl_error = float(np.max(np.abs(nominal-mesh.bounds.flatten())))
        assert max(step_error, stl_error) < .0001, (label, bounds, nominal)
        assert abs(solid.Volume()/part["volume"]-1) < 1e-5
        assert abs(mesh.volume/part["volume"]-1) < .001
        if series == "tasks":
            cad.compare_points(name, key, mesh, solid.wrapped, points)
        rows.append(dict(engine=engine, case=label, bounds=bounds, expected=nominal.tolist(),
                         step_error=step_error, stl_error=stl_error, faces=len(mesh.faces), sha256=hashes))
    compound = result.toCompound()
    assert len(compound.Solids()) == len(ids) and compound.isValid()
    if name == "corrected":
        assert abs(cq.Shape.cast(solids["rail"]).BoundingBox().xlen-60.0456)<.0001
    assemblies.append(dict(engine=engine, case=series+"/"+name, parts=ids, gaps=contacts(solids)))
    print(engine, series, name, len(ids), flush=True)


for engine in ["chrome","webkit"]:
    for series, base in [("tasks",root),("control",control)]:
        folder = base/engine
        report = json.loads((folder/"report.json").read_bytes())
        assert not report["errors"]
        if series == "tasks":
            assert len(report["report"]) == 6 and all(all(k in r for k in ("T1","T2","T3","T4")) for r in report["report"])
        for model in report["models"]:
            inspect(folder, engine, model, series)
        if series == "tasks":
            inspect(folder, engine, json.loads((folder/"manual-model.json").read_bytes()), series)

assert len(rows) == 80 and len(sources) == 40
(root/"cad.json").write_text(json.dumps(dict(cadquery=cq.__version__, parts=rows, assemblies=assemblies,
    probes=cad.probes), indent=2))
with (root/"bounds-mm.csv").open("w", newline="") as stream:
    writer = csv.writer(stream)
    writer.writerow(["engine","case","xmin","ymin","zmin","xmax","ymax","zmax","step_error","stl_error"])
    for row in rows:
        writer.writerow([row["engine"],row["case"],*row["bounds"],row["step_error"],row["stl_error"]])
print(len(rows), "pairs", cad.probes, "probes", sum(len(a["gaps"]) for a in assemblies), "component pairs")
