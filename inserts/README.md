# INDEX 42 · Drawer, chest and tray inserts

Choose one complete insert per host. The dimensions below describe the insert, including its floor. All geometry uses millimetres. A design sits in a larger host by gravity. No screws, magnets or glue are required.

| Code | Host | Insert W × D | Available heights |
|---|---|---|---|
| S | S44 or S64 drawer | 83.6 × 169.2 | 30, 50 |
| W | W44, W64 or W88 drawer | 193.6 × 169.2 | 30, 50, 74 |
| SC | S chest | 89 × 179.4 | 56 |
| WC | W chest | 199 × 179.4 | 56 |
| ST | S top tray | 89 × 179.4 | 10 |
| WT | W top tray | 199 × 179.4 | 10 |

A 44 mm layer accepts 30 mm inserts. A 64 mm layer accepts 30 or 50 mm. W88 also accepts 74 mm. Keep objects below the drawer rim, including cable plugs and folded straps.

## Six families

- **Grid** offers equal bins for sorting small parts.
- **Lanes** leaves long uninterrupted channels.
- **Mixed** combines different widths or depths.
- **Studio** groups small accessory wells with longer or wider spaces.
- **Flex** has a rigid shell and three lift-out blades. Turn the scooped edges up. Slide each blade into one of seven matching pairs of tracks. The drawing shows tracks 2, 4 and 6 counting from one end. Additional blades use the same STL. Keep the long edges parallel as you insert or remove them.
- **Lattice** separates a drawer with thin, interlocking strips. Stand the NS strips front to back, slots facing up. Press the EW strips down into the NS strips, slots facing down. Transfer the assembled lattice to the host. This design has an open bottom and small gaps at the edges. Use a fixed insert for beads and tiny hardware.

The 2.0 mm blades pass through 2.7 mm slots. The 0.7 mm total design clearance allows for extrusion and first-layer variation. Scrape off any burrs before assembly. Stop if the part bends or binds.

## Printing

Download every numbered 3MF for the chosen insert. It contains all copies at the intended orientations. In Bambu Studio select **Open as project**, then check machine, nozzle, filament and plate before slicing. The checked configuration is a Bambu Lab A1, 0.4 mm nozzle, generic PETG, textured PEI, 0.20 mm layers, three walls, 15% gyroid, supports and brim disabled. The downloaded projects have no pre-sliced machine code.

For other slicers, print the STL files in millimetres. Match each quantity in the catalog. Tray openings face up and separate blades lie flat on their broad sides. Use 100% scale. One STL represents one part even if the project contains several copies.

## Catalog fields and checks

- Each catalog entry contains one complete layout. The `qty` array corresponds one-to-one with `stl`. Print every file in `plates` once for a complete kit.
- `rects` are nominal clear bounding rectangles in top view. Coordinates start at the back left, with X to the right and Y toward the front. The rectangles omit corner radii, finger recesses and blade slots. Lattice edges are open. Do not infer that a square-cornered object will fit up to the exact nominal dimensions.
- `fits.json` reports overlaps and clearances for installed assemblies against the original host geometry. The smallest compatible drawer of each height was tested. `slices.json` contains Bambu Studio estimates and SHA-256 digests by plate. Estimates do not include handling or failed prints.
- Run `python3 inserts/audit.py` from the repository to check download integrity, profile settings, STL-to-3MF triangle correspondence, metadata and quantities. It reads local geometry first, then the website packs if local files are absent.
- To regenerate plain geometry in a clean folder, install the dependencies listed in `base/Source/README.txt` and run `python3 inserts/generate.py --out build`. The generator imports the core designs and writes STL, generic 3MF, a catalog without estimates and a fit report. Profiles and estimated times are applied separately. Run `python3 base/Source/verify_plates.py build/3mf -o report.json` for independent mesh, placement and layer checks.

All checks are digital. Print a trial part before committing to a tall or dense insert. No physical test of surface finish, tolerance, strength or durability has been conducted.
