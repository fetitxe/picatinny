"""Check the STL samples and real downloads against an independent parts table."""
import json
import math
from pathlib import Path
import sys

import numpy as np
import trimesh
from check_rail import check, intersections, require, atol

root = Path("artifacts/stage3")
models = root / "models"
errors = []
bores = {"M3": 3.4, "M4": 4.5, "M5": 5.5}


def openings(definition, tri, vertices, bottom, thickness):
    area = 0
    for block in definition["rail"].get("blocks", []):
        centers = []
        for point in block["items"]:
            if point["removed"]:
                continue
            x, y = float(point["x"]), float(point["y"])
            rect = block["kind"] == "band"
            if rect:
                w, h = float(block["span"]), float(block["gap"])
                if point["angle"] == 90:
                    w, h = h, w
                perimeter = np.array([[x+i*w/2, y+j*h/2] for i in (-1, 1) for j in (-1, 1)])
                area += w*h
            else:
                w = h = bores[block["metric"]]
                r = w/2
                t = np.arange(128)*math.pi/64
                perimeter = np.column_stack((x+r*np.cos(t), y+r*np.sin(t)))
                area += 64*r**2*math.sin(math.pi/64)
                require(r*(1-math.cos(math.pi/128)) < .001, "chord deviation")
            require(not len(intersections(tri, 2, x, y)), "obstructed through cut")
            worst = 0
            for z in [bottom, bottom+thickness]:
                close = vertices[(abs(vertices[:, 2]-z)<atol) &
                                 (abs(vertices[:, 0]-x)<=w/2+atol) &
                                 (abs(vertices[:, 1]-y)<=h/2+atol), :2]
                require(len(close) == len(perimeter), "perimeter vertex count")
                nearest = np.abs(perimeter[:, None, :]-close).max(axis=2).min(axis=1)
                worst = max(worst, float(nearest.max()))
                np.testing.assert_allclose(np.ptp(close, axis=0), [w, h], atol=2*atol, rtol=0)
                if z == bottom:
                    centers.append((close.max(axis=0)+close.min(axis=0))/2)
            require(worst<=atol, "opening deviation")
            errors.append(worst)
        if block.get("pattern") == "amps" and block["mode"] == "auto":
            spacing = np.array([1.496, 1.181])*25.4
            if block["angle"] == 90:
                spacing = spacing[::-1]
            np.testing.assert_allclose(np.ptp(centers, axis=0), spacing, atol=2*atol, rtol=0)
    return area


if __name__ == "__main__":
    files = sorted(models.glob("*.stl"))
    require(len(files) == 20, "run npm run verify:fixings first")
    for browser in sys.argv[1:]:
        for sample in ["mixed", "mixed-reopened", "fixed"]:
            path = root / browser / (sample+".stl")
            if sample.startswith("mixed"):
                require(path.read_bytes() == (models / "mixed.stl").read_bytes(), "browser vs Node")
            files.append(path)
    results = []
    for path in files:
        try:
            results.append(check(path, path.with_suffix(".json"), openings=openings, directory=root))
        except Exception:
            print("Failed", path)
            raise
    summary = dict(files=len(results), cuts=len(errors), numpy=np.__version__, trimesh=trimesh.__version__,
                   max_perimeter_error_mm=max(errors), max_error_mm=max(r["max_error_mm"] for r in results),
                   max_relative_volume_error=max(r["relative_volume_error"] for r in results))
    print(json.dumps(summary, indent=2))
    (root / "trimesh.json").write_text(json.dumps({**summary, "results": results}, indent=2), encoding="utf-8")
