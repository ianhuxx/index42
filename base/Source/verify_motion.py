#!/usr/bin/env python3
"""INDEX 42 motion checks from the unsliced design.
Run with python verify_motion.py /path/to/model/scripts -o motion.json
Numerical overlap tolerance 1e-4 mm^3. Surfaces in contact are permitted.
Free paths are sampled; a pass is not equivalent to a physical fit test.
"""
import sys, argparse
from pathlib import Path
import json, hashlib
sys.dont_write_bytecode=True
arg=argparse.ArgumentParser(description=__doc__)
arg.add_argument('path',nargs='?',type=Path,default=Path('.'))
arg.add_argument('-o','--out',default='motion.json',type=Path)
args=arg.parse_args()
sys.path.insert(0,str(args.path.resolve()))
from plates import CONFIG, allparts, A, sides, T, M, md, U, box
d=allparts()
out=dict(method=__doc__,source_sha256={f:hashlib.sha256((args.path/f).read_bytes()).hexdigest() for f in ('index42.py','plates.py')},errors=[],drawers={},joints=[],measurements=0)
eps=.0001
def vol(a,b):
 out['measurements']+=1
 cut=a^b
 if cut.status()!=md.Error.NoError:raise RuntimeError(repr(cut.status()))
 return abs(cut.volume())
def check(good,desc):
 if not good:print('!!',desc,flush=True);out['errors'].append(desc)
def path(name,distances,func):
 vals=[(func(s),s) for s in distances]
 x,s=max(vals)
 check(x<=eps,f'{name}: {x:.6g} mm3 at {s}')
 return dict(samples=len(vals),from_value=distances[0],to_value=distances[-1],max_overlap_mm3=round(x,9),worst_sample=s)
def screw(shaft,z,angle):
 return T(shaft.rotate((0,angle,0)),z=z)
def keyfit(id,lower,upper,keyset):
 # Layers at nominal seat and during vertical approach; check rear key insertion from +Y.
 seated=path(id+' vertical approach',[3.,2.5,1.5,.5,0.],lambda dz:vol(lower,T(upper,z=dz)))
 trans=path(id+' key insertion',list(range(20,-1,-2)),lambda dy:vol(lower,T(keyset,y=dy))+vol(upper,T(keyset,y=dy)))
 # Confirm each half of the key captures the matching layer when trying to separate by 1 mm.
 j1=vol(T(keyset,z=1.),lower);j2=vol(T(keyset,z=-1.),upper)
 check(j1>.05 and j2>.05,f'{id}: no key capture {j1} {j2}')
 return dict(name=id,seating_z_mm=seated,key_insertion_y_mm=trans,key_blocked_at_1mm_up_down_mm3=[round(j1,3),round(j2,3)])
