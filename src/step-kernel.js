import { construct,stepTarget } from './step-shapes.js';
import { limits } from './inventory.js';

function checkMemory(oc) {
  if (oc.wasmMemory.buffer.byteLength>128*1024**2) throw new Error('capacity');
}

function checkDimensions(oc,solid,keep,target) {
  const box = keep(new oc.Bnd_Box()), props = keep(new oc.GProp_GProps());
  oc.BRepBndLib.AddOptimal(solid,box,false,false);
  oc.BRepGProp.VolumeProperties(solid,props,1e-10,true,false);
  const values = [box.GetXMin(),box.GetYMin(),box.GetZMin(),box.GetXMax(),box.GetYMax(),box.GetZMax()];
  const expected = [...target.min,...target.max];
  if (!values.every((v,i)=>Math.abs(v-expected[i])<=.0001) ||
      !(Math.abs(props.Mass()-target.volume)<=Math.max(.001,target.volume*1e-5)))
    throw new Error('dimensions');
}

export function buildSTEP(oc,resolved,entry) {
  const smoothFree = entry.id==='rail' &&
    [resolved.spec.left,resolved.spec.right].some(end=>end.smooth && end.kind==='free');
  // Keep the original operation order on success. A long blank can lose a
  // tangent cut or produce an invalid solid. Rebuild the end at its own
  // origin before translating it into place. Every attempt must pass the
  // same topology, dimension, volume and STEP readback checks.
  for (const localEnds of smoothFree ? [false,true] : [false]) {
    for (const divisions of [1,2,3]) {
      try { return transfer(oc,resolved,entry,divisions,localEnds); }
      catch(e) {
        if(e.message==='trim') continue;
        if(!localEnds && smoothFree && ['invalid','dimensions'].includes(e.message)) break;
        throw e;
      }
    }
  }
  throw new Error('invalid');
}
function transfer(oc,resolved,entry,divisions,localEnds) {
  checkMemory(oc);
  const owned = [], path = '/part.step';
  const keep = v=>{owned.push(v);return v;};
  const point = coords=>keep(new oc.gp_Pnt(...coords));
  const shape = builder=>{
    const result = keep(keep(builder).Shape());
    if (!builder.IsDone() || result.IsNull()) throw new Error('construction');
    return result;
  };
  const direction = coords=>keep(new oc.gp_Dir(...coords));
  const edge = (wire,...args)=>wire.Add(keep(keep(new oc.BRepBuilderAPI_MakeEdge(...args)).Edge()));
  const face = wire=>keep(keep(new oc.BRepBuilderAPI_MakeFace(keep(wire.Wire()),true)).Face());
  function polygon(coords) {
    const wire = keep(new oc.BRepBuilderAPI_MakeWire()), points = coords.map(point);
    points.forEach((p,i)=>edge(wire,p,points[(i+1)%points.length]));
    return face(wire);
  }
  const extrude = (f,dir)=>shape(new oc.BRepPrimAPI_MakePrism(f,keep(new oc.gp_Vec(...dir)),false,true));
  function list(shapes) {
    const items = keep(new oc.NCollection_List_TopoDS_Shape());
    for (const item of shapes) keep(items.Append(item));
    return items;
  }
  function combine(builder,body,tools) {
    keep(builder);
    builder.SetArguments(list([body]));
    builder.SetTools(list(tools));
    builder.SetToFillHistory(false);
    builder.Build(keep(new oc.Message_ProgressRange()));
    if (!builder.IsDone()) throw new Error('construction');
    if(divisions===1) builder.SimplifyResult(true,true,1e-7);
    checkMemory(oc);
    return keep(builder.Shape());
  }
  const ops = {
    localEnds,
    translate(body,x){
      const tr=keep(new oc.gp_Trsf());
      tr.SetTranslation(keep(new oc.gp_Vec(x,0,0)));
      return shape(new oc.BRepBuilderAPI_Transform(body,tr,true,false));
    },
    box:(start,size)=>shape(new oc.BRepPrimAPI_MakeBox(point(start),...size)),
    cylinder(start,axis,r,h) {
      // Keep the stop's seam away from the crown and the trimming extrema.
      // Moving it by 120° only changes the cylinder parametrization.
      const axes = keep(entry.role==='stop'
        ? new oc.gp_Ax2(point(start),direction(axis),direction([Math.sqrt(3)/2,0,-.5]))
        : new oc.gp_Ax2(point(start),direction(axis)));
      return shape(new oc.BRepPrimAPI_MakeCylinder(axes,r,h));
    },
    prism:(coords,dir)=>extrude(polygon(coords),dir),
    endTool(path,origin,sign,flank,mirror=1) {
      const wire = keep(new oc.BRepBuilderAPI_MakeWire());
      const at = (u,v)=>point(flank?[origin+sign*u,flank*v,-11]:[origin+sign*u,-12,mirror*v]);
      const normal = direction(flank?[0,0,-sign*flank]:[0,sign*mirror,0]);
      // Rotate the seam out of the trimming interval, including the
      // elliptical boundaries where a side blend meets a sloping flank.
      const shift = 2*Math.PI/3, a = -sign*Math.sin(shift), b = Math.cos(shift);
      const radial = direction(flank?[a,flank*b,0]:[a,0,mirror*b]);
      let prev = at(...path.at(-1));
      for (const p of path) {
        if (p.r) {
          const axes = keep(new oc.gp_Ax2(at(p.u,p.v),normal,radial));
          const circle=keep(new oc.gp_Circ(axes,p.r));
          const n=p.b===Math.PI/2?divisions:1;
          const dt=(p.b-p.a)/n;
          for(let i=0;i<n;i++) edge(wire,circle,p.a+shift+i*dt,p.a+shift+(i+1)*dt);
          prev = at(p.u+p.r*Math.sin(p.b),p.v+p.r*Math.cos(p.b));
        } else {
          const next = at(...p);
          edge(wire,prev,next);
          prev = next;
        }
      }
      return extrude(face(wire),flank?[0,0,62]:[0,24,0]);
    },
    cone(x,y,z,r,outer,h) {
      // Revolve an annulus overlapping the bore, away from the singular apex.
      const f = polygon([[x+r/2,y,z],[x+r,y,z],[x+outer,y,z+h],[x+r/2,y,z+h]]);
      const axis = keep(new oc.gp_Ax1(point([x,y,z]),direction([0,0,1])));
      return shape(new oc.BRepPrimAPI_MakeRevol(f,axis,false));
    },
    slot(x,y,z,r,travel,a,h) {
      const wire = keep(new oc.BRepBuilderAPI_MakeWire());
      const c = Math.cos(a), s = Math.sin(a);
      const at = (u,v)=>point([x+u*c-v*s,y+u*s+v*c,z]);
      const arc = u=>keep(new oc.gp_Circ(keep(new oc.gp_Ax2(at(u,0),
        direction([0,0,1]),direction([c,s,0]))),r));
      const d = travel/2, q = Math.PI/2;
      edge(wire,at(-d,-r),at(d,-r));
      edge(wire,arc(d),-q,q);
      edge(wire,at(d,r),at(-d,r));
      edge(wire,arc(-d),q,3*q);
      return extrude(face(wire),[0,0,h]);
    },
    fuse:(body,tools)=>combine(new oc.BRepAlgoAPI_Fuse(),body,tools),
    cut:(body,tools)=>combine(new oc.BRepAlgoAPI_Cut(),body,tools),
  };
  try {
    const result = construct(ops,resolved,entry);
    const check = keep(new oc.BRepCheck_Analyzer(result,true,false,true));
    const types = oc.TopAbs_ShapeEnum;
    const solids = keep(new oc.TopExp_Explorer(result,types.TopAbs_SOLID,types.TopAbs_SHAPE));
    if (!check.IsValid() || !solids.More()) throw new Error('invalid');
    const solid = keep(solids.Current());
    solids.Next();
    if (solids.More()) throw new Error('inventory');
    checkDimensions(oc,solid,keep,stepTarget(resolved,entry));
    const writer = keep(new oc.STEPControl_Writer());
    // Explicit OCCT confusion precision for the elliptic trim curves on
    // rounded ends. A coarser auto value can corrupt pcurves on reimport.
    const smooth = entry.id==='rail' && (resolved.spec.left.smooth || resolved.spec.right.smooth);
    const mode = oc.STEPControl_StepModelType.STEPControl_ManifoldSolidBrep;
    const ok = oc.IFSelect_ReturnStatus.IFSelect_RetDone;
    if (smooth) writer.SetTolerance(1e-7);
    try {
      if (writer.Transfer(solid,mode,true,keep(new oc.Message_ProgressRange()))!==ok ||
          writer.Write(path)!==ok) throw new Error('writer');
    } finally {
      // The setting survives destruction of this writer in the same WASM instance.
      if (smooth) writer.UnsetTolerance();
    }
    checkMemory(oc);
    if (oc.FS.stat(path).size>limits.stl) throw new Error('capacity');
    const bytes = oc.FS.readFile(path);
    const text = new TextDecoder().decode(bytes);
    if (!text.startsWith('ISO-10303-21;') || !text.trimEnd().endsWith('END-ISO-10303-21;') ||
        !text.includes('SI_UNIT(.MILLI.,.METRE.)') || text.split('MANIFOLD_SOLID_BREP(').length!==2 ||
        text.split('CLOSED_SHELL(').length!==2 || text.includes('FACETED_BREP(')) throw new Error('writer');
    // A valid in-memory solid can acquire invalid trim curves when the
    // translator writes intersecting cylindrical faces. Validate the actual
    // transfer, including its position and volume, before offering the file.
    if (smooth && [resolved.spec.left,resolved.spec.right].some(end=>end.smooth && end.kind==='free')) {
      const reader=keep(new oc.STEPControl_Reader());
      if (reader.ReadFile(path)!==ok || reader.TransferRoots(keep(new oc.Message_ProgressRange()))!==1)
        throw new Error('writer');
      const imported=keep(reader.OneShape());
      if (imported.IsNull() || imported.ShapeType()!==types.TopAbs_SOLID ||
          !keep(new oc.BRepCheck_Analyzer(imported,true,false,true)).IsValid()) throw new Error('trim');
      checkDimensions(oc,imported,keep,stepTarget(resolved,entry));
      checkMemory(oc);
    }
    return bytes;
  } finally {
    if (oc.FS.readdir('/').includes('part.step')) oc.FS.unlink(path);
    for (const obj of owned.reverse()) obj.delete();
  }
}
