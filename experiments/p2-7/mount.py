from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys
import json
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts'))
from check_rail import surface,intersections
from check_step import inspect,contacts,close,require,normalized

out=Path('artifacts/p2-7/mount')
parts=json.loads((out/'parts.json').read_text())
solids={}
for ref in parts:
    name=ref['id']
    _,mesh,tri,_=surface(out/(name+'.stl'),0 if name=='rail' else 1)
    close(mesh.bounds.flatten(),ref['box'])
    require(abs(mesh.volume/ref['volume']-1)<.001,name)
    if name!='rail':
        y=18.9992*(-1 if name=='clamp_a' else 1)
        for x in [-14.9987,14.9987]:
            close(intersections(tri,2,x,y),[-5.4,7.6])
            close(intersections(tri,2,x+3,y),[-5.4,12.6])
    solids[name],_=inspect(out/(name+'.step'),ref)
print(contacts(solids))
for engine in sys.argv[1:]:
    for ext in ('stl','step'):
        with ZipFile(out/engine/(ext+'.zip')) as z:
            require(z.testzip() is None,engine)
            require(z.namelist()==['picatinny_'+r['id']+'_mm.'+ext for r in parts],engine)
            for ref,path in zip(parts,z.namelist()):
                expected=(out/(ref['id']+'.'+ext)).read_bytes()
                actual=z.read(path)
                if ext=='stl':
                    require(actual==expected,path)
                else:
                    with TemporaryDirectory() as temp:
                        p=Path(temp)/path
                        p.write_bytes(actual)
                        inspect(p,ref)
                    require(normalized(actual)==normalized(expected),path)
    print(engine,'STL and STEP verified')
