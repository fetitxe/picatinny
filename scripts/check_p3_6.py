"""Re-import all STEP groups with the P3 free-end sections and the original solid checks."""
import json
from pathlib import Path
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
import check_p3_0_sections as sections
from check_p3_0_sections import step

step.OUT = Path('artifacts/p1-11').resolve()
folder = sections.folder = step.OUT/'matrix'


def read(prefix, shards):
    return [r for s in shards for r in json.loads((folder/f"{prefix}-{s}.json").read_bytes())]


def validate(rows):
    try:
        return sections.group(rows)
    except Exception as exc:
        return dict(key=rows[0]["key"],results=[],pairs=[],failures=[[rows[0]["key"],repr(exc)]])


if __name__ == "__main__":
    import sys
    n = int(sys.argv[1]) if len(sys.argv)>1 else 3
    k = int(sys.argv[2]) if len(sys.argv)>2 else 4
    shards = [str(i) for i in range(n)] + ["nose-"+str(i) for i in range(k)]
    rows = read("matrix", shards)
    rejected = read("rejected", shards)
    (folder/"matrix.json").write_text(json.dumps(rows,indent=2))
    (folder/"rejected.json").write_text(json.dumps(rejected,indent=2))
    assert not rejected, rejected[:1]
    assert len(rows)==len(set(r['file'] for r in rows))==1335
    assert sum(r['key'].startswith('nose-') for r in rows)==43
    groups = defaultdict(list)
    for row in rows:
        groups[row["key"]].append(row)
    with ProcessPoolExecutor(max_workers=3) as pool:
        report = list(pool.map(validate, groups.values()))
    failures = [item for g in report for item in g["failures"]]
    (folder/"native-p36.json").write_text(json.dumps(report,indent=2))
    print(len(report),"groups",sum(len(g["results"]) for g in report),"STEP",
          sum(len(g["pairs"]) for g in report),"pairs",len(failures),"failures",failures[:3])
    assert not failures
