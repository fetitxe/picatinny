"""Verify the nominal geometry of the actual downloads and the group split."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import check_p3_1 as cad


def comparable(data, fmt):
    if fmt == "stl":
        return data
    data = re.sub(rb"(?<=Model',')\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"(Open CASCADE STEP translator [0-9.]+ )\d+'", rb"\1ID'", data)


def points(name, part):
    if name == "alternate" and part in ("clamp_a", "clamp_b"):
        yield from cad.positions(name, part)
    if name == "bridge-false-0" and part == "tube_bridge":
        for y in (-22, 22):
            yield 0, y, -39, False
            yield 2.35, y, -39, True


root = Path("artifacts/p3-4")
with TemporaryDirectory() as tmp:
    for engine in ("chrome", "webkit"):
        folder = root/engine
        report = json.loads((folder/"report.json").read_text("utf8"))
        assert len(report["results"]) == 6 and not report["errors"]
        assert {m["name"] for m in report["models"]} == {
            "rail", "knob", "bridge-false-0", "p2-4", "alternate", "p2-5b", "complete"}
        for model in report["models"]:
            cad.check(folder, model, Path(tmp), points)
        for fmt in ("stl", "step"):
            groups = {"clamp": ["clamp_a", "clamp_b", "hook_lid"], "aux": ["stop_left", "stop_right"]}
            full = cad.contents(folder, "p2-4", ["rail"] + groups["clamp"] + groups["aux"], fmt)
            for name, ids in groups.items():
                group = cad.contents(folder, name, ids, fmt)
                for key in ids:
                    assert comparable(group[key], fmt) == comparable(full[key], fmt), (key, fmt)
            part = (folder/("lid."+fmt)).read_bytes()
            assert comparable(full["hook_lid"], fmt) == comparable(part, fmt), fmt

(root/"reimport.json").write_text(json.dumps(dict(checks=cad.checks, probes=cad.probes, pairs=cad.pairs), indent=2)+"\n")
print(len(cad.checks), "STL/STEP pairs,", cad.probes, "positions,", len(cad.pairs), "component pairs")
