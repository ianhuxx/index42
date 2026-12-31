"""INDEX 42 inserts. Outputs plain geometry, never executable printer instructions.
Run python generate.py --out build. Supply --source if the core model is not in ../base/Source.
All quantities in mm. Part origins are bottom center, +Y toward the back.
"""
from pathlib import Path
import argparse
import itertools
import json
import sys
from collections import Counter
import numpy as np
import trimesh
import manifold3d as md

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, default=Path(__file__).resolve().parent.parent/'base'/'Source')
parser.add_argument('--out', type=Path, default=Path('build'))
args=parser.parse_args()
sys.path.insert(0,str(args.source.resolve()))
from index42 import rr, U, box, T, drawer, frame
from plates import mesh, block, make3
root=args.out
for d in ('stl','3mf'):
    (root/d).mkdir(exist_ok=True,parents=True)

catalog=[]
checks=[]
# Nominal finished design is inset by 1 mm on all four sides.
sizes=[
    ('W',30), ('S',30), ('W',50), ('S',50), ('W',74),
    ('W_Chest',56), ('S_Chest',56), ('W_Tray',10), ('S_Tray',10)
]
def rounded(v):
    return round(float(v),3)
def world(m):
    return T(m,0,host_y,host_z)
def export(code,family,zh,en,rects,pieces,installed,note,note_en,extra=None):
    # pieces is a list of unique, bed-oriented models, names and their multiplicities.
    eid=f'{prefix}-{code}'
    coords=[[rounded(v) for v in rec] for rec in rects]
    assert all(r[2]>8 and r[3]>8 for r in coords),eid
    for x,y,u,v in coords:
        assert x>=0 and y>=0 and x+u<=w+.01 and y+v<=d+.01
    for a,b in itertools.combinations(coords,2):
        assert a[0]+a[2] <= b[0]+.01 or a[1]+a[3] <= b[1]+.01 or b[0]+b[2] <= a[0]+.01 or b[1]+b[3] <= a[1]+.01
    interference=max([abs((world(item)^host).volume()) for item in installed]+[abs((a^b).volume()) for a,b in itertools.combinations(installed,2)])
    assert interference<1.e-4,(eid,interference)
    sides=min(world(item).min_gap(host_walls,2.) for item in installed)
    assert sides>.98,(eid,sides)
    assert min(item.bounding_box()[2] for item in installed)>=-1e-4
    top=max(item.bounding_box()[5] for item in installed)
    assert top<=h+1e-5 and host_room-top>1
    model={};files=[];qty=[];all_parts=[]
    for suffix,m,count in pieces:
        name=eid+suffix
        s=block(m)
        t=mesh(s)
        assert t.is_volume and t.body_count==1 and t.area_faces.min()>1e-8,(eid,suffix)
        model[name]=s
        pathname='stl/'+name+'.stl'
        t.export(root/pathname)
        t=trimesh.load(root/pathname,process=True)
        assert t.is_volume and t.body_count==1 and t.area_faces.min()>1e-8,(eid,suffix)
        qty.append(count)
        files.append(pathname)
        all_parts.extend([(name,t.extents[0],t.extents[1])]*count)
    assert sum(qty)==len(installed)
    assert abs(sum(s.volume() for s in installed)-sum(s.volume()*k for s,k in zip(model.values(),qty)))<.0001
    # Group strips in horizontal rows, with 6mm between parts and minimum 8mm margin.
    sheets=[];rows=[];row=[];rw=rh=sheet_h=0.
    def flushsheet():
        nonlocal rows,sheet_h
        if rows:sheets.append((rows,sheet_h))
        rows=[];sheet_h=0.
    def flushrow():
        nonlocal row,rw,rh,sheet_h
        if not row:return
        if sheet_h+rh+(6 if rows else 0)>240:flushsheet()
        sheet_h+=rh+(6 if rows else 0)
        rows.append((row,rw,rh));row=[];rw=rh=0.
    for name,x,y in all_parts:
        if rw+x+(6 if row else 0)>240:flushrow()
        rw+=x+(6 if row else 0);rh=max(rh,y);row.append((name,x))
    flushrow();flushsheet()
    plates=[]
    for k,(rows,sh) in enumerate(sheets,1):
        posy=128-sh/2;layout=[]
        for row,rw,rh in rows:
            posx=128-rw/2
            for name,wx in row:
                layout.append((name,rounded(posx+wx/2),rounded(posy+rh/2),0));posx+=wx+6
            posy+=rh+6
        path='3mf/'+eid+(f'-{k}' if len(sheets)>1 else '')+'.3mf'
        make3(root/path,layout,model)
        plates.append(path)
    out=dict(id=eid,name=zh,en=en,family=family,target=target,height=h,width=w,depth=d,count=len(coords),
             stl=files,qty=qty,plates=plates,grams=None,seconds=None,rects=coords,notes=note,notesEn=note_en)
    if extra:out.update(extra)
    catalog.append(out)
    checks.append(dict(id=eid,host=host_id,parts=sum(qty),side_clearance=rounded(sides),rim_clearance=rounded(host_room-top),overlap_mm3=round(interference,8)))
    print(eid,len(plates),'plate(s)', flush=True)

