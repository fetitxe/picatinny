"""Independent dimensional controls for the four local P2-H coupons."""
from pathlib import Path
import sys
import hashlib
import json
from math import pi, sqrt, cos, sin, asin, atan2, acos, radians, degrees, hypot
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'scripts'))
from check_rail import surface, intersections
from check_step import (close, require, shapes, STEPControl_Reader, IFSelect_RetDone,
    Seq, TopAbs_SOLID, TopAbs_SHELL, BRep_Tool, BRepCheck_Analyzer, Bnd_Box,
    BRepBndLib, GProp_GProps, BRepGProp, TopAbs_FACE, BRepAdaptor_Surface, TopoDS,
    GeomAbs_Cylinder, GeomAbs_Plane, gp_Dir, gp_Pnt, gp_Lin,
    IntCurvesFace_ShapeIntersector, BRepAlgoAPI_Common, BRepExtrema_DistShapeShape)
from OCP.GeomAbs import GeomAbs_Sphere
from OCP.gp import gp_Ax1, gp_Trsf, gp_Vec
from OCP.BRepBuilderAPI import BRepBuilderAPI_Transform
from OCP.BRepPrimAPI import BRepPrimAPI_MakeSphere

out = Path('artifacts/p2-7/coupons')
# Budgets for the 192-segment meshes. Analytic tolerances follow P1.11.
linear, relative = .02, .001
def below(r,z):
    return pi*(r+z)**2*(2*r-z)/3

h = sqrt(10.3**2-8.5**2)
v = below(13.3,8)
cases = {
    'ball': (10,10,below(10,10),[10],0),
    'cup': (13.3,8,v-below(10.3,8),[10.3,13.3],0),
    'window': (13.3,8,v-below(10.3,h)-pi*8.5**2*(8-h),[10.3,13.3],8.5),
    'stem': (10,18,below(10,sqrt(91))+9*pi*(18-sqrt(91)),[10],3)
}

def read(name, box, volume, radii, bore):
    path = out/(name+'.step')
    reader = STEPControl_Reader()
    require(reader.ReadFile(str(path)) == IFSelect_RetDone,name)
    units = Seq()
    reader.FileUnits(units,Seq(),Seq())
    require(units.Length()==1 and units.Value(1).ToCString()=='millimetre',name)
    require(reader.NbRootsForTransfer()==reader.TransferRoots()==reader.NbShapes()==1,name)
    solid = reader.OneShape()
    require(solid.ShapeType()==TopAbs_SOLID and BRepCheck_Analyzer(solid,True,False,True).IsValid(),name)
    shell = shapes(solid,TopAbs_SHELL)
    require(len(shell)==1 and BRep_Tool.IsClosed_s(shell[0]),name)
    bounds = Bnd_Box()
    BRepBndLib.AddOptimal_s(solid,bounds,False,False)
    close(bounds.Get(),box)
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(solid,props,1e-10,True,False)
    close([props.Mass()],[volume],max(.001,volume*.00001))
    spheres, cylinders, planes = [], [], []
    for face in shapes(solid,TopAbs_FACE):
        s = BRepAdaptor_Surface(TopoDS.Face_s(face))
        if s.GetType()==GeomAbs_Sphere:
            close(s.Sphere().Location().Coord(),[0]*3)
            spheres.append(s.Sphere().Radius())
        elif s.GetType()==GeomAbs_Cylinder:
            c = s.Cylinder()
            close(c.Location().Coord()[:2],[0,0])
            close(list(map(abs,c.Axis().Direction().Coord())),[0,0,1])
            cylinders.append(c.Radius())
        else:
            require(s.GetType()==GeomAbs_Plane,name)
            planes.append(s.Plane().Location().Z())
    close(sorted(spheres),radii)
    close(cylinders,[bore] if bore else [])
    close(planes,[] if name=='ball' else [box[-1]])
    return solid,dict(name=name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                      volume=volume,box=box,radii=radii,bore=bore,error=abs(props.Mass()-volume))

def sections(name, line, tol):
    worst=0
    for z in [-9,-4,0,4,6.5,7.99,9,12,17.5]:
        if z>=cases[name][1]:
            continue
        if name in ['ball','stem']:
            r = [3 if z>10 else sqrt(100-z*z)]
        else:
            r = [sqrt(13.3**2-z*z),8.5 if name=='window' and z>h else sqrt(10.3**2-z*z)]
        expected=sorted([sign*x for x in r for sign in (-1,1)])
        for theta in [.137,1.33]:
            hits=line(z,theta)
            close(hits,expected,tol)
            worst=max(worst,max(abs(a-b) for a,b in zip(hits,expected)))
    return worst

