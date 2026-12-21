"""Independent test of tool direction, location and depth in synthetic STL."""
from pathlib import Path
import math
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from check_rail import intersections, surface, require


def near(value, expected):
    np.testing.assert_allclose(value, expected, rtol=0, atol=.0001)


root = Path("artifacts/p1-6/controls")
for name in ("upper", "lower"):
    _, mesh, tri, _ = surface(root / (name+".stl"), 0)
    near(mesh.bounds, [[10, -20, -6], [50, 20, 2]])
    # 128-gons, plus the 2 mm straight section of the 45 degree oblong.
    expected = 12800 - 6*2 - 5*4 - 64*math.sin(math.pi/64)*(3+1.25**2*4)
    require(abs(mesh.volume-expected)<.001, "net volume")
    for x, y, depth in [(33,-5,2), (39,-5,3), (33,1,4)]:
        near(intersections(tri, 2, x, y), [-6,2-depth] if name=="upper" else [-6+depth,2])
    z = 1 if name=="upper" else -5
    near(intersections(tri, 0, -5, z), [10,32,34,38,40,50])
    near(intersections(tri, 1, z, 39), [-20,-6,-4,20])
    # Check longitudinal vs transverse support at equal radial distance.
    for sign in (-1, 1):
        for direction, r, depth in [(1,2.24,4), (1,2.26,0), (-1,1.24,4), (-1,1.26,0)]:
            v = r*sign/math.sqrt(2)
            near(intersections(tri, 2, 33+v,1+direction*v),
                 [-6,2-depth] if name=="upper" else [-6+depth,2])
    print(name,len(tri),mesh.volume,abs(mesh.volume-expected))
