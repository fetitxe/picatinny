"""Additional sections for the revised free end. Reuse all other native STEP checks."""
import math
import json
from concurrent.futures import ProcessPoolExecutor
from collections import defaultdict
from check_p3_0_step import step, folder


def rounded(delta, run, r, offset):
    slope = (delta-r)/(run-r)
    # First and last circle centres are at 0 and run-r along X.
    t = r*slope/math.hypot(1, slope)
    if offset < t:
        return -r + math.sqrt(r*r-offset*offset)
    if offset <= run-r+t:
        return -r - slope*offset + r*math.hypot(1, slope)
    return -delta + math.sqrt(r*r-(offset-run+r)**2)


def inspect(row):
    ends = [e for e in row["ends"] if not e[3]]
    ref = dict(row, ends=[e for e in row["ends"] if e[3]], cylinders=list(row["cylinders"]))
    for sign, half, length, _ in ends:
        x0, x1 = sign*(half+2), sign*(half+length-1.1)
        run = length-2
        ref["cylinders"].extend([[1, x0, -9.3218+1.1, 1.1],
                                 [1, x1, -min(3, .5*run), 1.1],
                                 [1, x1, -9.3218+min(2.4, .48*run), 1.1]])
    solid, result = step.inspect(folder / row["file"], ref)
    if ends:
        hit = step.IntCurvesFace_ShapeIntersector()
        hit.Load(solid, 1e-7)

        def section(x, y, z, direction):
            hit.Perform(step.gp_Lin(step.gp_Pnt(x, y, z), step.gp_Dir(*direction)), -30, 30)
            step.require(hit.IsDone(), "section")
            return sorted(hit.WParameter(i+1) for i in range(hit.NbPnt()))

        for sign, half, length, _ in ends:
            run = length-2
            step.close(section(sign*(half+1.99), .15, 0, (0, 0, 1)), [-9.3218, 0])
            for u in (run/2, run-.1):
                x = sign*(half+2+u)
                top = rounded(min(3, .5*run), run, 1.1, u)
                bottom = -9.3218-rounded(min(2.4, .48*run), run, 1.1, u)
                step.close(section(x, .15, 0, (0, 0, 1)), [bottom, top])
                y = 10.6045 + rounded(min(3.7, .6*run), run, 1.2, u)
                step.close(section(x, 0, -3.03, (0, 1, 0)), [-y, y])
    return solid, result


def group(rows):
    results, parts, failures, pairs = [], {}, [], []
    for row in rows:
        try:
            solid, result = inspect(row)
            results.append(result)
            parts[row["id"]] = solid
        except Exception as e:
            failures.append([row["file"], repr(e)])
    if not failures:
        pairs = step.contacts(parts)
    return dict(key=rows[0]["key"], results=results, failures=failures, pairs=pairs)


if __name__ == "__main__":
    groups = defaultdict(list)
    for row in json.loads((folder/"matrix.json").read_text()):
        groups[row["key"]].append(row)
    affected = [rows for rows in groups.values() if any(not e[3] for r in rows for e in r["ends"])]
    with ProcessPoolExecutor(max_workers=5) as pool:
        report = list(pool.map(group, affected))
    failures = [item for g in report for item in g["failures"]]
    (folder/"sections-p3.json").write_text(json.dumps(report, indent=2)+"\n")
    print(len(report), "groups", sum(len(g["results"]) for g in report), "STEP",
          sum(len(g["pairs"]) for g in report), "pairs", len(failures), "failures", failures[:2])
    if failures:
        raise SystemExit(1)
