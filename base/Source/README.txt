INDEX 42  /  millimetres
Python 3.13. Tested with manifold3d 3.5.4, numpy 2.5.3, trimesh 5.1.0, scipy 1.18.1 and shapely 2.1.2.
Run inside a writable copy of Source. Regenerating in this folder leaves the A1 project files intact.

python3 plates.py
python3 verify_motion.py . -o motion.json
python3 verify_plates.py plain -o meshes.json
python3 cups.py

index42.py contains the solid definitions. The shared coordinates use X for width, Y toward the rear, Z up. The layer base is z = 0 and the front panel plane is y = 0. The camera-ready geometry of each printed part is transformed to its bed orientation by plates.py. Cup tests refer to positions inside assembled drawers. plates.py outputs generic 3MF geometry and the oriented STL library. Bambu settings are embedded in the supplied A1 projects separately.

Bambu Studio 02.09.02.62 sliced the source plates with A1 0.4 / 0.20mm Standard / Generic PETG / textured PEI / 3 walls / 15% gyroid / brim off / support off. It then reloaded and re-sliced each packaged project using its embedded profile. The packaged project and source resources and item placements were compared directly. Slice time, mass, settings, layer count, triangle totals and object counts were checked. A matching tool path byte sequence is not an acceptance condition. Symmetric islands may be printed in different orders. The headless loader logged profile-directory lookups for *_full and nozzle map generation. Effective settings matched, with no per-plate warning. Estimates exclude handling and failed prints.

verify_motion.py checks discrete positions. It accepts contact and allows numerical overlap of at most 0.0001 cubic millimetres. The press-fit alternative FinPlus is excluded from the free-motion sweeps. verify_plates.py includes numerical triangle-pair screening, projected spacing and a midpoint layer survey. The tests do not measure actual PETG deformation or toughness. Rerun after edits and validate every physical interface.
