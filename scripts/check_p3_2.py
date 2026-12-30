"""Reimport downloads and compare selected files with group and assembly ZIPs."""
from pathlib import Path
import json
import os
import re
from tempfile import TemporaryDirectory
import check_p3_1 as cad


def positions(name, part):
    if name == "center":
        if part == "clamp_center":
            for x in (-9.0114, 10.9886):
                yield x, 0, 10, False
                yield x, 2.1, 10, True
                yield x, 0, 8.5, True
        return
    for x in (-25.019, 25.019):
        yield x, 0, -6, False
        yield x, 2.35, -6, True
        yield x, 3.5, -3.6, name == "holes"
        yield x, 3.5, -5, True
        yield x, 4.7, -3.6, True


def comparable(data, fmt):
    if fmt == "stl":
        return data
    # STEP session timestamps and OCCT product ordinals vary by export scope.
    data = re.sub(rb"(?<=Model',')\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"(Open CASCADE STEP translator [0-9.]+ )\d+'", rb"\1ID'", data)


root = Path(os.environ.get("P32_OUT", "artifacts/p3-2"))
with TemporaryDirectory() as tmp:
    for engine in ("chrome", "webkit"):
        folder = root/engine
        report = json.loads((folder/"report.json").read_text("utf8"))
        assert len(report["results"]) == 8 and not report["errors"]
        assert {m["name"] for m in report["models"]} == {"holes", "countersink", "center"}
        for model in report["models"]:
            cad.check(folder, model, Path(tmp), positions)
        for fmt in ("stl", "step"):
            ids = ["clamp_left", "clamp_center", "clamp_right"]
            group = cad.contents(folder, "clamp", ids, fmt)
            full = cad.contents(folder, "center", ["rail"] + ids, fmt)
            part = (folder/("part."+fmt)).read_bytes()
            for key in ids:
                assert comparable(group[key], fmt) == comparable(full[key], fmt), (key, fmt)
            assert comparable(group["clamp_center"], fmt) == comparable(part, fmt), fmt

(root/"reimport.json").write_text(json.dumps(dict(checks=cad.checks, probes=cad.probes, pairs=cad.pairs), indent=2)+"\n")
print(len(cad.checks), "STL/STEP pairs,", cad.probes, "positions,", len(cad.pairs), "component pairs")
