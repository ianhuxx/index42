"""Nominal fit checks for frame feet, removable top ties and rear seam keys.

Run generate.py to repeat. Shared bearing surfaces may touch. Neither friction
nor strength is inferred from these numerical tests.
"""
from functools import lru_cache
from itertools import product, combinations
from plates import frame, drawer, T, box, CONFIG

def check(stock):
    hosts={n:(p,h,'drawer') for n,p,h in CONFIG}
    for prefix,p in [('S',110),('W',220)]:
        hosts[prefix+'_Chest']=(p,64,'box')
        hosts[prefix+'_Tray']=(p,16,'tray')
    foot=stock['Bridge']
    pad=stock['EndPad']
    tie=stock['TopTie']
    keys=[stock['Key'],stock['TwinKey']]
    top=lambda n: hosts[n][2]!='tray'
    width=lambda n: hosts[n][0]
    high=lambda n: hosts[n][1]
    body=lambda n: frame(*hosts[n])
    def cut(a,b):
        val=abs((a^b).volume())
        assert val<1e-5,val
        return val
    def bearing(a,b):
        # Small penetration gives a conservative indicator of bearing area.
        v=abs((T(a,z=.001)^b).volume())/.001
        assert v>35,v
        return v
    gaps=[];bearing_areas=[];top_gaps=[];cabinet=[];key_gaps=[]
    @lru_cache(None)
    def interface(n,sgn,y,kind):
        p,h,style=hosts[n]
        host=body(n)
        x=sgn*p/2
        if kind=='TopTie':
            a=T(tie,x,y,h)
            post=host ^ box(x-12,x+12,y-12,y+12,h+.0001,h+4)
            gap=post.min_gap(a,1.0)
            assert gap>.395,(n,kind,gap)
            top_gaps.append(gap)
            bearing_areas.append(bearing(host,a))
            if style=='drawer':
                for shift in [0,-62,-120,-160]:
                    assert a.min_gap(T(drawer(p,h),y=shift),2) >=1.59
        else:
            a=T(pad,x-sgn*5.3,y) if kind=='EndPad' else T(foot,x,y)
            tenon=a^box(x-12,x+12,y-12,y+12,.0001,4)
            gap=host.min_gap(tenon,1)
            assert gap>.395,(n,kind,gap)
            gaps.append(gap)
            bearing_areas.append(bearing(a,host))
        for t in [0,.25,1.5,2.5,3.0]:
            cut(host,T(a,z=t if kind=='TopTie' else -t))
        return gap
    @lru_cache(None)
    def rear(n,sgn,upper,twin):
        x=sgn*width(n)/2
        z=0 if upper else high(n)
        a=T(keys[int(twin)],x if twin else x-sgn*5.3,0,z)
        witness=body(n)
        gap=a.min_gap(witness,1.)
        assert gap>.16,(n,upper,twin,gap)
        key_gaps.append(gap)
        for d in (0,.5,4,10,18,21):
            cut(T(a,y=d),witness)
        if hosts[n][2]=='drawer':
            cut(a,drawer(width(n),high(n)))
        return gap
    @lru_cache(None)
    def neighbours(left,right):
        g=body(left).min_gap(T(body(right),(width(left)+width(right))/2),1)
        assert .59999<=g<=.60001
        cabinet.append(g)
    def bank(row):
        # Cases sit in their original pitch grid. At each seam only the
        # directly adjacent bodies lie within reach of a connector.
        pitch=sum(width(n) for n in row)
        pieces=[]
        pos=0
        for j,n in enumerate(row):
            if j:
                neighbours(row[j-1],n)
            for sign,edge in [(-1,j==0),(1,j==len(row)-1)]:
                for y in (38,145):
                    kind='EndPad' if edge else 'Bridge'
                    interface(n,sign,y,kind)
                    if edge:
                        pieces.append(T(pad,pos+width(n)/2+sign*(width(n)/2-5.3),y))
                    elif sign==1:
                        pieces.append(T(foot,pos+width(n),y))
                    if not edge and top(n) and top(row[j+sign]) and high(row[j+sign])==high(n):
                        interface(n,sign,y,'TopTie')
                        if sign==1:
                            pieces.append(T(tie,pos+width(n),y,high(n)))
            pos+=width(n)
        for a in pieces:
            x,y,z,xx,yy,zz=a.bounding_box()
            assert x>=.3 and xx<=pitch-.3 and y>6 and yy<196 and z>=-2.40001
        for a,b in combinations(pieces,2):
            cut(a,b)
    pairs=list(product(hosts,repeat=2))
    triples=list(product(['S44','W44','S_Chest','W_Chest'],repeat=3))
    for row in pairs+triples:
        bank(row)
    for n in hosts:
        for sign in [-1,1]:
            for upper in [False,True]:
                if not upper and not top(n):
                    continue
                for twin in [False,True]:
                    rear(n,sign,upper,twin)
    for name in ['JoinLeft','JoinRight']:
        sample=stock[name]
        cut(sample,T(foot,y=38))
        bearing(T(foot,y=38),sample)
    gap=lambda arr: round(min(arr),5)
    return dict(summary=dict(two_case_rows=len(pairs),three_case_rows=len(triples),
        foot_and_cap_interfaces=interface.cache_info().currsize,
        rear_key_interfaces=rear.cache_info().currsize,
        min_case_gap_mm=gap(cabinet),min_peg_clearance_mm=gap(gaps),
        min_post_clearance_mm=gap(top_gaps),min_rear_key_clearance_mm=gap(key_gaps),
        min_estimated_contact_area_per_case_mm2=gap(bearing_areas),
        max_allowed_overlap_mm3=.00001,passed=True),
        pair_options=list(hosts),triple_options=['S44','W44','S_Chest','W_Chest'],
        sampled_vertical_offsets_mm=[0,.25,1.5,2.5,3.0],
        sampled_key_offsets_mm=[0,.5,4,10,18,21],
        limits='Digital nominal fit only. Contact surfaces use 0.001 mm penetration to estimate area. Printed strength and tolerance untested.')
