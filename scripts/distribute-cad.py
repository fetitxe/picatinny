"""Add verified CAD sources to the static site after Vite. No app data or secrets."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import shutil
import tarfile

CACHE = Path("artifacts/distribution")
OUT = Path("dist/sources")
WASM = "a9335919fa64bfeaee3e241d3139ad134022682429c6688e20d8ca12093d33d9"
GLUE = "465b68c209b416396857fad30a6e33e7f5407907373cfe240c194af6d80c4a1d"
REPOS = {
    "occt": ("Open-Cascade-SAS/OCCT", "b8f597c677811d1f9f4d8a97f5ae2825c0353a42", "dba62b81078dd43cec23feba89432be301582341001edad1b93342ad8bda35ea"),
    "generator": ("taucad/opencascade.js", "341fa789f49ce73db76a0209d89ae518cc64a52d", "f66455fc901abf47990899eadb70d7c994f5cb9d45471cdbc427e2dd44330eff"),
    "replicad": ("sgenoud/replicad", "5e4ad9bb5a35bb9ae0571e91c25fa1897ba0570c", "bc41a9a06fa1e709d1f9ce20c3f8907fb19ce51f2cda6542280575f5786827d4"),
    "rapidjson": ("Tencent/rapidjson", "24b5e7a8b27f42fa16b96fc70aade9106cf7102f", "2d2601a82d2d3b7e143a3c8d43ef616671391034bc46891a9816b79cf2d3e7a8"),
    "freetype": ("freetype/freetype", "de8b92dd7ec634e9e2b25ef534c54a3537555c11", "14791d34053acf30394912a8b963277bee60b35fbb3038795d86555ba0415a44"),
    "emsdk": ("emscripten-core/emsdk", "dfb9d1a46c3bb8f52e1e6324be23123b9d73c190", "d3a5dad5ba056c0f09c430ddb890726b875d56c596a9d0987e101314741074d6"),
    "emscripten": ("emscripten-core/emscripten", "1db513782be24469589d7cb8a1f1834e9a33f271", "2a40823fec2ce3c6f85f6562a2cd9aa09b468542a2aa769e50682185ce1d9350"),
}
NOTICES = {
    "occt": ["OCCT_LGPL_EXCEPTION.txt", "LICENSE_LGPL_21.txt"],
    "generator": ["LICENSE", "LICENSE.OCCT-Exception"],
    "replicad": ["packages/replicad-opencascadejs/LICENSE"],
    "rapidjson": ["license.txt"],
    "freetype": ["LICENSE.TXT", "docs/FTL.TXT"],
    "emsdk": ["LICENSE"],
    "emscripten": ["LICENSE", "AUTHORS", "system/lib/libc/musl/COPYRIGHT", "system/lib/mimalloc/LICENSE"]
        + ["system/lib/" + part + "/LICENSE.TXT" for part in
           ("compiler-rt", "libcxx", "libcxxabi", "libunwind", "llvm-libc")],
}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def put(archive, name, data):
    info = ZipInfo(name)
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    archive.writestr(info, data, compress_type=ZIP_DEFLATED)


def prepare(key, notices):
    repo, commit, expected = REPOS[key]
    ref = "refs/tags/6.0.5" if key == "emscripten" else commit
    path = CACHE / (key + ".tar.gz")
    if not path.exists():
        url = f"https://codeload.github.com/{repo}/tar.gz/{ref}"
        with urlopen(url, timeout=180) as stream:
            raw = stream.read(55_000_000)
        require(sha256(raw).hexdigest() == expected, url)
        path.write_bytes(raw)
    require(digest(path) == expected, path)
    with tarfile.open(path) as src:
        base = next(iter(src)).name + "/"
        require(src.pax_headers.get("comment") == commit, key)
        for notice in NOTICES[key]:
            put(notices, key + "/" + notice, src.extractfile(base + notice).read())
        if key == "generator":
            pins = json.loads(src.extractfile(base + "DEPS.json").read())["dependencies"]
            for dep in ("occt", "freetype", "rapidjson"):
                require(pins[dep]["commit"] == REPOS[dep][1], dep)
            require(pins["emscripten"]["commit"] == REPOS["emsdk"][1], "emsdk")
        if key == "replicad":
            # Only the single-threaded package, excluding unrelated applications and binaries.
            prefix = base + "packages/replicad-opencascadejs/"
            with ZipFile(OUT / "bindings.zip", "w") as archive:
                for m in src.getmembers():
                    if not m.isfile() or not m.name.startswith(prefix):
                        continue
                    name = m.name[len(prefix):]
                    if name.startswith("dist/") and name != "dist/replicad_single.js":
                        continue
                    put(archive, name, src.extractfile(m).read())
            for ext, expected_hash in (("js", GLUE), ("wasm", WASM)):
                name = "dist/replicad_single." + ext
                data = src.extractfile(prefix + name).read()
                require(sha256(data).hexdigest() == expected_hash, name)
                require(data == (Path("node_modules/replicad-opencascadejs") / name).read_bytes(), name)
        else:
            shutil.copyfile(path, OUT / path.name)
    print(key, commit)


def application():
    # Allowlist build inputs only. Never copy a checkout, .env, evidence, sessions or downloads.
    inputs = [Path(p) for p in ("package.json", "package-lock.json", "vite.config.js",
              "index.html", "plate.html", "scripts/compile-schema.mjs", ".nvmrc",
              "docs/pre-p3-bridge-false-0.json", "docs/pre-p3-mixed.json", "docs/pre-p3-alternate.json")]
    for folder in ("public", "src"):
        inputs.extend(p for p in Path(folder).rglob("*") if p.is_file()
                      and "generated" not in p.parts and not p.is_symlink()
                      and p.suffix in {".js", ".css", ".json", ".svg", ".jpg", ".txt", ".html", ".png"})
    with ZipFile(OUT / "picatinny.zip", "w") as archive:
        for path in sorted(inputs):
            put(archive, path.as_posix(), path.read_bytes())


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(exist_ok=True)
    wasm, = Path("dist/assets").glob("replicad_single-*.wasm")
    require(digest(wasm) == WASM, wasm)
    provenance = json.loads((OUT / "provenance.json").read_text())
    require(provenance["source"]["occtCommit"] == REPOS["occt"][1], "OCCT")
    require(provenance["source"]["opencascadejsCommit"] == REPOS["generator"][1], "generator")
    require(WASM.startswith(provenance["output"]["replicad_single.wasm"]["sha256"]), "WASM")
    with ZipFile(OUT / "notices.zip", "w") as notices:
        for key in REPOS:
            prepare(key, notices)
    application()
    for path in OUT.glob("*.zip"):
        with ZipFile(path) as archive:
            require(archive.testzip() is None, path)
    index = (OUT / "index.html").read_text(encoding="utf-8")
    files = sorted(p for p in OUT.iterdir() if p.name not in ("index.html", "SHA256SUMS.txt"))
    for path in files:
        require('href="' + path.name + '"' in index, path)
    sums = "".join(f"{digest(p)}  {p.name}\n" for p in files)
    (OUT / "SHA256SUMS.txt").write_bytes(sums.encode())
    print("Verified", len(files), "downloads and", wasm)


if __name__ == "__main__":
    main()
