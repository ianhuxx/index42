"""INDEX 42 desk bridges and end pads. All dimensions in millimetres.

python3 extension/bridges/generate.py OUTPUT

Writes oriented STL, generic geometry-only plates and nominal fit checks.
Python dependencies match base/Source. A1 process settings and slicing
estimates are applied separately to the release plates.
"""
import argparse
import collections
import itertools
import json
from pathlib import Path
import sys
sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'base/Source'))
from plates import frame, drawer, T, U, box, rr, seam, twinkey, orient, mesh, make3

# All feet stand at z=-2.4 in assembled coordinates. Their bearing plane
# lies at z=0 and the original body rises from there with no modification.
BEARING = 2.4
OFFSET = 5.3
ROWS = (38, 145)
TOP = 3.2

def foot(pair):
    xs = (-OFFSET, OFFSET) if pair else (0,)
    plate = rr(20 if pair else 9.2, 23.6, -BEARING, 0, 2.2, lo=.4, hi=.25)
    return U(plate, *(rr(4.6, 14.4, -.25, 2.55, 1.45, x, hi=.65) for x in xs))

def tie():
    # Through slots allow the user to check that both posts are inserted.
    cap = rr(18.4, 20.4, 0, TOP, 2.3, lo=.2, hi=.3)
    for x in (-OFFSET, OFFSET):
        cap -= rr(5.2, 14.8, -1, TOP+1, 1.65, x)
    return cap

def coupons():
    # Real sections of two adjoining S44 frames at the front bridge.
    return [T(frame(110,44),x) ^ box(a,b,25,51,0,5.6)
            for x,a,b in [(-55,-15,0),(55,0,15)]]

def parts():
    left, right = coupons()
    return dict(Bridge=foot(True), EndPad=foot(False), TopTie=tie(),
                JoinLeft=left, JoinRight=right, TwinKey=twinkey(), Key=seam(0,0))

def link(count, caps=False):
    # Each printed row corresponds to a front or rear line of sockets.
    row=[('EndPad',9.2)]+[('Bridge',20)]*(count-1)+[('EndPad',9.2)]
    if caps:
        row += [('TopTie',18.4)]*(count-1)
    left=128-(sum(w for _,w in row)+8*(len(row)-1))/2
    layout=[]
    for part,width in row:
        layout.extend((part,round(left+width/2,2),y,0) for y in (112,144))
        left+=width+8
    return layout

def plates():
    return dict(
        BridgePair=[('Bridge',x,128,0) for x in (113,143)],
        EndPads=[('EndPad',x,y,0) for x in (118,138) for y in (111,145)],
        TopTies=[('TopTie',x,128,0) for x in (113,143)],
        TwinJoin=[('TwinKey',128,128,0)], RearJoin=[('Key',128,128,0)],
        JoinFit=[('JoinLeft',100,128,0),('Bridge',128,128,0),('JoinRight',156,128,0)],
        Link2=link(2), Link3=link(3), Link2Top=link(2,True), Link3Top=link(3,True))

def print_files(path, stock):
    for folder in ('STL','plain'):
        (path/folder).mkdir(parents=True,exist_ok=True)
    lib = {k:orient(k,p) for k,p in stock.items()}
    for name,p in lib.items():
        tri = mesh(p)
        if name not in ('Key','TwinKey'):
            tri.export(path/'STL'/(name+'.stl'))
        else:
            # The release uses the identical original base library files.
            ref = ROOT/'base'/'STL'/(name+'.stl')
            if ref.exists():
                assert ref.read_bytes()==tri.export(file_type='stl')
    for name,plate in plates().items():
        make3(path/'plain'/(name+'.3mf'),plate,lib)
    (path/'layouts.json').write_text(json.dumps(plates(),indent=2)+'\n')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    stock=parts()
    print_files(args.output,stock)
    from check_joins import check
    qa=check(stock)
    (args.output/'fits.json').write_text(json.dumps(qa,indent=2)+'\n')
    print(qa['summary'])

if __name__=='__main__':
    main()
