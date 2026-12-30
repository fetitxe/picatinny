"""Use the project's native STEP checks without dropping later cases after one failure."""
from concurrent.futures import ProcessPoolExecutor
from collections import defaultdict
import json
from pathlib import Path
import check_step as step

step.OUT = Path("artifacts/p3-0/reference/artifacts/p1-11").resolve()
folder = step.OUT / "matrix"


def verify(rows):
    results, parts, failures, pairs = [], {}, [], []
    for row in rows:
        try:
            solid, result = step.inspect(folder / row["file"], row)
            results.append(result)
            parts[row["id"]] = solid
        except Exception as e:
            failures.append([row["file"], repr(e)])
    if len(parts) > 1:
        try:
            pairs = step.contacts(parts)
        except Exception as e:
            failures.append([rows[0]["key"], repr(e)])
    return dict(key=rows[0]["key"], results=results, failures=failures, pairs=pairs)


if __name__ == "__main__":
    rows = json.loads((folder/"matrix.json").read_text())
    groups = defaultdict(list)
    for row in rows:
        groups[row["key"]].append(row)
    with ProcessPoolExecutor(max_workers=5) as pool:
        report = list(pool.map(verify, groups.values()))
    failures = [item for group in report for item in group["failures"]]
    (folder/"native-p3.json").write_text(json.dumps(report, indent=2)+"\n")
    print(sum(len(g["results"]) for g in report), "STEP",
          sum(len(g["pairs"]) for g in report), "pairs", len(failures), "failures", failures[:5])
    for engine in ("chrome", "webkit"):
        step.browser(engine, rows)
    if failures:
        raise SystemExit(1)
