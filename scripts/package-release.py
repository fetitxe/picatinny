"""P2-I. Verify the rehearsed local builds and make reproducible site ZIPs."""
from argparse import ArgumentParser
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


def package(release, label, files):
    path = release / f"picatinny-{label}.zip"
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


def verify_cad(paths, matrix):
    rows = json.loads((matrix / "matrix.json").read_text())
    native = json.loads((matrix / "native.json").read_text())
    independent = json.loads((matrix / "brepkit.json").read_text())
    expected = {r["file"]: r["sha256"] for r in native["results"]}
    require(len(rows) == 1335 == len(expected) == len(independent["rows"]), "STEP coverage")
    require(set(expected) == {r["file"] for r in independent["rows"]}, "STEP names")
    reference = {}
    for row in rows:
        data = (matrix / row["file"]).read_bytes()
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


def verify_sources(files):
    sums = files["sources/SHA256SUMS.txt"].decode().splitlines()
    require(len(sums) == 10, "source count")
    for line in sums:
        checksum, name = line.split("  ")
        require(checksum == digest(files["sources/" + name]), name)
    with ZipFile("dist/sources/picatinny.zip") as archive:
        names = archive.namelist()
        require(len(names) == len(set(names)) and "public/collection-p2.json" in names, "sources")
        for name in names:
            path = Path(name)
            require(not path.is_absolute() and ".." not in path.parts, name)
            require(archive.read(name) == path.read_bytes(), name)
    require(b"https://ko-fi.com/alphawolves" in files["index.html"], "sponsor")
    require(b"https://ko-fi.com/alphawolves" in Path("plate.html").read_bytes(), "plate")
    require(b"ko_fi: alphawolves" in Path(".github/FUNDING.yml").read_bytes(), "sponsor")
    return dict(downloads=len(sums), inputs=len(names))


def main():
    parser = ArgumentParser()
    parser.add_argument("--repro", type=Path, required=True)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--prior-revision", required=True)
    parser.add_argument("--matrix", type=Path, default=MATRIX)
    args = parser.parse_args()
    for rev in (args.revision, args.prior_revision):
        require(re.fullmatch("[a-f0-9]{40}", rev), "full git revision")
    current = snapshot(Path("dist"))
    after = hashes(current)
    require(after == hashes(snapshot(args.repro)), "clean build mismatch")
    sources = verify_sources(current)
    old = snapshot(Path("artifacts/distribution/published"))
    before = {"p0": hashes(snapshot(OUT / "legacy/dist")), "p1": hashes(old)}
    browsers, downloads, checks = {}, [], {}
    for prior, prefix in (("p0", "upgrade-"), ("p1", "upgrade-p1-")):
        for engine in ("chrome", "msedge", "webkit"):
            root = OUT / (prefix + engine)
            report = json.loads((root / "verification.json").read_text())
            require(report["version"] == VERSION and report["engine"] == engine, engine)
            require(report[prior] == before[prior] and report["candidate"] == after, engine)
            require(not report["errors"] and len(report["checks"]) == 5, engine)
            require(browsers.setdefault(engine, report["browser"]) == report["browser"], engine)
            checks[root.name] = report["checks"]
            downloads.append(root / "assembly_step.zip")
    preview = json.loads((OUT / "preview/live.json").read_text())
    require(len(preview["visits"]) == 2, "preview")
    for visit in preview["visits"]:
        path = OUT / "preview" / ("off_step.zip" if visit["suffix"] else "assembly_step.zip")
        require(not visit["metrics"] and digest(path.read_bytes()) == visit["step"], path)
        downloads.append(path)
    recovery = json.loads(Path("artifacts/p2-8/acceptance/result.json").read_text())
    require(recovery["meshMs"] >= 14990 and recovery["stepMs"] >= 59990, "deadlines")
    require(len(recovery["screens"]) == 6, "viewports")
    release = Path("artifacts/p2-8/release")
    release.mkdir(parents=True, exist_ok=True)
    manifest = dict(version=VERSION, revision=args.revision, priorRevision=args.prior_revision,
                    projectVersion=22, collectionVersion=1, sources=sources,
                    browsers=browsers, checks=checks, recovery=recovery,
                    step=verify_cad(downloads, args.matrix),
                    candidate=package(release, VERSION, current),
                    rollback=package(release, "0.18.0-rollback", old))
    (release / "manifest.json").write_bytes((json.dumps(manifest, indent=2) + "\n").encode())


if __name__ == "__main__":
    main()