solids, rows = {}, []
profiles={}
for name,(r,top,vol,rs,bore) in cases.items():
    box=[-r,-r,-r,r,r,top]
    solid,row=read(name,box,vol,rs,bore)
    solids[name]=solid
    ray=IntCurvesFace_ShapeIntersector()
    ray.Load(solid,1e-7)
    def step(z,t):
        ray.Perform(gp_Lin(gp_Pnt(0,0,z),gp_Dir(cos(t),sin(t),0)),-22,22)
        require(ray.IsDone(),name)
        return sorted(ray.WParameter(i+1) for i in range(ray.NbPnt()))
    row['stepSection']=sections(name,step,.0001)
    _,m,tri,_=surface(out/(name+'.stl'),0)
    close(m.bounds.flatten(),box,linear)
    row['meshRelative']=abs(m.volume/vol-1)
    require(row['meshRelative']<relative,(name,row))
    def mesh(z,t):
        a=tri.copy()
        a[:,:,0]=tri[:,:,0]*cos(t)+tri[:,:,1]*sin(t)
        a[:,:,1]=tri[:,:,1]*cos(t)-tri[:,:,0]*sin(t)
        return intersections(a,0,0,z)
    row['meshSection']=sections(name,mesh,linear)
    profiles[name]=[mesh(z,.137) for z in [0,7.99]]
    if name=='window':
        # The two concentric spheres leave 3 mm radially below the countercut.
        # The top width and distance to the untrimmed sphere are different.
        rim=(tri.reshape(-1,3))
        rim=rim[abs(rim[:,2]-8)<1e-5]
        radii=(rim[:,0]**2+rim[:,1]**2)**.5
        close([min(radii),max(radii)],[8.5,sqrt(13.3**2-64)],linear)
        close([13.3-hypot(min(radii),8)],[13.3-hypot(8.5,8)],linear)
        print('mesh at rim',min(radii),max(radii),max(radii)-min(radii))
    print(name,row,flush=True)
    rows.append(row)

for name in ['cup','window']:
    eq=profiles[name][0]
    close([eq[-1]-eq[-2],eq[-2]-profiles['ball'][0][-1]],[3,.3],linear)
    close([profiles[name][1][-1]-profiles[name][1][-2]],
          [sqrt(13.3**2-7.99**2)-(8.5 if name=='window' else sqrt(10.3**2-7.99**2))],linear)

def hit(a,b):
    common=BRepAlgoAPI_Common(a,b)
    require(common.IsDone(),'boolean')
    return bool(shapes(common.Shape(),TopAbs_SOLID))

def tilt(body,angle):
    tr=gp_Trsf()
    tr.SetRotation(gp_Ax1(gp_Pnt(0,0,0),gp_Dir(0,1,0)),radians(angle))
    return BRepBuilderAPI_Transform(body,tr,True).Shape()

def distance(a,b):
    test=BRepExtrema_DistShapeShape(a,b)
    require(test.IsDone(),'distance')
    return test.Value()

# At z=8 the most distant generator of the tilted shaft is
# 8*tan(t)+3/cos(t). It increases with z and |t| up to first contact.
for name,r in [('cup',sqrt(10.3**2-64)),('window',8.5)]:
    socket=solids[name]
    close([distance(solids['ball'],socket)],[.3])
    limit=degrees(atan2(r,8)-asin(3/hypot(r,8)))
    close([r*cos(radians(limit))-8*sin(radians(limit))],[3],1e-9)
    for sign in [-1,1]:
        for delta in [-.01,0,.01]:
            body=tilt(solids['stem'],sign*(limit+delta))
            if delta==0:
                close([distance(body,socket)],[0])
            else:
                require(hit(body,socket)==(delta>0),(name,sign,delta))
    tr=gp_Trsf()
    tr.SetTranslation(gp_Vec(0,0,8))
    require(hit(BRepBuilderAPI_Transform(solids['ball'],tr,True).Shape(),socket),'blocked entry')
    print(name,'first edge',limit)
# Moving test object R3 at 21 mm, fixed obstacle R1 at 22.5 mm and +6 degrees.
# The difference of their vectors gives the exact continuous collision interval.
obj=BRepPrimAPI_MakeSphere(gp_Pnt(0,0,21),3).Shape()
stop=tilt(BRepPrimAPI_MakeSphere(gp_Pnt(0,0,22.5),1).Shape(),6)
half=degrees(acos((21**2+22.5**2-4**2)/(2*21*22.5)))
for t in [-25,6-half-.01,6-half+.01,6,6+half-.01,6+half+.01,25]:
    require(hit(tilt(obj,t),stop)==(abs(t-6)<half),t)
    require(not hit(tilt(solids['stem'],t),solids['window']),t)
print('obstacle',6-half,6+half)
(out/'native.json').write_text(json.dumps(rows,indent=2))