def grid(c,r):
    return [(i/c,j/r,1/c,1/r) for i in range(c) for j in range(r)]
def slices(axis,tracks):
    # tracks gives weights and number of cells across each track, or custom cell weights
    pos=0.; result=[]
    denom=sum(k for k,q in tracks)
    for k,q in tracks:
        end=pos+k/denom
        weights=[1]*q if isinstance(q,int) else q
        u=0.
        for f in weights:
            v=u+f/sum(weights)
            result.append((pos,u,end-pos,v-u) if axis=='col' else (u,pos,v-u,end-pos))
            u=v
        pos=end
    return result
def fixed(code,family,zh,en,pattern,note,note_en):
    # A constant floor and wall thickness. Vertical radii are concentric at the four outer corners.
    wall=1.4
    rects=[];cutters=[]
    for x,y,u,v in pattern:
        x0=wall+x*(w-wall);y0=wall+y*(d-wall);cw=u*(w-wall)-wall;cd=v*(d-wall)-wall
        inner=radius-wall if (x<.0001 or x+u>.9999) and (y<.0001 or y+v>.9999) else 2.6
        cutters.append(rr(cw,cd,1.4,h+1,inner,x0+cw/2-w/2,d/2-y0-cd/2,n=5))
        rects.append((x0,y0,cw,cd))
    insert=outer-U(*cutters)
    export(code,family,zh,en,rects,[('',insert,1)],[insert],note,note_en)
