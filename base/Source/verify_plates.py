#!/usr/bin/env python3
"""Check flattened, millimetre 3MF plate files independently of CAD source and slicer.

Requires NumPy, trimesh, SciPy, Shapely >=2, manifold3d. Every build-item
transform is applied before any check. Results refer to 256 mm square A1 bed.
Mesh intersection screening uses numerical SAT, not an exact arithmetic proof.
Each section is sampled at the nominal layer midpoint. Unconnected islands and
growth beyond a 4 mm reach from the previous section require inspection. Such
growth may be an unsupported cantilever >4 mm or a bridge >8 mm. This is not a
prediction of nozzle path, sag, material, stiffness or print success.
"""
import argparse, sys, traceback, json, hashlib, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from itertools import combinations
import numpy as np
import shapely as sh
import trimesh as tm
import manifold3d as mf

def parse_plate(p):
    with zipfile.ZipFile(p) as f:
        member=next(t for t in f.namelist() if t.lower()=='3d/3dmodel.model')
        root=ET.fromstring(f.read(member))
    if root.get('unit','millimeter')!='millimeter': raise ValueError('Model units not mm')
    models={}
    for obj in root.findall('./{*}resources/{*}object'):
        v=np.array([[a.attrib[t] for t in ('x','y','z')] for a in obj.findall('./{*}mesh/{*}vertices/{*}vertex')],dtype=np.float64)
        f=np.array([[a.attrib[t] for t in ('v1','v2','v3')] for a in obj.findall('./{*}mesh/{*}triangles/{*}triangle')],dtype=np.int64)
        models[obj.attrib['id']]=(obj.get('name','Part '+obj.attrib['id']),v,f)
    for i,item in enumerate(root.findall('./{*}build/{*}item'),1):
        obj_id=item.attrib['objectid']
        name,v,f=models[obj_id]
        if not len(f) or not len(v): raise ValueError('Non-flat, unreferenced or empty 3MF mesh '+name)
        if f.min()<0 or f.max()>=len(v): raise ValueError('Out-of-range vertex index '+name)
        t=np.fromstring(item.get('transform','1 0 0 0 1 0 0 0 1 0 0 0'),sep=' ').reshape(4,3)
        w=v@t[:3]+t[3]
        if not np.all(np.isfinite(w)): raise ValueError('Invalid coordinate '+name)
        yield f'{i} {name}',w,f

def axes_intersect(a,b,shared):
    """Separating axis test for two packs of triangle pairs.

    Adjacent triangles should share an edge or vertex, but never overlap.
    Shrink adjacent triangles by 1e-6 about their own centroids to leave a
    numerical gap along legal contacts. Independent facets may not touch.
    """
    a=a.copy(); b=b.copy()
    for t in (a,b):
        q=t[shared]
        t[shared]=q+1e-6*(q.mean(1,keepdims=True)-q)
    center=a[:,0:1].copy()
    a-=center; b-=center
    ae=np.roll(a,-1,axis=1)-a; be=np.roll(b,-1,axis=1)-b
    an=np.cross(ae[:,0],ae[:,1]); bn=np.cross(be[:,0],be[:,1])
    def normalize(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-30)
    an,bn=normalize(an),normalize(bn)
    ae,be=normalize(ae),normalize(be)
    axes=np.concatenate([an[:,None],bn[:,None],
                         np.cross(ae[:,:,None],be[:,None,:]).reshape(len(a),9,3),
                         np.cross(an[:,None],ae),np.cross(bn[:,None],be)],axis=1)
    axes=normalize(axes)
    sa=axes @ a.swapaxes(1,2); sb=axes @ b.swapaxes(1,2)
    # Tiny positive threshold for generic contacts, strict separation for adjacencies.
    tol=np.where(shared,0,1e-10)[:,None]
    gap=np.maximum(sa.min(axis=2)-sb.max(axis=2),sb.min(axis=2)-sa.max(axis=2))
    return np.all(gap<=tol,axis=1)

