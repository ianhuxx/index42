from index42 import *
from collections import defaultdict
from xml.sax.saxutils import quoteattr
import itertools
def sample(s):
 a=box(-150,150,-20,52,-1,100)
 b=box(-150,150,165.8,210,-1,100)
 return (s^a)+T(s^b,y=-114)
def pencil():
 return rr(25.6,167.4,0,30,4.6,lo=.68,hi=.45)-rr(22.8,164.6,1.6,32,3.2)-T(cyl(10,-86,-81),z=35)
def block(s):
 x0,y0,z0,x1,y1,z1=s.bounding_box()
 return T(s,-(x0+x1)/2,-(y0+y1)/2,-z0)
def orient(n,s):
 suffix=n.split('_')[-1]
 if suffix in ('Face','Dial'):s=faceup(s)
 if suffix in ('Cam','Key','TwinKey'):s=front(s)
 if suffix in ('Fin','FinPlus'):s=s.rotate((0,90,0))
 return block(s)
def mesh(s):
 mo=s.to_mesh64()
 t=trimesh.Trimesh(vertices=np.round(mo.vert_properties[:,:3],5),faces=mo.tri_verts,process=False)
 assert t.is_volume and t.body_count==1
 return t
def make3(path,layout,lib):
 start='<?xml version="1.0" encoding="UTF-8"?>\n'
 xml=[start+'<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>']
 items=[]
 for idx,(part,x,y,r) in enumerate(layout,1):
  me=mesh(lib[part].rotate((0,0,r)))
  assert me.bounds[0,0]+x>5 and me.bounds[0,1]+y>5 and me.bounds[1,0]+x<251 and me.bounds[1,1]+y<251,(path,part,me.bounds)
  xml.append(f'<object id="{idx}" name={quoteattr(part)} type="model"><mesh><vertices>')
  xml.extend('<vertex x="%.5f" y="%.5f" z="%.5f"/>'%tuple(v) for v in me.vertices)
  xml.append('</vertices><triangles>')
  xml.extend('<triangle v1="%d" v2="%d" v3="%d"/>'%tuple(t) for t in me.faces)
  xml.append('</triangles></mesh></object>')
  items.append(f'<item objectid="{idx}" transform="1 0 0 0 1 0 0 0 1 {x} {y} 0"/>')
 xml+=['</resources><build>']+items+['</build></model>']
 with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as f:
  f.writestr('[Content_Types].xml',start+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
  f.writestr('_rels/.rels',start+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
  f.writestr('3D/3dmodel.model',''.join(xml))
def allparts():
 d=stock()
 d['Cup_Pencil']=pencil()
 for a,b in [('Test_Frame','S44_Frame'),('Test_Bin','S44_Bin'),('Test_Tray','S_Tray')]:d[a]=sample(d[b])
 d['Trial_Face']=d['S44_Face']^box(-24,46,-5,16,0,45)
 d['Trial_Slide']=d['S44_Bin']^box(24,46,4,26,0,45)
 d['Trial_Lower']=(d['S44_Frame']^box(41,60,170,200,33,46))
 d['Trial_Upper']=(d['S_Tray']^box(41,60,170,200,0,11))
 d['Trial_Pin']=d['S44_Frame']^box(41,60,25,51,39,49)
 d['Trial_Hole']=d['S_Tray']^box(41,60,25,51,0,6)
 return d
def layouts():
 l={}
 def plate(name,*items):l[name]=[tuple(i)+(0,)*(4-len(i)) for i in items]
 plate('00_Fit',('Trial_Face',105,99),('Trial_Slide',160,98),('S44_Cam',82,146),('Dial',118,147),('Fin',88,176),('FinPlus',131,176),('Key',150,146),('Trial_Lower',190,100),('Trial_Upper',211,100),('Trial_Pin',191,142),('Trial_Hole',211,142))
 plate('01_Mini',('Test_Frame',68,59),('Test_Bin',187,59),('Test_Tray',68,149),('S44_Face',186,132),('S44_Cam',143,187),('Dial',185,187),('Fin',177,221),('FinPlus',216,221),('Key',223,177),('Key',223,201))
 # W44 + two S44 + W88 showcase. One frame & one bin per wide drawer.
 for n,p,h in CONFIG:
  if p==220:
   plate(n+'_A', (n+'_Frame',128,108),(n+'_Cam',43,226,90),('Dial',93,226),('Key',131,226),('Key',151,226))
   if h==44:
    plate(n+'_B',(n+'_Bin',128,103),(n+'_Face',128,224),('Fin',238,99,90),('FinPlus',238,154,90))
   else:
    plate(n+'_B',(n+'_Bin',128,128),('Fin',238,99,90),('FinPlus',238,154,90))
    plate(n+'_C',(n+'_Face',128,128))
  else:
   plate(n+'_A',(n+'_Frame',70,108),(n+'_Bin',186,108),(n+'_Cam',65,226,90),('Dial',120,226),('Key',157,226),('Key',177,226))
   plate(n+'_B',(n+'_Face',128,128),('Fin',103,173),('FinPlus',151,173))
 for a in ['W_Tray','S_Tray','W_Chest','S_Chest']:
  plate(a,(a,128,113),('Key',108,228),('Key',128,228),('TwinKey',155,228))
 plate('Cup_Mix',('Cup_1x4_30',42,127),('Cup_2x2_30',113,83),('Cup_1x2_30',89,172),('Cup_1x1_30',135,150),('Cup_1x1_30',135,197),('Cup_1x4_30',181,127),('Cup_Pencil',221,127))
 plate('Cup_Split',('Cup_2x4_30',81,128),('Cup_2x2_30',172,83),('Cup_2x2_30',172,173))
 plate('Cup_Deep',('Cup_2x4_50',81,128),('Cup_2x2_50',172,83),('Cup_2x2_50',172,173))
 plate('Cup_Wide',('Cup_4x2_50',128,83),('Cup_4x2_50',128,173))
 plate('Keys',*[('Key',80+16*i,100+23*j) for i in range(7) for j in range(2)],*[('TwinKey',86+26*i,146) for i in range(4)])
 return l
if __name__=='__main__':
 p=Path('plain');p.mkdir(exist_ok=True)
 st=Path('stl');st.mkdir(exist_ok=True)
 parts=allparts(); lib={n:orient(n,s) for n,s in parts.items()}
 for n,s in lib.items():
  t=mesh(s); t.export(st/(n+'.stl'))
  if t.area_faces.min()<1e-7: print('check area',n,t.area_faces.min())
 for name,layout in layouts().items():make3(p/(name+'.3mf'),layout,lib)
 Path('layouts.json').write_text(json.dumps(layouts(),indent=2))
