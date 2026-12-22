"""P1-M. Verify the rehearsed local builds and make reproducible site ZIPs."""
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

OUT = Path("artifacts/p1-12")
MATRIX = Path("artifacts/p1-11/matrix")
VERSION = json.loads(Path("package.json").read_text())["version"]


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def digest(data):
    return sha256(data).hexdigest()


def snapshot(root):
    files = {}
    for path in sorted(root.rglob("*")):
        require(not path.is_symlink(), path)
        if path.is_file():
            name = path.relative_to(root).as_posix()
            require(not any(p.startswith(".") for p in Path(name).parts), name)
            files[name] = path.read_bytes()
    require(b"/picatinny/assets/" in files["index.html"], root)
    return files


def hashes(files):
    return {name: digest(data) for name, data in files.items()}


def package(label, files):
    path = OUT / f"picatinny-{label}.zip"
    with ZipFile(path, "w") as archive:
        for name, data in files.items():
            entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(path) as archive:
        require(archive.testzip() is None and archive.namelist() == list(files), path)
        require(all(archive.read(k) == v for k, v in files.items()), path)
    result = dict(name=path.name, bytes=path.stat().st_size, sha256=digest(path.read_bytes()))
    print(result)
    return dict(**result, files=hashes(files))


def normalized(data):
    # Same two volatile fields as check_step.py. Do not normalize coordinates.
    data = re.sub(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d", b"TIME", data)
    return re.sub(rb"Open CASCADE STEP translator 8\.0 \d+", b"PRODUCT_ID", data)


def verify_cad(paths):
    rows = json.loads((MATRIX / "matrix.json").read_text())
    native = json.loads((MATRIX / "native.json").read_text())
    independent = json.loads((MATRIX / "brepkit.json").read_text())
    expected = {r["file"]: r["sha256"] for r in native["results"]}
    require(len(rows) == len(expected) == len(independent["rows"]), "STEP coverage")
    require(set(expected) == {r["file"] for r in independent["rows"]}, "STEP names")
    reference = {}
    for row in rows:
        data = (MATRIX / row["file"]).read_bytes()
        require(digest(data) == expected[row["file"]], row["file"])
        if row["key"] == "example-complete":
            reference[f"picatinny_{row['id']}_mm.step"] = normalized(data)
    require(len(reference) == 7, "assembly")
    for path in paths:
        with ZipFile(path) as archive:
            require(archive.testzip() is None and archive.namelist() == list(reference), path)
            for name, master in reference.items():
                require(normalized(archive.read(name)) == master, (path, name))
    return dict(files=len(rows), readers=[native["version"], independent["version"]],
                samples={str(p.relative_to(OUT).as_posix()): digest(p.read_bytes()) for p in paths})


def main():
    old, current = snapshot(OUT / "legacy/dist"), snapshot(Path("dist"))
    before, after = hashes(old), hashes(current)
    require(after == hashes(snapshot(OUT / "repro/dist")), "clean build mismatch")
    browsers, downloads = {}, []
    for engine in ("chrome", "msedge", "webkit"):
        root = OUT / ("upgrade-" + engine)
        report = json.loads((root / "verification.json").read_text())
        require(report["version"] == VERSION and report["engine"] == engine, engine)
        require(report["p0"] == before and report["p1"] == after, engine)
        require(not report["errors"] and len(report["checks"]) == 5, engine)
        browsers[engine] = report["browser"]
        downloads.append(root / "assembly_step.zip")
    preview = json.loads((OUT / "preview/live.json").read_text())
    require(len(preview["visits"]) == 2, "preview")
    for visit in preview["visits"]:
        path = OUT / "preview" / ("off_step.zip" if visit["suffix"] else "assembly_step.zip")
        require(not visit["metrics"] and digest(path.read_bytes()) == visit["step"], path)
        downloads.append(path)
    manifest = dict(version=VERSION, browsers=browsers, step=verify_cad(downloads),
                    candidate=package(VERSION, current), rollback=package("0.6.0-rollback", old))
    (OUT / "manifest.json").write_bytes((json.dumps(manifest, indent=2) + "\n").encode())


if __name__ == "__main__":
    main()
