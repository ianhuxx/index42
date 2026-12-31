"""Offline integrity and mesh checks for INDEX 42 inserts.

Reads the downloadable pack members when a local model has not been extracted.
Run from any folder with Python 3.10+ and the standard library.
"""
from pathlib import Path
from collections import Counter
import hashlib
import json
import struct
import zipfile
import io
import math
from xml.etree import ElementTree as ET

ROOT=Path(__file__).resolve().parent
across={}
for path in (ROOT.parent/'packs').glob('*.zip'):
    with zipfile.ZipFile(path) as pack:
        for name in pack.namelist():
            if name.startswith('inserts/'):
                assert name[8:] not in across
                across[name[8:]]=path

def get(relative):
    disk=ROOT/relative
    if disk.is_file():
        return disk.read_bytes()
    with zipfile.ZipFile(across[relative]) as pack:
        return pack.read('inserts/'+relative)

def stl_data(stock):
    size=struct.unpack_from('<I',stock,80)[0]
    assert size>0 and size*50+84==len(stock)
    return [row[3:12] for row in struct.iter_unpack('<12fH',stock[84:])]

def run():
    catalog=json.loads((ROOT/'catalog.json').read_text())
    stats=json.loads((ROOT/'slices.json').read_text()) if (ROOT/'slices.json').exists() else None
    fit=json.loads((ROOT/'fits.json').read_text())
    shape={x['id']:x for x in fit}
    assert len(set(r['id'] for r in catalog))==len(shape)==len(catalog)
    files=set()
    total_stl=total_plates=instances=0
    for spec in catalog:
        assert spec['qty'] and len(spec['qty'])==len(spec['stl'])
        assert spec['count']==len(spec['rects'])
        fit=shape[spec['id']]
        assert fit['side_clearance']>=.98 and fit['rim_clearance']>=1
        assert fit['overlap_mm3']<=.0001
        assert sum(spec['qty'])==fit['parts']
        if spec['family']=='flex':
            assert spec['trackTestMM3']<=.0001 and len(spec['slots'])==7
        if spec['family']=='lattice':
            assert spec['assemblyTestMM3']<=.0001
        expected=Counter()
        parts={}
        for f,k in zip(spec['stl'],spec['qty']):
            assert f not in files and k>0
            files.add(f)
            p=Path(f).stem
            expected[p]=k
            parts[p]=stl_data(get(f))
            total_stl+=1
        actual=Counter()
        grams=seconds=0
        for f in spec['plates']:
            assert f not in files
            files.add(f)
            total_plates+=1
            blob=get(f)
            if stats:
                reading=stats[Path(f).stem]
                assert hashlib.sha256(blob).hexdigest()==reading['sha256'], f
                assert reading['support_s']==0 and not reading['warning']
                grams+=reading['grams'];seconds+=reading['time_s']
            with zipfile.ZipFile(io.BytesIO(blob)) as z:
                assert not z.testzip() and not any(k.endswith('.gcode') for k in z.namelist())
                tree=ET.fromstring(z.read('3D/3dmodel.model'))
                assert tree.get('unit')=='millimeter'
                if 'Metadata/project_settings.config' in z.namelist():
                    cfg=json.loads(z.read('Metadata/project_settings.config'))
                    assert cfg['printer_model']=='Bambu Lab A1' and cfg['filament_type']==['PETG']
                    assert cfg['nozzle_diameter']==['0.4'] and cfg['enable_support']=='0'
                objects=tree.findall('./{*}resources/{*}object')
                placements=tree.findall('./{*}build/{*}item')
                assert len(objects)==len(placements)
                if stats:assert len(objects)==reading['count']
                for obj,item in zip(objects,placements):
                    assert obj.get('id')==item.get('objectid')
                    m=obj.get('name')
                    actual[m]+=1
                    instances+=1
                    vs=[tuple(float(p.get(q)) for q in 'xyz') for p in obj.findall('./{*}mesh/{*}vertices/{*}vertex')]
                    fs=obj.findall('./{*}mesh/{*}triangles/{*}triangle')
                    # STL uses float32. Accept 10 nm of serialization error (0.00001 mm).
                    assert len(fs)==len(parts[m])
                    for tri,row in zip(fs,parts[m]):
                        coords=tuple(x for k in ('v1','v2','v3') for x in vs[int(tri.get(k))])
                        assert all(math.isfinite(x) and abs(x-y)<1e-5 for x,y in zip(coords,row)),(m,tri)
        assert actual==expected,(actual,expected)
        if stats:
            assert abs(spec['grams']-grams)<.005 and seconds==spec['seconds']
    print(f'Passed: {len(catalog)} kits, {total_stl} distinct STL files, {total_plates} plates, {instances} placed parts.')
if __name__=='__main__':
    run()
