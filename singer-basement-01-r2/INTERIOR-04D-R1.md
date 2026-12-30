# INTERIOR-04D-R1 — Dining bay interior correction

Base: INTERIOR-04D, a413a959e1c9e92da5ecc6a2f53a78b04a3c7deb. All 50 base files matched Git blobs; publication baseline 2120518a89088e68ff19a508a935d17eaaa81cd5.

## Ceiling

The main ceiling was +3962.4 mm; the reconstructed bay ceiling was +3835.4 mm (127 mm lower). The current rendered roof faces W1–W5 are taken from the accepted `attic.bin` replacements, not the superseded plane catalog. Clipping every roof triangle against the clear bay ceiling polygons gives full coverage of 1.88902848 m² and a minimum roof elevation of +4022.183 mm at the edge, i.e. 59.783 mm clearance over the level plaster plane. This is a geometric clearance for virtual interior lining, not a structural design calculation. The original drawing set has no interior bay section.

Use the accepted living-room R4.1 method: remove the two reconstructed horizontal closure triangles at +3835.4 mm (0.74322432 m²), omit the previous lower return soffit and fascia, extend only the three room-facing facet surfaces to +3962.4 mm, and continue the existing slab material on a single level nonstructural plaster lining. The roof and exterior masonry are not moved.

## Interior trim

HABS PA-433 west facade sheet 3 shows three exterior rectangular panels below the bay windows and the exterior belt. The original procedural `0/wall/trim` uses the west facets' outward-pointing normal and puts the panels on their interior side at nominal depth −0.45 in. All three are erroneous interior copies (80 triangles each, depth −1.0 to +0.1 in against a 12 in wall). Remove those 240 triangles. Clip the projecting interior portions of the three misplaced belt sections against the actual clear bay footprint (0.41618 m² removed); retain every portion outside that footprint. The three original windows, true `0/frame/trim` sills and facade geometry are preserved. No new exterior panel is added in this interior stage.

## Checks

- 75 ceiling probes including both sides of the Z=715 and Z=739 joints: level +3962.4 mm, numerical residual below 0.001 mm. Five probes of the previous fascia find no remaining obstruction. Full roof coverage and minimum 59.783 mm clearance computed separately from the rendered triangles; grid sampled clearance 82.221 mm.
- 36 probes along former interior panel/belt locations find no projecting trim. 45 facet-to-ceiling/wallpaper probes pass, 27 sill points pass without masonry overlap. 347 painted triangles retain metric UV mapping within 0.002 mm.
- Hall and bay entered/exited through normal collisions. Day and evening views checked at phone resolution; previous visible ceiling step and under-window rectangular outlines no longer appear. WebGL and mobile joystick passed in browser emulation.
- No changes to the first-floor plan, windows, existing exterior roof, preceding rooms, furniture, lighting controls or collision radius. Physical phone inspection remains pending.

Direct entry: `?dining`.
