"""Geometry checks on assembled faces and open organizers. Nominal CAD only."""
from generate import HERE, CONFIG, T, box, face, caddy, frame, panel, json
from index42 import drawer, sides, seam, U


def overlap(a,b):
    return abs((a^b).volume())


def sweep(a,b,axis,positions):
    shifts=[overlap(a,T(b,**{axis:v})) for v in positions]
    assert max(shifts)<.0001, (axis,max(shifts))
    return dict(samples=len(shifts),maximum_interference_mm3=round(max(shifts),7))


def pad(obj,p,x,z):
    w=48 if p==220 else 26
    # Check the full paper rectangle and a 0.2 mm slab behind the recess.
    paper=box(x-w/2+1,x+w/2-1,0,.6,z-5,z+5)
    slab=box(x-w/2+1,x+w/2-1,.6,.8,z-5,z+5)
    assert overlap(obj,paper)<.0001 and (slab-obj).volume()<.0001
    return dict(center_xz_mm=[x,z],width_mm=w,height_mm=12,radius_mm=1.5,depth_mm=.6,paper_mm=[w-2,10])


def fit(name,p,h,style):
    obj=face(p,h,style)
    tub=drawer(p,h)
    base=frame(p,h)
    above=T(frame(p,16,'tray'),z=h)
    whole=tub+obj
    return dict(label=pad(obj,p,-78 if p==220 else -36.4,h/2),
                dovetail=sweep(tub,obj,'z',range(h,-1,-2)),
                withdrawal=sweep(base+above,whole,'y',list(range(-192,1))+[-.25,-.5,-.75]))


def cover(p):
    c=caddy(p)
    a=pad(c,p,0,10.8)
    ref=frame(p,16,'tray')
    # All material below the old tray rim is a subset of the original tray.
    # The receiving sockets have no pad cutouts.
    low=c^box(-150,150,-1,210,0,15.3)
    assert (low-ref).volume()<.0001
    assert overlap(c,box(-150,150,0,210,34,40))<.0001
    assert overlap(c,panel(20,10,-1,12,1.5,0,27))<.0001
    checks={}
    for name,pp,h in CONFIG:
        if pp!=p:continue
        body=frame(p,h)
        roof=T(c,z=h)
        keys=U(*(seam(x,h) for x in sides(p)))
        checks[name]=dict(seating=sweep(body,roof,'z',[3,2.5,1.5,.5,0]),
                          insertion=sweep(body+roof,keys,'y',range(20,-1,-2)))
        assert overlap(T(keys,z=1),body)>.05 and overlap(T(keys,z=-1),roof)>.05
    return dict(label=a,interface=checks,floor_z_mm=3.8,scoop_bottom_z_mm=20,height_mm=34)


if __name__=='__main__':
    out={}
    for name,p,h in CONFIG:
        for style in ['Scoop','Slot']:
            key=name+'_'+style
            out[key]=fit(name,p,h,style)
            print(key,flush=True)
    for n,p in [('W',220),('S',110)]:
        out[n+'_Caddy']=cover(p)
    (HERE/'fit.json').write_text(json.dumps(out,indent=2)+'\n')