def intersection_screen(v,f):
    tris=v[f]
    low=tris.min(axis=1); high=tris.max(axis=1)
    # Index AABBs using the two broadest Cartesian directions of the mesh.
    x,y,z=np.argsort(np.ptp(v,axis=0))[::-1]
    geom=sh.box(low[:,x],low[:,y],high[:,x],high[:,y])
    tree=sh.STRtree(geom)
    results=[]; candidate_count=0
    for a in range(0,len(f),512):
        i,j=tree.query(geom[a:a+512]); i+=a
        select=(i<j)&(low[i,z]<=high[j,z])&(high[i,z]>=low[j,z])
        i=i[select];j=j[select];candidate_count+=len(i)
        for k in range(0,len(i),4096):
            p,q=i[k:k+4096],j[k:k+4096]
            shared=(f[p,:,None]==f[q,None,:]).any(axis=(1,2))
            hit=axes_intersect(tris[p],tris[q],shared)
            if np.any(hit):
                results.extend(np.stack([p[hit],q[hit]],axis=1).tolist())
    return {'tested_pairs':candidate_count,'suspect_count':len(results),'first_pairs':results[:12]}

def supported(m,h=.2):
    zmax=m.bounding_box()[5]; n=int(np.ceil((zmax-1e-7)/h))
    prev=None; events=[]; islands=[]; bed=None
    for k in range(n):
        z=min((k+.5)*h,zmax-1e-6)
        cur=m.slice(z)
        if prev is None:
            bed=cur.area()
        else:
            growth=cur-prev.offset(.235,circular_segments=20)
            if growth.area()>.005:
                for comp in cur.decompose():
                    if comp.area()>.03 and (comp^prev).area()<.0001:
                        islands.append(dict(z_mm=round(z,3),area_mm2=round(comp.area(),4),bounds_mm=np.round(comp.bounds(),3).tolist()))
                exceed=cur-prev.offset(4.0,circular_segments=64)
                if exceed.area()>.01:
                    low,high=4.,12.
                    for _ in range(7):
                        mid=(low+high)/2
                        if (cur-prev.offset(mid,circular_segments=64)).area()>.01: low=mid
                        else: high=mid
                    events.append(dict(z_mm=round(z,3),reach_mm_capped_12=round(high,3),area_beyond_4mm_mm2=round(exceed.area(),4),bounds_mm=np.round(exceed.bounds(),3).tolist()))
        prev=cur
    return dict(layers=n,first_midsection_area_mm2=round(bed,3) if bed is not None else 0,bridge_flags=len(events),first_bridge_flags=events[:10],islands=len(islands),first_islands=islands[:10])

def inspect_mesh(v,f,m,h):
    t=tm.Trimesh(vertices=v,faces=f,process=False)
    bad=[]; notes=[]
    min_area=t.area_faces.min()
    check=dict(vertices=len(v),triangles=len(f),volume_mm3=round(float(t.volume),4),
               watertight=bool(t.is_watertight),consistent_winding=bool(t.is_winding_consistent),
               components=int(tm.graph.connected_components(t.face_adjacency,nodes=np.arange(len(f)),engine='scipy').__len__()),
               min_triangle_area_mm2=float(min_area),
               duplicate_faces=int(len(f)-np.count_nonzero(t.unique_faces())),
               degenerate_faces=int(np.count_nonzero(t.area_faces<=1e-11)),
               manifold_status=m.status().name)
    if not check['watertight']:bad.append('open or non-manifold edges')
    if not check['consistent_winding']:bad.append('winding')
    if check['volume_mm3']<=0:bad.append('nonpositive volume')
    if check['components']!=1:bad.append('not one face-connected shell')
    if check['duplicate_faces']:bad.append('duplicate faces')
    if check['degenerate_faces']:bad.append('degenerate faces')
    if m.is_empty() or m.status()!=mf.Error.NoError:bad.append('manifold import')
    if min_area>1e-11:
        check['sat']=intersection_screen(v,f)
        if check['sat']['suspect_count']:bad.append('triangle pair overlap, inspect SAT candidates')
    if not m.is_empty() and h is not None:
        check['supports']=supported(m,h)
        if check['supports']['bridge_flags']: notes.append('review large bridge/cantilever')
        if check['supports']['islands']: notes.append('review islands')
        if check['supports']['first_midsection_area_mm2']==0:bad.append('empty first section')
    check.update(errors=bad,review=notes)
    return check

def projected_shape(m):
    loops=mf.CrossSection(m.project().to_polygons(),mf.FillRule.Positive).to_polygons()
    return sh.build_area(sh.multilinestrings([sh.linearrings(p) for p in loops if len(p)>=3]))

