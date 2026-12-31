"""Build reproducible download packs from CAD output, plus a portable offline edition."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED,ZIP_STORED
import json,zlib,base64,argparse,re,collections,tempfile
p=argparse.ArgumentParser();p.add_argument('--offline',type=Path)
args=p.parse_args()
ROOT=Path(__file__).resolve().parents[1]
def data(f):return json.loads((ROOT/f).read_text())
def compact(o):return json.dumps(o,separators=(',',':'),ensure_ascii=False)
dest=ROOT/'packs'; dest.mkdir(exist_ok=True)
# A fresh clone stores each raw model once, inside a reproducible website pack.
# Read only known geometry paths and preserve any locally edited source files.
allowed=re.compile(r'(?:base/(?:A1|STL)|inserts/(?:3mf|stl))/[A-Za-z0-9_-]+[.](?:3mf|stl)')
for pack in sorted(dest.glob('*.zip')):
    with ZipFile(pack) as archive:
        for name in archive.namelist():
            if not allowed.fullmatch(name): raise ValueError(name)
            target=ROOT/name
            if ROOT not in target.resolve().parents: raise ValueError(name)
            if not target.exists():
                target.parent.mkdir(parents=True,exist_ok=True)
                target.write_bytes(archive.read(name))
tmp=tempfile.TemporaryDirectory(dir=ROOT)
packs=Path(tmp.name)
stats=data('base/Verification/sliced.json')
base={}
for n,ls in data('base/layouts.json').items():
    base[n]=dict(grams=stats[n]['grams'],seconds=stats[n]['seconds'],parts=dict(collections.Counter(p[0] for p in ls)))
for name,info in data('singles/stats.json').items():
    base[name]=dict(grams=info['grams'],seconds=info['seconds'],parts={name:1})
assets={};groups={}
def put(group,f):
    if f in assets:return
    if not (ROOT/f).is_file():
        raise FileNotFoundError(f)
    b=(ROOT/f).read_bytes()
    if f.endswith('.3mf'):
        with ZipFile(ROOT/f) as z:
            assert not z.testzip() and '3D/3dmodel.model' in z.namelist()
            assert not any(i.endswith('.gcode') for i in z.namelist())
            assert not any(b'/Users/' in z.read(i) for i in z.namelist())
    a=groups.setdefault(group,[])
    size=len(zlib.compress(b,7))+100+len(f)
    if not a or a[-1][0]+size>470000:a.append([0,[]])
    a[-1][0]+=size;a[-1][1].append((f,b))
    assets[f]=[]
for n,x in base.items():
    put('a1','base/A1/'+n+'.3mf')
    for k in x['parts']:put('parts','base/STL/'+k+'.stl')
for group in ['fronts','bridges']:
    ext=data('extension/'+group+'/stats.json')
    for n,x in ext.items():
        assert n not in base
        base[n]={k:x[k] for k in ['grams','seconds','parts']}
        put(group,'base/A1/'+n+'.3mf')
        for k in x['parts']:put(group+'-stl','base/STL/'+k+'.stl')
cat=data('inserts/catalog.json')
assert len({r['id'] for r in cat})==len(cat)
for r in cat:
    for path in r['stl']+r['plates']:
        put(r['target'].lower().replace('_','-')+'-'+str(r['height']),'inserts/'+path)
seven=data('singles/seven.json')
for code in seven:
    put('seven','inserts/3mf/'+code+'.3mf')
for group,array in groups.items():
    for i,(_,files) in enumerate(array):
        path=packs/(group+'-'+str(i+1).zfill(2)+'.zip')
        with ZipFile(path,'w') as z:
            for name,b in files:
                z.writestr(ZipInfo(name),b,compress_type=ZIP_DEFLATED,compresslevel=7)
        with ZipFile(path) as z:
            assert not z.testzip()
            for o in z.infolist():
                assert o.compress_type==8
                assets[o.filename]=[path.name,o.header_offset+30+len(o.filename),o.compress_size,o.CRC]
# Retrofit plates share their existing ZIP with the human-readable illustrated guide.
nested=[]
rp='inserts/retrofit/INDEX42-Cup-Dividers.zip'
with ZipFile(ROOT/rp) as z:
    folder='INDEX42-Cup-Dividers/'
    measures={x['name']:x for x in json.loads(z.read(folder+'slicing.json'))['slices']}
    for item in json.loads(z.read(folder+'fit.json')):
        ct=item['columns'];rt=item['rows'];w=item['width_mm'];d=item['depth_mm']
        plate=item['id'];sc=measures[plate]
        insert=dict(id=plate,cup=item['cup'],count=ct*rt,width=w,depth=d,height=item['height_mm'],grams=sc['grams'],seconds=sc['time_s'],
                    rects=[[x*w/ct,y*d/rt,w/ct,d/rt] for x in range(ct) for y in range(rt)],
                    stl=['nest/stl/'+x for x in item['stl']],qty=list(item['stl'].values()),plates=['nest/3mf/'+plate+'.3mf'])
        for key in insert['stl']+insert['plates']:
            o=z.getinfo(folder+key[5:])
            assert o.compress_type==ZIP_DEFLATED
            start=o.header_offset+30+len(o.filename)+len(o.extra)
            assert zlib.decompress((ROOT/rp).read_bytes()[start:start+o.compress_size],-15)==z.read(o.filename)
            assets['inserts/'+key]=['retrofit',start,o.compress_size,o.CRC]
        nested.append(insert)
out='globalThis.IXData='+compact(dict(base=base,cat=cat,files=assets,nested=nested,seven=seven))+';\n'
for path in sorted(packs.glob('*.zip')):
    output=dest/path.name
    if not output.exists() or output.read_bytes()!=path.read_bytes():
        output.write_bytes(path.read_bytes())
packs=dest
tmp.cleanup()
(ROOT/'catalog.js').write_text(out)
print(len(base),'base plates',len(cat),'insert sets',len(assets),'files in',len(list(packs.glob('*.zip'))),'archives')
if args.offline:
    html=(ROOT/'index.html').read_text()
    html=html.replace('style.css?v=3','style.css')
    bundled={name:base64.b64encode((packs/name).read_bytes()).decode() for name in sorted({v[0] for v in assets.values()}-{'retrofit'})}
    bundled['retrofit']=base64.b64encode((ROOT/rp).read_bytes()).decode()
    html=html.replace('</head>','<script>window.IXOffline='+compact(bundled)+'</script></head>')
    for css in ['font.css','style.css']:html=html.replace(f'<link rel="stylesheet" href="{css}">','<style>'+(ROOT/css).read_text()+'</style>')
    for name in re.findall(r'<script src="([\w.=?-]+)"></script>',html):
        html=html.replace(f'<script src="{name}"></script>','<script>'+(ROOT/name.split('?')[0]).read_text().replace('</script','<\\/script')+'</script>')
    media={'docs/'+p.name:'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (ROOT/'docs').glob('*.png')}
    html=html.replace('<script>window.IXOffline=', '<script>window.IXMedia='+compact(media)+';window.IXOffline=')
    html=html.replace('</body>','<!-- Figtree font\n'+(ROOT/'OFL.txt').read_text()+'-->\n</body>')
    args.offline.write_text(html)