def rigid_series():
    plans=[(2,2),(2,3),(2,4),(3,3),(3,4)]
    if wide:plans+=[(4,3),(4,4),(5,4),(6,5)]
    elif h<=30:plans+=[(3,5)]
    if h>50:plans=[(c,r) for c,r in plans if min(w/c,d/r)>31.]
    for c,r in plans:
        fixed(f'grid-{c}x{r}','grid',f'{c} 列 × {r} 排',f'{c} × {r} grid',grid(c,r),
              '等分小件盒，适合按规格或用途分组。','Equal wells for sorting parts by size or use.')
    for c,r in ([(1,2),(1,3),(1,5),(2,1),(3,1)]+([(4,1),(6,1)] if wide else [])):
        direction='横' if c==1 else '纵'
        english='rows' if c==1 else 'lanes'
        fixed(f'lanes-{c}x{r}','lanes',f'{c*r} 条{direction}槽',f'{c*r} long {english}',grid(c,r),
              '长槽适合笔、短线及工具，先核对净尺寸。','Long channels for pens, short leads or tools. Check the clear dimensions first.')
    patterns=[
       ('field','mixed','一大三小','One plus three','col',[(3,1),(2,3)],'一侧留给主件，另一侧放附件。','Keep a main item with three smaller accessories.'),
       ('steps','mixed','宽窄分区','Stepped bays','row',[(2,1),(1,2),(1,3)],'三种尺寸，手边小件放在前排。','Three sizes. Keep small items in the front row.'),
       ('rail','studio','笔槽与配件','Pen and tools','col',[(1,1),(3,[2,1,1])],'窄长槽搭配一大两小三个口袋。','A pen lane beside one large and two medium wells.'),
       ('patch','studio','线材与转接头','Patch leads','row',[(3,2),(1,4)],'双线仓与四个前排小格。','Two cable bays with four adapter wells at the front.'),
       ('photo','studio','相机配件','Camera kit','row',[(2,[2,1]),(1,3),(1,1)],'短带、读卡器和小配件各有位置。','A strap lane, accessory wells and two main compartments.'),
       ('duo','mixed','左右错层','Offset pair','col',[(1,[2,1]),(1,[1,2])],'错开放置两大两小四件物品。','Two large and two small wells, mirrored across the middle.'),
       ('desk','studio','随身物件','Daily carry','row',[(1,1),(3,[2,1]),(1,2)],'钥匙、零钱、耳机等随身小物。','Split keys, earphones and small carry items.'),
       ('tools','studio','工具与配件','Tool roll','col',[(1,1),(1,1),(1,4)],'双长槽和四格小件区。','Two full-length channels beside four parts wells.')]
    if wide:
        patterns+=[
           ('fader','studio','旋钮与线头','Mixer parts','col',[(2,1),(3,2),(2,4),(2,4)],'两列小件、两个中格和一条长槽。','Two columns of small hardware, two medium bays and a full lane.'),
           ('bench','mixed','长槽与六格','Bench set','row',[(1,1),(2,3),(2,3)],'后侧长槽加两排三格。','A full-width rear channel and six large compartments.'),
           ('sort','mixed','分类工位','Sorting bench','col',[(2,2),(1,3),(1,4),(1,5)],'从大到小，依次分成四列。','Four columns of progressively smaller wells.'),
           ('bridge','studio','双侧长仓','Twin rails','col',[(1,1),(2,3),(2,3),(1,1)],'长条物件放外侧，六个中格放配件。','Two slim side channels surround six accessory wells.')]
    for code,family,zh,en,axis,tracks,note,note_en in patterns:
        if h>50 and (code=='patch' and not wide or code=='sort'):continue
        fixed(code,family,zh,en,slices(axis,tracks),note,note_en)
def flex(longitudinal=False):
    # Start from a rounded tray, thicken two opposite sides, then cut matching vertical tracks.
    # A pair of closed end walls stops the dividers from slipping out horizontally.
    a,b=(d,w) if longitudinal else (w,d)
    names=('flex-cols','纵向可调','Adjustable columns') if longitudinal else ('flex-rows','横向可调','Adjustable rows')
    wall=4.8
    wall_end=1.4
    floor=1.4
    gap=2.7
    rail_thickness=1.6
    useful_a=a-2*wall
    cut_a=a-2*rail_thickness
    slot_coords=[b*(j/8-.5) for j in range(1,8)]
    div_len=cut_a-1.2
    div_h=h-floor-.6
    solid=rr(a,b,0,h,radius,lo=.42,hi=.3,n=7)-rr(useful_a,b-2*wall_end,floor,h+1,radius-1.4,n=6)
    for v in slot_coords:
        solid-=box(-cut_a/2,cut_a/2,v-gap/2,v+gap/2,floor,h+1)
    # Dividers print broad side down. Thumb recess stays at the top.
    blade=rr(div_len,div_h,0,2.,1.35,lo=.22,hi=.22)
    notch_r=min(13.,div_h*.70)
    blade-=T(md.Manifold.cylinder(4,notch_r,notch_r,48),0,div_h/2+notch_r*.53,-1)
    if longitudinal:solid=solid.rotate((0,0,-90))
    def placed(y,dz=0):
        s=T(blade.rotate((90,0,0)),0,y+1,floor+div_h/2+dz)
        return s.rotate((0,0,-90)) if longitudinal else s
    clash=max(abs((placed(y,step)^solid).volume()) for y in slot_coords for step in [0,.4,div_h*.5,div_h-.5])
    assert clash<1e-4,(names,clash)
    installed=[solid]+[placed(y) for y in slot_coords[1::2]]
    rects=[]
    for j in range(4):
        u=j*b/4+(1.4 if j==0 else 1.)
        span=(j+1)*b/4-(1.4 if j==3 else 1.)-u
        rects.append((u,wall,span,useful_a) if longitudinal else (wall,u,useful_a,span))
    meta=dict(slots=[rounded(v+b/2) for v in slot_coords],slotAxis='x' if longitudinal else 'y',dividers=3,
              trackWidth=gap,bladeThickness=2.0,trackTestMM3=round(clash,8))
    export(names[0],'flex',names[1],names[2],rects,[('-tray',solid,1),('-blade',blade,3)],installed,
           '沿七对槽位从上方插入隔板。随盘含三片，示例用第 2、4、6 对槽，缺口朝上。',
           'Drop the three supplied dividers into any of seven paired tracks, scoop up. The preview uses tracks 2, 4 and 6.',meta)

