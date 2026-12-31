"""Audit short-axis label bridges from local Bambu Studio ASCII G-code logs.

Pass a directory containing PLATE_STEM/after/plate_1.gcode for each face.
No executable printer data is included in this project.
"""
from pathlib import Path
import re
import json
import sys

HERE=Path(__file__).resolve().parent

def first_bridge(path):
    with path.open() as f:
        points=[]
        bridge=False
        for line in f:
            if line.startswith('; FEATURE:'):
                if bridge:
                    break
                bridge=line.startswith('; FEATURE: Bridge')
                continue
            if bridge:
                m=re.match(r'G1 X([0-9.]+) Y([0-9.]+) E([0-9.]+)',line)
                if m:
                    points.append(tuple(map(float,m.groups()[:2])))
    return points

def main(root):
    layout=json.loads((HERE/'layouts.json').read_text())
    results={}
    for name,d in layout.items():
        if not name.endswith(('Slot','Scoop')):
            continue
        points=first_bridge(root/name/'after'/'plate_1.gcode')
        x,y=next((i,j) for part,i,j,r in d if part==name.replace('_Only','_'))
        x-=78 if name[0]=='W' else 36.4
        width=48 if name[0]=='W' else 26
        assert all(abs(u-x)<width/2+2 and abs(v-y)<8 for u,v in points)
        strokes=[(abs(i-u),abs(j-v)) for (i,j),(u,v) in zip(points,points[1:])]
        long=[(a,b) for a,b in strokes if max(a,b)>8]
        assert len(long)>2*width and all(a<.05 and b<16 for a,b in long)
        results[name]=dict(short_axis_strokes=len(long),unsupported_span_mm=12,
                           longest_stroke_including_anchors_mm=round(max(b for a,b in long),3))
    print(results)
    (HERE/'bridges.json').write_text(json.dumps(results,indent=2)+'\n')

if __name__=='__main__':
    main(Path(sys.argv[1]))
