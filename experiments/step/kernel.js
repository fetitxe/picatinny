import { makeSample } from './cases.js';
import { limits } from './limits.js';

// Direct bindings, single-thread OCCT. Dispose the wrapper objects and VFS file
// for every revision. Only the initialized module survives in a reused worker.
export function buildSTEP(oc,id,design) {
  const owned = [], path = '/sample.step';
  const keep = v=>{owned.push(v);return v;};
  const point = coords=>keep(new oc.gp_Pnt(...coords));
  const shape = builder=>{
    const result = keep(keep(builder).Shape());
    if (!builder.IsDone() || result.IsNull()) throw new Error('construction');
    return result;
  };
  const ops = {
    box:(start,size)=>shape(new oc.BRepPrimAPI_MakeBox(point(start),...size)),
    cylinder(start,axis,r,h) {
      const axes = keep(new oc.gp_Ax2(point(start),keep(new oc.gp_Dir(...axis))));
      return shape(new oc.BRepPrimAPI_MakeCylinder(axes,r,h));
    },
    prism(coords,dir) {
      const wire = keep(new oc.BRepBuilderAPI_MakeWire());
      const points = coords.map(point);
      for (let i=0;i<points.length;i++) {
        const edge = keep(new oc.BRepBuilderAPI_MakeEdge(points[i],points[(i+1)%points.length]));
        wire.Add(keep(edge.Edge()));
      }
      const face = keep(new oc.BRepBuilderAPI_MakeFace(keep(wire.Wire()),true));
      return shape(new oc.BRepPrimAPI_MakePrism(keep(face.Face()),keep(new oc.gp_Vec(...dir)),false,true));
    },
    fuse:(a,b)=>shape(new oc.BRepAlgoAPI_Fuse(a,b)),
    cut:(a,b)=>shape(new oc.BRepAlgoAPI_Cut(a,b)),
  };
  try {
    const start = performance.now();
    const result = makeSample(id,design,ops);
    const check = keep(new oc.BRepCheck_Analyzer(result,true,false,true));
    const types = oc.TopAbs_ShapeEnum;
    const solids = keep(new oc.TopExp_Explorer(result,types.TopAbs_SOLID,types.TopAbs_SHAPE));
    if (!check.IsValid() || !solids.More()) throw new Error('invalid');
    const solid = keep(solids.Current());
    solids.Next();
    if (solids.More()) throw new Error('inventory');
    const built = performance.now();
    const writer = keep(new oc.STEPControl_Writer());
    const mode = oc.STEPControl_StepModelType.STEPControl_ManifoldSolidBrep;
    const ok = oc.IFSelect_ReturnStatus.IFSelect_RetDone;
    if (writer.Transfer(solid,mode,true,keep(new oc.Message_ProgressRange()))!==ok ||
        writer.Write(path)!==ok) throw new Error('writer');
    if (oc.FS.stat(path).size>limits.stepBytes) throw new Error('capacity');
    const bytes = oc.FS.readFile(path);
    return {bytes,buildMs:built-start,writeMs:performance.now()-built};
  } finally {
    if (oc.FS.readdir('/').includes('sample.step')) oc.FS.unlink(path);
    for (const obj of owned.reverse()) obj.delete();
  }
}
