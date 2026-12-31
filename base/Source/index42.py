"""INDEX 42 | millimetres. Z up, +Y towards rear, front face y=0. Python 3.13, manifold3d, numpy, trimesh."""
import manifold3d as md
import numpy as np, math, trimesh,json,zipfile,sys
from pathlib import Path
from functools import lru_cache
M,C=md.Manifold,md.CrossSection
def U(*items):return M.batch_boolean(list(items),md.OpType.Add)
def T(s,x=0,y=0,z=0):return s.translate((x,y,z))
def box(x0,x1,y0,y1,z0,z1):return T(M.cube((x1-x0,y1-y0,z1-z0)),x0,y0,z0)
def poly(points,lo,hi):return T(C([points]).extrude(hi-lo),z=lo)
def xz(s):return s.rotate((90,0,0))
def yz(s):return s.transform(((0,0,1,0),(1,0,0,0),(0,1,0,0)))
def faceup(s):return s.rotate((90,0,0))
def front(s):return s.rotate((-90,0,0))
def ring(w,d,r,x=0,y=0,n=9):
 return [(x+sx*(w*.5-r)+r*math.cos(t),y+sy*(d*.5-r)+r*math.sin(t)) for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for t in np.linspace(i*math.pi/2,(i+1)*math.pi/2,n+1)]
def rr(w,d,z0,z1,r,x=0,y=0,lo=0,hi=0,n=9):
 assert r>max(lo,hi) and 2*r<min(w,d)+.0001
 if not (lo or hi):return poly(ring(w,d,r,x,y,n),z0,z1)
 return M.hull_points([(a,b,z) for z,e in [(z0,lo),(z0+lo,0),(z1-hi,0),(z1,hi)] for a,b in ring(w-2*e,d-2*e,r-e,x,y,n)])
def panel(w,h,y0,y1,r,x,z,lo=0,hi=0):return front(rr(w,h,y0,y1,r,x,-z,lo,hi))
def cyl(r,y0,y1):return front(T(M.cylinder(y1-y0,r,r,96),z=y0))
def centers(p):return [0] if p==110 else [-55,55]
def sides(p):return [-p/2+5.3,p/2-5.3]
def pegs(p):return sorted(set(sides(p)+([ -5.3,5.3] if p==220 else [])))
def A(p,h):return h/2 if p==220 else min(29,h/2)
def rail(p):return 37.2 if p==110 else 81
def seam(x,h,socket=False,head=True):
 # profile in XZ, flared waist, 45 degree printable returns
 if socket:
  a,b,c,d,e,f,g=1.85,3.38,1.12,2.65,5.15,6.83,1.70
  y0,y1=177.4,200
 else:
  a,b,c,d,e,f,g=1.42,2.97,1.31,2.86,4.95,6.40,1.52
  y0,y1=178.3,196.38
 half=[(a,0),(a,c),(b,d),(b,e),(g,f)]
 side=[(u,-v) for u,v in half[1:][::-1]]+half
 outline=side+[(-u,v) for u,v in reversed(side)]
 s=T(xz(poly(outline,-y1,-y0)),x,0,h)
 if not socket and head:
  s+=panel(9,15.6,196.18,198.8,2.2,x,h,0,.45)
 return s
def crown_cut(p):
 return U(*[rr(5.4,15.2,-1,3.05,1.6,x,y) for x in pegs(p) for y in [38,145]],*[seam(x,0,True) for x in sides(p)])
def posts(p,h):
 return U(*[rr(4.4,14,h-.35,h+2.55,1.45,x,y,hi=.72) for x in sides(p) for y in [38,145]])
def sidecut(p,h):
 out=[]
 # relief is only 1.15 deep. Chamfered shoulders at both edges.
 for sign in (-1,1):
  out.append(T(yz(rr(131,h-16,-1.15,2,5,95,h*.5,.98)),p/2-.3).scale((sign,1,1)))
 return U(*out)
@lru_cache(None)
def frame(p,h,style='drawer'):
 w=p-.6
 if style=='drawer':
  s=rr(w,190.6,0,h,5.8,0,100.7,.65,.65) - rr(p-19,201.8,3.6,h+2,3.6,0,90.9)
  s-=box(-24,24,8.95,15.32,-1,4.3)
  s+=rr(50,3.6,3.2,3.76,1.4,0,7.15,hi=.14)
  for x in [p/2-16,16-p/2]+([0] if p==220 else []):
   y=17.2 if x==0 else 5.7
   s+=rr(7.6,192.2-y,3.34,4.2,2.1,x,(192.2+y)/2,hi=.32)
  s+=posts(p,h)
  s-=sidecut(p,h)
 elif style in ['tray','box']:
  s=rr(w,196,0,h,6.4,0,98,.65,.7)
  # solid perimeter at sockets with a recessed, easy-to-clean tray
  s-=rr(w-18.4,181.4,3.8,h+1,6.4,0,97.4)
  if style=='box':
   s+=posts(p,h)
   s-=sidecut(p,h)
   s-=panel(37 if p==110 else 48,7.6,-1,.65,3.78,0,h/2)
 return s-crown_cut(p)-U(*[seam(x,h,True) for x in sides(p)] if style!='tray' else [M()])
