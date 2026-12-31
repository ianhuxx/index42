from plates import *
s=allparts()
packs={
'Mix':[(0,0,1,4),(1,0,1,1),(1,1,1,1),(2,0,1,2),(1,2,2,2),(3,0,1,4)],
'Split':[(0,0,2,4),(2,0,2,2),(2,2,2,2)],
'Deep':[(0,0,2,4),(2,0,2,2),(2,2,2,2)],
'Wide':[(0,0,4,2),(0,2,4,2)],
'Split_L':[(0,0,2,4)],'Split_R':[(0,0,2,2),(0,2,2,2)],'Deep_L':[(0,0,2,4)],'Deep_R':[(0,0,2,2),(0,2,2,2)]}
res=[]
for sub,arr in packs.items():
 ht=50 if sub.split('_')[0] in ['Deep','Wide'] else 30
 for n,p,h in CONFIG:
  if (p==110)!=('_' in sub) or h<ht+8:continue
  bits=[]
  for i,j,w,d in arr:
   x0= -97 if sub=='Mix' else (-84 if p==220 else -42)
   bits.append(T(s['Cup_%dx%d_%d'%(w,d,ht)],x0+(i+w*.5)*42,104.2+(j+d*.5-2)*42,6.2))
  if sub=='Mix': bits.append(T(s['Cup_Pencil'],84.4,104.2,6.2))
  mx=max([abs((a^b).volume()) for a,b in itertools.combinations([*bits,s[n+'_Bin']],2)])
  assert mx<1e-5,(sub,n,mx)
  sides_only=s[n+'_Bin']^box(-150,150,0,200,7,h)
  gap=min([sides_only.min_gap(t,12) for t in bits])
  assert gap>.38
  res.append(dict(module=n,kit=sub,minimum_side_mm=round(gap,3),upper_clearance_to_rim_mm=round(h-1.6-6.2-ht,2),interference_mm3=round(mx,7)))
print(res)
Path('cups.json').write_text(json.dumps(res,indent=2))
