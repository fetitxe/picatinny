"""Aggregate completed checks only. Leaves human and physical outcomes unset."""
from pathlib import Path
import json
from hashlib import sha256

root = Path("artifacts/p3-5")
def read(name):
    return json.loads((root/name).read_bytes())

cad, slices = read("cad.json"), read("slices.json")
assert len(cad["parts"]) == 80 and len(slices) == 40
task_count = 0
for engine in ["chrome", "webkit"]:
    log = read(engine+"/report.json")
    assert not log["errors"] and len(log["report"]) == 6
    for case in log["report"]:
        task_count += sum(key in case for key in ["T1","T2","T3","T4"])
        assert case["T1"]["x"] == [-20, 20]
        assert case["T2"] == {"bridge": True, "loops": 2}
        assert case["T3"]["cover"] and case["T4"]["schema"] == 23
    for name in ("bare", "panel", "tube", "hook", "corrected", "low", "high", "reset", "manual"):
        assert read(engine+"/"+name+".json") == read("chrome/"+name+".json")
    assert "15 mm" in (root/engine/"hook.txt").read_text("utf8")
    assert "2 × Bridas" in (root/engine/"tube.txt").read_text("utf8")
    assert "2 × Tornillo M4 × 30" in (root/engine/"corrected.txt").read_text("utf8")
    for name in ["low","high","reset","manual"]:
        warned = "0,25 mm" in (root/engine/(name+".txt")).read_text("utf8")
        assert warned == (name!="manual")

series = {r["case"]: r for r in cad["parts"] if r["engine"] == "chrome"}
assert series.keys() == {r["case"] for r in slices}
for part in slices:
    original = series[part["case"]]
    data = root/"files/chrome"/(part["case"]+".stl")
    assert sha256(data.read_bytes()).hexdigest() == original["sha256"][0]
    assert original["faces"] == part["faces"] and part["layers"]>0
    assert max(abs(a-b) for a,b in zip(part["before"],original["expected"])) < .0001

edges = {}
for name in ["bare","panel","low","high","reset","manual"]:
    case = next(r for r in slices if r["case"]=="tasks/"+name+"/rail")
    found = case["edges"]
    assert [row[0] for row in found] == list(range(5,43))
    rail = read("chrome/"+name+".json")["rail"]
    row = {"layers":len(found),"both":sum(left and right for _,left,right in found)}
    if name not in ("bare","panel"):
        block = rail["blocks"][0]
        width = 4.5+float(rail["adjustment"] or 0)
        x = [float(p["x"]) for p in block["items"]]
        row.update(centres=x,width=width,end_mm=round(30.0228-max(map(abs,x))-(float(block["travel"])+width)/2,4))
    edges[name] = row

summary = dict(automated_tasks=task_count, human_sessions=None, physical_tests=None,
               parts=len(cad["parts"]), probes=cad["probes"], pairs=sum(len(a["gaps"]) for a in cad["assemblies"]),
               max_step_mm=max(r["step_error"] for r in cad["parts"]),
               max_stl_mm=max(r["stl_error"] for r in cad["parts"]),
               max_translation_residual_mm=max(r["residual"] for r in slices),
               layers=sum(r["layers"] for r in slices), longitudinal_crossings=edges)
(root/"summary.json").write_text(json.dumps(summary,indent=2))
print(summary)
