"""Optional nonlocking fronts and caddies. Run with a destination for plain CAD."""
from pathlib import Path
import sys, math, json
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'base' / 'Source'))
from index42 import CONFIG, T, panel, frame, rail, dovetail, xz, poly, faceup, box
from plates import allparts, orient, mesh, make3, layouts, block

HERE = Path(__file__).resolve().parent

def label(width, x, z):
    return panel(48 if width == 220 else 26, 12, -1, .6, 1.5, x, z)

def scoop(width, top, bottom, depth):
    # Tangent arcs ease the opening into both the rim and the bottom of the grip.
    half = width / 2
    lip = 3.4
    radius = min(half-lip-2, (top-bottom-lip)*.85)
    left = [(-half, top+4)]
    for i in range(17):
        a = math.pi*(16-i)/32
        left.append((-half+lip*math.cos(a), top-lip+lip*math.sin(a)))
    for i in range(19):
        a = math.pi*(1+i/36)
        left.append((-half+lip+radius+radius*math.cos(a),bottom+radius+radius*math.sin(a)))
    return xz(poly(left + [(-x,z) for x,z in left[::-1]], -depth, 1))

def face(p,h,style):
    obj = panel(p-2, h-1.6, 0, 4, 5.75, 0, h/2, .62, .55)
    for x in (-rail(p), rail(p)):
        boss = panel(14.6,h-6.6,3.5,14.9,1.15,x,(4.6+h-2)/2,hi=.5)
        obj += boss-dovetail(x,True,h)
    if style == 'Scoop':
        obj -= scoop(56 if p==220 else 38,h-.8,h-20,6)
    else:
        w,d = (60,20) if p==220 else (36,18)
        obj -= panel(w,d,-1,6,d/2-.05,0,h/2)
    return obj-label(p,-78 if p==220 else -36.4,h/2)

def caddy(p):
    return frame(p,34,'tray')-scoop(90 if p==220 else 54,34,20,12)-label(p,0,10.8)

def generate(dest):
    original = allparts()
    old = layouts()
    parts = {}
    plates = {}
    for name,p,h in CONFIG:
        plates[name+'_OpenA'] = [t for t in old[name+'_A'] if t[0] in (name+'_Frame',name+'_Bin','Key')]
        if p == 220 and h != 44:
            plates[name+'_OpenB'] = [(name+'_Bin',128,128,0)]
        for style in ('Scoop','Slot'):
            n = name+'_'+style
            parts[n] = face(p,h,style)
            if p == 220 and h == 44:
                plates[n] = [(name+'_Bin',128,103,0),(n,128,224,0)]
                plates[name+'_Only'+style] = [(n,128,128,0)]
            else:
                plates[n] = [(n,128,128,0)]
    for prefix,p in [('W',220),('S',110)]:
        n = prefix+'_Caddy'
        parts[n] = caddy(p)
        plates[n] = [(n,128,113,0),('Key',108,228,0),('Key',128,228,0)]
    plain = dest/'plain'
    stl = dest/'STL'
    for folder in (plain,stl):
        folder.mkdir(parents=True,exist_ok=True)
    lib = {key:orient(key,val) for key,val in original.items()}
    for n,obj in parts.items():
        lib[n] = block(obj if n.endswith('Caddy') else faceup(obj))
        tri = mesh(lib[n])
        assert tri.area_faces.min() > 1e-7, (n,tri.area_faces.min())
        tri.export(stl/(n+'.stl'))
    for n,layout in plates.items():
        make3(plain/(n+'.3mf'),layout,lib)
    (HERE/'layouts.json').write_text(json.dumps(plates,indent=2)+'\n')
    print(len(parts),'new parts,',len(plates),'plates')

if __name__ == '__main__':
    generate(Path(sys.argv[1]))