def lattice(cols,rows):
    # Two families of floorless half-laps. The two crossing blades sit on the floor together.
    # A 0.60 mm vertical relief at each crossing keeps the edges from bottoming out early.
    gap=2.7
    stations_x=[w*(i/cols-.5) for i in range(1,cols)]
    stations_y=[d*(i/rows-.5) for i in range(1,rows)]
    lengthwise=rr(d,h,0,2.,1.2,lo=.22,hi=.22)
    across=rr(w,h,0,2.,1.2,lo=.22,hi=.22)
    for y in stations_y:
        lengthwise-=box(y-gap/2,y+gap/2,-.30,h,-1,3)
    for x in stations_x:
        across-=box(x-gap/2,x+gap/2,-h,.30,-1,3)
    def stand(strip):
        return T(strip.rotate((90,0,0)),0,1,h/2)
    longs=[T(stand(lengthwise).rotate((0,0,90)),x,0,0) for x in stations_x]
    shorts=[T(stand(across),0,y,0) for y in stations_y]
    clash=max(abs((a^T(b,z=step)).volume()) for a in longs for b in shorts for step in [0,.1,h/4,h/2,h-.5])
    assert clash<1e-4
    rects=[]
    for i in range(cols):
        x0=i*w/cols+(1. if i else 0.);x1=(i+1)*w/cols-(1. if i<cols-1 else 0.)
        for j in range(rows):
            y0=j*d/rows+(1. if j else 0.);y1=(j+1)*d/rows-(1. if j<rows-1 else 0.)
            rects.append((x0,y0,x1-x0,y1-y0))
    export(f'cross-{cols}x{rows}','lattice',f'插片网格 {cols} × {rows}',f'Slotted lattice {cols} × {rows}',rects,
           [('-ns',lengthwise,cols-1),('-ew',across,rows-1)],longs+shorts,
           '无底插片。先沿前后放置 NS 片，槽向上。再将 EW 片槽向下压入。边缘有缝，勿装细小零件。',
           'Floorless. Stand NS blades front to back, slots up. Drop EW blades into them, slots down. Edge gaps can let tiny parts through.',
           dict(assemblyTestMM3=round(clash,8),slotWidth=gap,bladeThickness=2.,columns=cols,rows=rows))
for target,h in sizes:
    wide=target.startswith('W')
    p=220 if wide else 110
    if '_' in target:
        shallow=target.endswith('Tray')
        host=frame(p,16 if shallow else 64,'tray' if shallow else 'box')
        host_id=target
        prefix=target[0]+('T' if shallow else 'C')+str(h)
        w,d,radius,host_y,host_z,host_room=p-21.,179.4,7.2,97.4,3.8,12.2 if shallow else 60.2
    else:
        H={30:44,50:64,74:88}[h]
        host=drawer(p,H);host_id=target+str(H)+'_Bin'
        prefix=target+str(h)
        w,d,radius,host_y,host_z,host_room=p-26.4,169.2,4.6,104.2,6.2,H-7.8
    w=round(w,1)
    host_walls=host^box(-160,160,-1,220,host_z+.5,100)
    outer=rr(w,d,0,h,radius,lo=.42,hi=.3,n=7)
    rigid_series()
    flex()
    flex(True)
    lattice(2,2)
    lattice(2,3)
    if h<74:lattice(3 if wide else 2,4)
assert len(set(item['id'] for item in catalog))==len(catalog)
(root/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+'\n')
(root/'fits.json').write_text(json.dumps(checks,separators=(',',':'))+'\n')
print(len(catalog),'designs',sum(len(k['plates']) for k in catalog),'plates',Counter(k['family'] for k in catalog))
