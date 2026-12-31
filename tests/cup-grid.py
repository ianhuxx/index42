"""Check every legal 42 mm grid position and every pair of disjoint cups.

Run with Python and the dependencies listed in base/Source/README.txt.
The optional pencil cup sits outside a left-shifted grid in wide drawers.
"""
from itertools import combinations
import json
import math
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'base' / 'Source'))
from index42 import CONFIG, BINS, T, box, drawer, binpart
from plates import pencil

PITCH = 42
Z = 6.2
Y = 104.2
CUPS = {template: binpart(*template) for template in BINS}


def check(module, pitch, height, with_pencil=False):
    cols = 4 if pitch == 220 else 2
    shell = drawer(pitch, height)
    walls = shell ^ box(-150, 150, 0, 200, Z + .01, height)
    placed, table = [], []
    if with_pencil:
        assert cols == 4
        pen = T(pencil(), 84.4, Y, Z)
        pen_gap = walls.min_gap(pen, 100)
        pen_overlap = abs((pen ^ shell).volume())
        pen_rim = height - 1.6 - pen.bounding_box()[5]
        assert pen_overlap < 1e-5 and pen_rim > 6 and pen_gap > .38, module
        table.append((pen_gap, pen_overlap, pen_rim))
        pen_distances = []
    for (w, d, h), shape in CUPS.items():
        if h > height - 8 or w > cols:
            continue
        for j in range(5 - d):
            for i in range(cols + 1 - w):
                x = (i + (w - cols) / 2) * PITCH - (13 if with_pencil else 0)
                y = Y + (2 - j - d / 2) * PITCH
                cup = T(shape, x, y, Z)
                bounds = cup.bounding_box()
                assert abs(bounds[2] - Z) < 1e-6
                wall_gap = walls.min_gap(cup, 100)
                overlap = abs((cup ^ shell).volume())
                rim = height - 1.6 - bounds[5]
                assert overlap < 1e-5 and rim > 6 and wall_gap > .38, (module, i, j, w, d, h)
                if with_pencil:
                    distance = pen.min_gap(cup, 250)
                    assert distance > .89, (module, i, j, w, d, h, distance)
                    pen_distances.append(distance)
                tiles = {(a, b) for a in range(i, i+w) for b in range(j, j+d)}
                placed.append((tiles, bounds))
                table.append((wall_gap, overlap, rim))
    # Each bounding box encloses its entire solid. Positive separation of these
    # boxes guarantees at least this much clearance between the corresponding cups.
    gaps = []
    for (ta, a), (tb, b) in combinations(placed, 2):
        if ta.isdisjoint(tb):
            gap = math.hypot(*(max(0, a[k]-b[k+3], b[k]-a[k+3]) for k in (0, 1)))
            assert gap >= .59999, (module, ta, tb)
            gaps.append(gap)
    result = dict(module=module, columns=cols, rows=4, placements=len(placed),
                disjoint_pairs=len(gaps), minimum_cup_gap_lower_bound_mm=round(min(gaps), 4),
                minimum_wall_gap_mm=round(min(a for a, b, c in table), 4),
                maximum_drawer_interference_mm3=round(max(b for a, b, c in table), 7),
                minimum_rim_clearance_mm=round(min(c for a, b, c in table), 4))


    if with_pencil:
        result.update(pencil_pairs=len(pen_distances), minimum_pencil_to_cup_gap_mm=round(min(pen_distances), 4),
                      minimum_pencil_wall_gap_mm=round(pen_gap, 4))
    return result


if __name__ == '__main__':
    report = dict(grid_pitch_mm=PITCH, grid_center_xyz_mm=[0, Y, Z],
                  coordinates='i from left, j from rear, zero-based. CAD x=(i+(w-cols)/2)*42, y=104.2+(2-j-d/2)*42. No rotation.',
                  scope='Nominal CAD geometry only. All legal 42 mm grid cups.',
                  results=[check(*entry) for entry in CONFIG],
                  with_pencil=dict(grid_shift_x_mm=-13, pencil_center_xyz_mm=[84.4, Y, Z],
                                   results=[check(*entry, with_pencil=True) for entry in CONFIG if entry[1] == 220]))
    text = json.dumps(report, indent=2)
    print(text)
    Path(__file__).with_suffix('.json').write_text(text + '\n')