def dovetail(x,groove,h):
 if groove:
  p=[(-6.0,5.35),(6.,5.35),(6.,8.24),(3.37,11.12),(3.37,16),(-3.37,16),(-3.37,11.12),(-6,8.24)]
  return T(poly(p,2,h-5),x)
 p=[(-5.55,5.8),(5.55,5.8),(5.55,8.04),(2.93,10.91),(2.93,17.7),(-2.93,17.7),(-2.93,10.91),(-5.55,8.04)]
 return T(poly(p,4.2,h-5),x)
@lru_cache(None)
def drawer(p,h):
 w=p-20.4
 s=rr(w,175.2,4.2,h-1.6,5.2,0,104.2,.44,.48)
 s-=rr(w-4,171.2,6.2,h+1,3.2,0,104.2)
 return U(s,*[dovetail(x,False,h) for x in (-rail(p),rail(p))])
@lru_cache(None)
def face(p,h):
 z=A(p,h)
 s=panel(p-2.0,h-1.6,0,4.0,5.75,0,h/2,.62,.55)
 for x in (-rail(p),rail(p)):
  pocket=panel(14.6,h-6.6,3.5,14.9,1.15,x,(4.6+h-2)/2,0,.5)
  s+=pocket-dovetail(x,True,h)
 # socket, circular register, two orientation marks and a paper label recess
 s-=T(cyl(8.17,-1,5),z=z)
 s-=(T(cyl(18.28,-1,.38),z=z)-T(cyl(17.26,-2,1),z=z))
 s-=panel(3.8,1.45,-1,.58,.71,21.8,z)
 s-=T(cyl(.88,-1,.58),0,0,z-19.65)
 s-=panel(25 if p==110 else 46,7.6,-1,.6,3.78,-36.4 if p==110 else -78,z)
 return s
@lru_cache(None)
def rotor(z):
 # tail points down in the locked position. Rotor printed with this surface on the bed.
 cam=U(cyl(10.5,10,14.2),panel(11.8,z+1,10,14.2,4.25,0,(1.-z+2.)/2))
 a=U(cam,cyl(9.6,4.36,10.7),cyl(7.8,-.38,4.6),panel(10.6,10.6,-14.5,-.2,1.1,0,0,.5))
 a-=box(-2.2,2.2,-11,-4.56,-8,8)
 return a
def dial():
 return front(M.revolve(C([[(0,-4.2),(16,-4.2),(16.65,-3.55),(16.65,-.86),(16.17,-.38),(0,-.38)]]),104))-panel(11.16,11.16,-6,0,.94,0,0)
def blade(b=0):
 # Thicker top acts as a stop. The root has a shallow taper to accommodate PETG.
 pts=[(-4.70,15.6),(-4.70,-14.65),(-5.55,-15.42),(-9.65,-15.42),(-10.54,-14.45),(-10.79-b,-5.3),(-10.955-b,5.3),(-13.8,5.3),(-13.8,14.2),(-12.4,15.6)]
 return yz(poly(pts[::-1],-1.88,1.88))
def twinkey():
 return U(seam(-5.3,0),seam(5.3,0),panel(13,8,196.33,198.8,1.6,0,0,0,.4))
def binpart(a,b,h):
 w,d=a*42-.6,b*42-.6
 s=rr(w,d,0,h,4.5,0,0,.68,.45)
 s-=rr(w-2.8,d-2.8,1.6,h+2,3.1)
 # A thumb scoop on the open front edge
 s-=T(cyl(13,-d/2-1,3-d/2),z=h+7.8)
 return s
def stock():
 parts={}
 for name,p,h in CONFIG:
  parts[name+'_Frame']=frame(p,h)
  parts[name+'_Bin']=drawer(p,h)
  parts[name+'_Face']=face(p,h)
  parts[name+'_Cam']=rotor(A(p,h))
 for i,p in [('W',220),('S',110)]:
  parts[i+'_Tray']=frame(p,16,'tray')
  parts[i+'_Chest']=frame(p,64,'box')
 parts.update(Dial=dial(),Fin=blade(),FinPlus=blade(.22),Key=seam(0,0),TwinKey=twinkey())
 for a,b,h in BINS:parts['Cup_%dx%d_%d'%(a,b,h)]=binpart(a,b,h)
 return parts
CONFIG=[('W44',220,44),('S44',110,44),('W64',220,64),('S64',110,64),('W88',220,88)]
BINS=[(1,1,30),(1,2,30),(1,4,30),(2,2,30),(2,4,30),(2,2,50),(2,4,50),(4,2,50)]
if __name__=='__main__':
 for n,s in stock().items():print(n, s.status(),len(s.decompose()),s.num_tri(),round(s.volume()/1000,2),np.round(s.bounding_box(),2))