def walk_drawer(n,p,h):
 ismini=n=='Mini'; base='S44' if ismini else n
 frame=d['Test_Frame' if ismini else base+'_Frame']; tray=T(d['Test_Tray' if ismini else n[0]+'_Tray'],z=h)
 face=d[base+'_Face']; tub=d['Test_Bin' if ismini else base+'_Bin']
 cam=d[base+'_Cam']; dial=d['Dial']; blade=d['Fin']; z=A(p,h)
 keys=U(*[T(d['Key'],x,-114 if ismini else 0,h) for x in sides(p)])
 st=frame+tray+keys; body=face+tub
 rot=cam+dial+blade
 def turn(a):return screw(rot,z,a)
 r={'height_mm':h,'axis_z_mm':z}
 out['drawers'][n]=r
 r['roof_joint']=keyfit(n+' + tray',frame,tray,keys)
 r['face_dovetail_fit_z_mm']=path(n+' dovetail',list(range(h,-1,-2)),lambda dz:vol(tub,T(face+turn(0),z=dz)))
 r['shaft_into_face_y_mm']=path(n+' shaft',list(range(20,-1,-1)),lambda dy:vol(face,T(cam,y=dy,z=z)))
 r['dial_on_shaft_y_mm']=path(n+' dial',list(range(-18,1)),lambda dy:vol(T(dial,y=dy,z=z),face+T(cam,z=z)))
 r['fin_through_shaft_z_mm']=path(n+' fin',list(range(22,-1,-1)),lambda dz:vol(T(blade,z=z+dz),face+T(cam+dial,z=z)))
 r['quarter_turn_deg']=path(n+' rotation',list(range(-90,91)),lambda a:vol(turn(a),st+body))
 # Nominal clockwise open orientation viewed from front, top of blade moves right.
 maxtravel=78 if ismini else 192
 moving=body+turn(90)
 r['unlocked_draw_mm']=path(n+' unlocked withdrawal',[0,.25,.5,.75]+list(range(1,maxtravel+1)),lambda dy:vol(T(moving,y=-dy),st))
 r['unlocked_reverse_draw_mm']=path(n+' alternate withdrawal',list(range(0,maxtravel+1,3)),lambda dy:vol(T(body+turn(-90),y=-dy),st))
 r['locked_draw_overlap_mm3']={str(t):round(vol(T(turn(0),y=-t),st),6) for t in (0,.5,.9,1.,1.1,1.25,1.5,2.,3.)}
 check(r['locked_draw_overlap_mm3']['1.0']<eps and r['locked_draw_overlap_mm3']['1.1']>.05,n+' lock')
 print(n,'checked',r['quarter_turn_deg']['max_overlap_mm3'],r['unlocked_draw_mm']['max_overlap_mm3'],flush=True)
def joints():
 specs={n:(d[n+'_Frame'],p,h) for n,p,h in CONFIG}
 for i,p in [('S',110),('W',220)]:
  specs[i+'_Chest']=(d[i+'_Chest'],p,64)
  specs[i+'_Tray']=(d[i+'_Tray'],p,16)
 def row(s,paired):return (T(s,x=-55)+T(s,x=55)) if paired else s
 for a,(u,p,h) in specs.items():
  if a.endswith('Tray'):continue
  for b,(v,q,k) in specs.items():
   for solo in ([True,False] if p==q==110 else [False]):
    lower=row(u,not solo and p==110)
    upper=row(T(v,z=h),not solo and q==110)
    key=[T(d['Key'],x,0,h) for x in sides(110 if solo else 220)]
    if p==q==110 and not solo:key+=[T(d['TwinKey'],z=h)]
    name=('2x' if p==110 and not solo else '')+a+' > '+('2x' if q==110 and not solo else '')+b
    out['joints'].append(keyfit(name,lower,upper,U(*key)))
  print(a,'all stack interfaces checked',flush=True)
def coupon():
 t=d['Trial_Face'];s=d['Trial_Slide'];w=d['S44_Cam']+d['Dial']+d['Fin']
 r={}
 out['coupon']=r
 r['turn_deg']=path('coupon twist',list(range(-90,91)),lambda angle:vol(screw(w,22,angle),t+s))
 r['dovetail_mm']=path('coupon slide',list(range(44,-1,-2)),lambda dz:vol(T(t,z=dz),s))
 r['peg_mm']=path('coupon peg',[3,2,1,.5,0],lambda dz:vol(d['Trial_Pin'],T(d['Trial_Hole'],z=44+dz)))
 r['bridge']=keyfit('coupon key',d['Trial_Lower'],T(d['Trial_Upper'],z=44),T(d['Key'],49.7,0,44))
 r['finplus_nominal_press_fit_mm3']=round(vol(d['FinPlus'],d['S44_Cam']),5)
 r['finplus_note']='Oversize optional fin is an intentional interference variant, not used for free sweeps.'
 print('coupon',r,flush=True)
if __name__=='__main__':
 coupon()
 for t in CONFIG+[('Mini',110,44)]:walk_drawer(*t)
 joints()
 out['ok']=not out['errors']
 print('Summary',out['ok'],len(out['joints']),out['measurements'],out['errors'],flush=True)
 args.out.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
 if not out['ok']:sys.exit(1)
