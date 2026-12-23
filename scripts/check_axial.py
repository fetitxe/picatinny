"""Independent STL sections and net volume, plus both downloaded archives."""
import json
import re
import sys
import zipfile
from pathlib import Path
import numpy as np
from check_rail import area, floor, intersections, require, side, surface

out = Path("artifacts/p2-1c")
matrix = Path("artifacts/p1-11/matrix")
pitch = 10.0076
angles = np.arange(128)*np.pi/64
unit = np.stack((np.cos(angles), np.sin(angles)), axis=1)


def clip(poly, x, sign):
    result = []
    for a, b in zip(poly, np.roll(poly, -1, axis=0)):
        keep = (a[0]-x)*sign >= 0
        if keep:
            result.append(a)
        if keep != ((b[0]-x)*sign >= 0):
            result.append(a+(b-a)*((x-a[0])/(b[0]-a[0])))
    return np.array(result)


def polygon(poly):
    if not len(poly):
        return 0
    x, y = poly.T
    return (x @ np.roll(y, -1) - y @ np.roll(x, -1))/2


def check(path):
    data = json.loads(path.with_suffix(".json").read_text())
    require(data["schema"] == 22, "version")
    rail = data["rail"]
    block, = rail["blocks"]
    n = block["count"]
    _, mesh, tri, _ = surface(path, n)
    thickness = float(rail["thickness"])
    length = float(rail["value"])*(pitch if rail["driver"] == "count" else 1)
    count = int((length+.00001)/pitch)
    slots = (np.arange(count)-(count-1)/2)*pitch
    bottom = -9.3218-thickness
    bare = length*(area(side)+15.6718*thickness)-5.2324*area(floor)*count
    bore, rim, depth = {"M3": (1.7, 2.95, 3.2), "M4": (2.25, 3.7, 4.2)}[block["metric"]]
    bore += float(rail["adjustment"] or 0)/2
    seat = -depth-(2.9972 if block["datum"] == "floor" else 0)
    close_box = [[-length/2, -10.6045, bottom], [length/2, 10.6045, 0]]
    np.testing.assert_allclose(mesh.bounds, close_box, rtol=0, atol=.0001)
    target = np.full(count, 5.2324*21.209)
    removed = 0

    def close(actual, expected, limit=.0001):
        np.testing.assert_allclose(actual, expected, rtol=0, atol=limit)

    for p in block["items"]:
        x = float(p["x"])
        require(p["y"] == "0" and not p["removed"], "axis")
        removed += polygon(unit*bore)*(seat-bottom)-polygon(unit*rim)*seat
        for i, center in enumerate(slots):
            if abs(x-center) < rim+2.6162:
                window = clip(clip(unit*rim+[x, 0], center-2.6162, 1), center+2.6162, -1)
                missing = polygon(window)
                removed -= 2.9972*missing
                target[i] -= missing
        close(intersections(tri, 2, x, 0), [])
        for angle in np.arange(16)*np.pi/8:
            u, v = (bore+rim)/2*np.array([np.cos(angle), np.sin(angle)])
            close(intersections(tri, 2, x+u, v), [bottom, seat])
        for z, r in [((seat+bottom)/2, bore), ((seat-2.9972)/2, rim)]:
            close(intersections(tri, 1, z, x)[1:3], [-r, r])
    # The remaining bearing strips on both sides keep every crest and groove.
    for y in [-5, 5]:
        close(intersections(tri, 0, y, -1.454),
              [-length/2, *(u+d for u in slots for d in (-2.6162, 2.6162)), length/2])
    floors = (np.abs(mesh.face_normals[:, 2]-1) < 1e-9) & np.all(np.abs(tri[:, :, 2]+2.9972) < .0001, axis=1)
    centers = tri[floors, :, 0].mean(axis=1)
    for i, x in enumerate(slots):
        actual = mesh.area_faces[floors][np.abs(centers-x)<2.6163].sum()
        close(actual, target[i], .005)
    delta = abs(mesh.volume-(bare-removed))
    require(delta <= max(.001, (bare-removed)*1e-5), str(path))
    return dict(name=path.name, removed=removed, error=delta, floor_min=min(target))


def normalized(data):
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


if __name__ == "__main__":
    models = sorted((out/"models").glob("*.stl"))
    require(len(models) == 31, "run verify:axial-models")
    rows = [check(p) for p in models]
    parts = ["rail", "clamp_left", "clamp_center", "clamp_right", "stop_left", "stop_right"]
    for engine in sys.argv[1:]:
        folder = out/engine
        rows.append(check(folder/"between.stl"))
        for ext in ["stl", "step"]:
            with zipfile.ZipFile(folder/("assembly-"+ext+".zip")) as archive:
                require(archive.namelist() == ["picatinny_"+part+"_mm."+ext for part in parts], "inventory")
                for part, file in zip(parts, archive.namelist()):
                    data = archive.read(file)
                    if ext == "step":
                        require(normalized(data) == normalized((matrix/("axial-cam3_"+part+".step")).read_bytes()), file)
                    else:
                        require(data == (out/"models/assembly"/(part+".stl")).read_bytes(), file)
        print(engine, len(parts), "STL and STEP")
    print(len(rows), "rails, max volume difference", max(r["error"] for r in rows))
    (out/"sections.json").write_text(json.dumps(rows, indent=2))
