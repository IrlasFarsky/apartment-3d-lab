# INTERIOR-05A — Upper principal hall and landing

Base: INTERIOR-04H, f58c4831b2dda929a5be1a4fc3cf1881365b68c4. All 60 local base files matched Git blob IDs. First-floor basic finish checkpoint recorded in DEFERRED.md; owner idea VAULT as hidden niche and WALK-08B deferred. No vault geometry or physics change.

## HABS PA-433 sheet 2 — SECOND FLOOR PLAN

Original TIFF 9638 × 7584. The compass on the sheet points north to the left. The labelled rooms are:

| Original label | Plan location | Intended use |
|---|---|---|
| BEDROOM | upper left (north-east) | bedroom |
| BATH | between upper-left and upper-central bedrooms | bathroom |
| BEDROOM | upper centre (east) | bedroom |
| SITTING ROOM | upper right (south-east) | sitting room |
| BEDROOM | lower left (north-west) | bedroom |
| BEDROOM | lower centre (west) | bedroom |
| BATH | between lower-central and lower-right bedrooms | bathroom |
| BEDROOM | lower right (south-west) | bedroom |

Five BEDROOM, two BATH, one SITTING ROOM. The unlabelled principal hall, main staircase (23 rises, 6 ft flight width and 2 ft 8 in inner radius on the plan), rear/service circulation and stairs are identifiable by their geometry. This stage finishes only the principal upper hall and landing; secondary circulation is retained in base finish, and all eight labelled rooms await their own stages.

## Finish and geometry

Retained model hall boundary X=420–706 in, Z=216–426 in, with measured two-inch chimney return and sitting-room partition step; floor +4.2672 m, ceiling +8.2296 m. Existing slab opening, 23 stair rises, newels and balusters remain intact. Burgundy/gold wallpaper uses the existing first-floor hall motif and approximately 0.392 m repeat with continuous metric phase around the corner returns. Dark oak floorboards 152.4 mm × 1828.8 mm, oak baseboard and simple casing profiles, warm light plaster ceiling, and single modest gas pendant are INFERRED finishes. Existing first-floor ceiling shader remains active on its underside; upper slab surface and exposed interior opening edge receive the new finish. No added decorative structures.

Six existing openings on the hall boundary retain their accepted clear widths: bedroom east 812.8 mm, sitting room 914.4 mm, bath 812.8 mm, bedroom west 914.4 mm, side passage 990.6 mm and service passage 1422.4 mm. The existing headless partitions receive 2743.2 mm heads (INFERRED), with room-side casing and paper stops. No door leaf or architectural relocation. Window 2-O119 retains frame and exterior dimensions (914.4 mm aperture, 609.6 mm wall and 101.6 mm splay); apply existing splayed arch algorithm on its inner reveal and sill reconciliation with 40 mm inferred room-side returns, 1197.6 mm sill width. Through-window view includes existing exterior roof F4 surfaces farther outside the wall; do not modify approved roof geometry.

Daylight uses the accepted directional/ambient system. Evening uses existing service-room light slot according to camera location, with upper hall pendant shadow; lower kitchen/pantry/vault settings restored when returning downstairs. Visual banding in the reveal/ceiling addressed through local receiver correction and analytical unobstructed own-lamp visibility for the hall ceiling, preserving other source shadows. Mobile texture-unit budget retained. First-floor architectural arrays and room finishes are preserved; no modification to stairs or collision solver.

## Verification

150 doorway/head probes (six openings), 18 floor and ceiling points, 48 plaster/masonry/chimney wall probes, 164 metric wallpaper triangles, 49 window arch and 49 sill probes. Zero overlap at sampled wall junctions. 163 bearing points on accepted stair/landing railings, maximum gap 0.000193 mm; collision stops entry into stair opening. All six passages traversed in both directions. Main stair ascent reaches +4.2672 m and descent reaches 0.0000 m using existing controller; shortcut position has zero overlap. Geometry comparison against 04H restricted to `1/inner/plaster`, `1/wall/ashlar`, `1/frame/trim` in hall doorway and window bounds. All first-floor geometry byte-for-byte unchanged. Direct entry `?upperHall`.
