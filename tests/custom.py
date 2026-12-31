"""Read the custom.cjs sample directory with NumPy, trimesh and manifold3d.
Usage: python3 tests/custom.py /path/to/samples [--source /path/to/index42_source_directory]
"""
from pathlib import Path
import argparse, json, sys, zipfile
from xml.etree import ElementTree
import numpy as np
import manifold3d as md
import trimesh

arg = argparse.ArgumentParser(description=__doc__)
arg.add_argument('samples',type=Path)
arg.add_argument('--source',type=Path,help='Directory containing the optional index42.py CAD source')
args=arg.parse_args()
if args.source:
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(args.source.resolve()))
    from index42 import drawer, frame, box

def plate(filename):
    with zipfile.ZipFile(filename) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == {'[Content_Types].xml','_rels/.rels','3D/3dmodel.model'}
        model=ElementTree.fromstring(z.read('3D/3dmodel.model'))
    assert model.get('unit')=='millimeter'
    v=np.array([[float(p.get(t)) for t in 'xyz'] for p in model.findall('.//{*}vertex')])
    f=np.array([[int(p.get(k)) for k in ['v1','v2','v3']] for p in model.findall('.//{*}triangle')])
    transform=np.fromstring(model.find('.//{*}item').get('transform'),sep=' ').reshape(4,3)
    bed=v@transform[:3]+transform[3]
    assert bed[:,:2].min()>=8 and bed[:,:2].max()<=248 and bed[:,2].min()==0
    return trimesh.Trimesh(v,f,process=False)

def check(filename):
    spec=json.loads(filename.with_suffix('.json').read_text())
    label=filename.stem
    part=plate(filename)
    binary=trimesh.load(filename.with_suffix('.stl'))
    for t in [part,binary]:
        assert t.is_volume and t.euler_number==2 and t.body_count==1
        assert t.area_faces.min()>1e-8
        assert np.allclose(t.extents,[spec[k] for k in ('width','depth','height')])
    assert np.allclose(part.triangles,binary.triangles,atol=.00001)
    obj=md.Manifold(md.Mesh64(np.ascontiguousarray(part.vertices),np.ascontiguousarray(part.faces,dtype=np.uint64)))
    assert obj.status()==md.Error.NoError and len(obj.decompose())==1
    assert len(obj.slice(1).to_polygons())==1
    assert len(obj.slice(spec['height']-.1).to_polygons())==1+len(spec['rects'])
    report=f'{label}: {len(spec["rects"])} pockets, {len(part.faces)} triangles'
    if args.source:
        pitch=110 if label[0]=='S' else 220
        if label.endswith(('_Chest','_Tray')):
            h=64 if label.endswith('_Chest') else 16
            tray=frame(pitch,h,'box' if h==64 else 'tray')
            insert=obj.translate((0,97.4,3.8))
            floor=3.8
            rim=h
        else:
            h=int(label[1:])
            tray=drawer(pitch,h)
            insert=obj.translate((0,104.2,6.2))
            floor=6.2
            rim=h-1.6
        assert abs((insert ^ tray).volume())<.0001
        walls=tray ^ box(-150,150,-50,250,floor+.25,110)
        side=insert.min_gap(walls,8)
        top=rim-insert.bounding_box()[-1]
        assert side>=1 and top>=2
        report+=f', {side:.2f} mm minimum lateral clearance, {top:.2f} mm below rim'
    print(report)

samples=sorted(args.samples.glob('*.3mf'))
assert len(samples)==9
for sample in samples:check(sample)
