# INTERIOR-04A-R4 — Window sills and bay ceiling

Base: INTERIOR-04A-R3 ac401df4f9a2487874fcbcdbf803832797182703.

## Sills

The original builder creates a 2.2-inch (55.88 mm) sill solid inside the masonry, with the back at exactly the interior masonry face. All 36 window groups (18 per level) had coincident wall/sill surfaces. The total coincident interior-face area was 2.4667766 m².

window-sills.js subtracts the actual existing sill boxes from the masonry mesh before rendering, wallpaper UV generation and collision construction. Dimensions and coordinates of the sills are retained. The exterior projection is unchanged. The two adjacent intersections of the three south bay sills were also resolved by removing buried side faces and retaining coincident top/bottom areas once. The bay sill union is preserved; no decorative strip, rendering bias, or material masking is used.

Independent clipping audit:
- Interior wall/sill area, before 2.4667766 m², after below 1e-8 m², 36/36.
- Residual wall mesh area inside the sill solids below 1e-8 m², 36/36.
- Adjacent bay sill overlaps 597.6 mm² each before. Top surface duplicate area after zero within numerical tolerance; union area 0.946416 m² before and after (difference <0.1 mm²).
- Original frame members and their intentional bearing contact with sill tops remain.
- 540 rays to the inner sill faces and 180 below-sill wall probes passed; maximum numerical distance error <0.001 mm.
- Twin arch (90 probes), bay arches (66), corner geometry (64), metric wallpaper UVs and both door traversals passed. Main stair ascent/descent and mobile WebGL controls passed.
- Original roof, window opening catalog, glazing, upper floor and hall finish are preserved.

## Bay ceiling — decision pending

The existing main ceiling is +3.9624 m and the inferred bay lining is +3.8349 m. The 127.5 mm fascia at X=872 in is an intentional vertical finish surface, not a measured historical gap. The bay projects past the upper-floor slab at X=896 in, leaving 1.344489 m² of inner bay area beyond the slab. The original model's bay closure and cornice are at 151 in. The five approved south bay roof planes S1–S5 fully cover that exposed inner area. Their minimum height over it is +4.055533 m, giving 93.13 mm geometric clearance above a proposed level ceiling at +3.9624 m. The current exterior cornice mesh does not intersect this inner footprint.

HABS PA-433 sheets 1, 2 and 4 establish the bay projection, upper floor extent and exterior roof/cornice, but give no interior bay ceiling section or framing depth. The precise ceiling height and the structural necessity of the drop are unresolved. A level ceiling is feasible in the virtual model if the owner approves an inferred lining and local internal removal of the earlier reconstructed cap; no roof or exterior changes are required. The lowered level remains until the owner selects a solution. New screenshot was not available among the attachments; actual geometry and earlier views were examined.

Base 39/39 files match Git blobs. Newly clipped triangles have no degenerate faces. This is a sill-correction preview while the ceiling decision is pending.
