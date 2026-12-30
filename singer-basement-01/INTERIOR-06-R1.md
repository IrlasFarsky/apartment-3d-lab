# INTERIOR-06-R1 — short stair-opening guard

Base: INTERIOR-06 aa8f1c1be87957aee276540c928a37eacb93aa91.

Coordinates below use the catalogue convention (X, horizontal Y, height Z), metres. The audit extracted rendered triangle coordinates (including cylinder thickness) and intersected each projected guard triangle with each relevant roof triangle. Signed vertical difference was evaluated at every clipped polygon vertex, not just at original vertices. The long members were checked using conservative enclosing boxes.

| Element | Maximum vertical penetration before | Position of maximum | Roof |
|---|---:|---|---|
| Middle post | 199.09 mm | (4.047832, 8.844453, 9.374400) | R09 |
| Short top rail | 218.73 mm | (4.049305, 8.826959, 9.394625) | R09 |

All 22 original side rail members have at least 351.87 mm vertical clearance (conservative bounds). Both original short return rails had positive clearance.

Correction: short rail center moves 25 mm onto the slab (X 4.039); the 17 mm radius posts have their full base on the slab. The connected profile uses heights 840–550 mm above the floor, retaining 840 mm at the south return and locally lowering beneath R09 and the dormer masonry. The north return attaches to the existing long-rail post at 550 mm, below the masonry. Posts are placed at each joint and at intervals of at most 180 mm, connected to the rail. The continuous collision curtain follows the same top profile and connects to the original side rails. The low zone is under a roof that blocks standing and crouched entry. This is a geometric virtual guard, not a building-code certification.

Rechecked actual 17 short-guard mesh objects including joints and returns; zero penetration, least vertical clearance 40.30 mm, at (4.039000, 8.830321, 9.131484), R09 height 9.171785. Existing long rail geometry and all architecture binaries are byte-identical.

Additional triangle intersection audit of dormer wall, cheek, reveal and frame found existing contacts in INTERIOR-06. Final corrected guard has zero intersections with all four categories. Eight posts, 17 render objects, six short-edge collision triangles and two connected returns. The geometry is localized; the historical layout, dimensions, and other features remain unchanged.
