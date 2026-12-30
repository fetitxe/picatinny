"""Compare the pre-integration P3.4 build with both generated language routes."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile
import json
import os
import re

root = Path("artifacts/seo")
dist = Path("dist")
checks = []
for engine in ("chrome", "webkit"):
    folder = root/engine
    data = json.loads((folder/"report.json").read_text(encoding="utf-8"))
    assert not data["errors"] and len(data["pages"]) == 10 and len(data["cases"]) == 6
    assert data["sessions"] == ["sheet","preview","task","return"]
    for name in ("rail", "camera"):
        for fmt in ("json", "stl", "step"):
            def files(route):
                ext = "." + fmt if fmt == "json" or name == "rail" else ".zip"
                suffix = ext if fmt == "json" else "-" + fmt + ext
                raw = (folder/(route + "-" + name + suffix)).read_bytes()
                if ext != ".zip":
                    return {name + ext: raw}
                with ZipFile(BytesIO(raw)) as z:
                    assert z.testzip() is None
                    assert z.namelist() == ["picatinny_" + part + "_mm." + fmt
                                           for part in ("rail", "clamp_a", "clamp_b")]
                    return {f: z.read(f) for f in z.namelist()}

            def norm(raw):
                if fmt != "step":
                    return raw
                raw = re.sub(rb"(?<=Model',')\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", raw)
                return re.sub(rb"(Open CASCADE STEP translator [0-9.]+ )\d+'", rb"\1ID'", raw)

            reference = files("baseline")
            for route in ("en", "es"):
                actual = files(route)
                assert actual.keys() == reference.keys()
                for key, raw in actual.items():
                    assert norm(raw) == norm(reference[key]), (engine, route, key)
                    checks.append(dict(engine=engine, route=route, case=name, file=key,
                                       digest=sha256(norm(raw)).hexdigest()))
assert len(checks) == 40
for file in (root/"baseline"/"assets").iterdir():
    # P3.6 changes the STEP fallback. Compare that worker to a second independent build.
    if file.name.startswith("step.worker-") and os.getenv("P36_REPEAT_DIST"):
        (worker,) = (dist/"assets").glob("step.worker-*.js")
        (other,) = (Path(os.environ["P36_REPEAT_DIST"])/"assets").glob("step.worker-*.js")
        assert worker.name == other.name and worker.read_bytes() == other.read_bytes()
        continue
    if file.name.endswith(".wasm") or ".worker-" in file.name:
        assert file.read_bytes() == (dist/"assets"/file.name).read_bytes(), file
camera = json.loads((dist/"camera.json").read_bytes())
assert camera["schema"] == 23
assert camera == next(e["project"] for e in json.loads(Path("public/collection-p2.json").read_bytes())["entries"] if e["id"] == "p2-7")
assert (dist/"collection-p2.json").read_bytes() == (root/"baseline"/"collection-p2.json").read_bytes()
assert json.loads(Path("package.json").read_text("utf8"))["version"] == "0.31.0"
(root/"equivalence.json").write_text(json.dumps(checks,indent=2)+"\n",encoding="utf-8")
print("40 comparisons passed, including 8 JSON, 16 STL and 16 normalized STEP files")