def plate_check(path,cache,layer=.2,bed=256.,min_margin=3.,min_gap=2.):
    parts=[];errors=[];notes=[];geometry=[];separation=[]
    for name,v,f in parse_plate(path):
        low,high=v.min(axis=0),v.max(axis=0)
        key=hashlib.sha256(np.round(v-low,10).tobytes()+f.tobytes()).hexdigest()
        xy_margin=float(min(low[0],low[1],bed-high[0],bed-high[1]))
        model=mf.Manifold(mf.Mesh64(np.ascontiguousarray(v-low),np.ascontiguousarray(f,dtype=np.uint64)))
        if key not in cache: cache[key]=inspect_mesh(v-low,f,model,layer)
        check=cache[key]
        errors.extend(name+': '+x for x in check['errors'])
        notes.extend(name+': '+x for x in check['review'])
        if abs(low[2])>.001:errors.append(name+': not on bed')
        if xy_margin<-.001 or high[2]>bed+.001:errors.append(name+': outside build volume')
        elif xy_margin<min_margin-.001:notes.append(name+': bed margin below threshold')
        parts.append(dict(name=name,bounds_mm=np.round([low,high],5).tolist(),size_mm=np.round(high-low,5).tolist(),margin_mm=round(xy_margin,4),**check))
        w=model.translate(tuple(low))
        if not model.is_empty():
            geom=projected_shape(w)
            if geom.is_empty:raise ValueError('Invalid 2D projection '+name)
            geometry.append((name,w,geom))
    if not parts: raise ValueError('No build items')
    for (na,a,pa),(nb,b,pb) in combinations(geometry,2):
        g=pa.distance(pb)
        row=dict(a=na,b=nb,plan_gap_mm=round(g,4))
        if g<.001:
            row['mesh_gap_mm']=round(a.min_gap(b,10),4)
            row['intersection_mm3']=round((a^b).volume(),6)
            if row['mesh_gap_mm']<.001:errors.append(na+' vs '+nb+': solids touch/overlap')
        if g<min_gap-.001:notes.append(na+' vs '+nb+': plan gap below threshold')
        separation.append(row)
    separation.sort(key=lambda d:d['plan_gap_mm'])
    return dict(file=path.name,ok=not errors,errors=errors,review=notes,parts=len(parts),
                min_bed_margin_mm=min(p['margin_mm'] for p in parts),max_z_mm=max(p['bounds_mm'][1][2] for p in parts),
                min_plan_gap_mm=separation[0]['plan_gap_mm'] if separation else None,closest_pairs=separation[:5],objects=parts)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('path',type=Path,help='flat 3MF or directory to scan recursively')
    p.add_argument('-o','--out',type=Path,default=Path('plate_qa.json'))
    p.add_argument('--layer',type=float,default=.2,help='layer height in mm, 0 skips section analysis')
    p.add_argument('--bed',type=float,default=256.)
    p.add_argument('--min-margin',type=float,default=3.)
    p.add_argument('--min-gap',type=float,default=2.)
    a=p.parse_args()
    files=[a.path] if a.path.is_file() else sorted(t for t in a.path.rglob('*') if t.suffix.lower()=='.3mf' and not t.name.startswith('._'))
    if not files:p.error('no 3MF input')
    results=[];cache={}
    for path in files:
        try:
            report=plate_check(path,cache,a.layer or None,a.bed,a.min_margin,a.min_gap)
            print(f"{path.name}  {'PASS' if report['ok'] else 'FAIL'}  n={report['parts']}  margin={report['min_bed_margin_mm']}  gap={report['min_plan_gap_mm']}  H={report['max_z_mm']}",flush=True)
        except Exception as e:
            traceback.print_exc()
            report=dict(file=path.name,ok=False,errors=[str(e)],review=[],objects=[])
        for item in report['errors']+report['review']:print(' ',item,flush=True)
        results.append(report)
    clean=[t for t in results if 'parts' in t]
    info=dict(plates=len(files),items=sum(t['parts'] for t in clean),unique_oriented_meshes=len(cache),
              min_margin_mm=min((t['min_bed_margin_mm'] for t in clean),default=None),max_z_mm=max((t['max_z_mm'] for t in clean),default=None),
              min_plan_gap_mm=min((t['min_plan_gap_mm'] for t in clean if t['min_plan_gap_mm'] is not None),default=None),
              errors=sum(len(t['errors']) for t in results),review=sum(len(t['review']) for t in results))
    print(json.dumps(info))
    out=dict(method=__doc__,parameters=dict(bed_mm=a.bed,layer_mm=a.layer,min_margin_mm=a.min_margin,min_gap_mm=a.min_gap),summary=info,plates=results)
    a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
    return 1 if info['errors'] else 0
if __name__=='__main__': sys.exit(main())
