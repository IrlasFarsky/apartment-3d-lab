# INTERIOR-04H — Vault

Base: INTERIOR-04G, 1df145967c2d663967cd3379f4f291eb68b17720. All 58 local source files match Git blob IDs. Original source: HABS PA-433 sheet 1, 9618 × 7584 TIFF, vault crop x=4220–5570, y=3780–4880. The drawing labels VAULT immediately off DINING ROOM, shows a windowless enclosure, two swing arcs and the stepped doorway walls. No signed clear cell or door dimensions are visible. Door leaf construction, exact wall material, finishes and lamp are unspecified.

## Geometry and confidence

- Retained model interior X=473–497 in, Z=448–489 in. Clear plan 609.6 × 1041.4 mm, area 0.63484 m²; ceiling at 3962.4 mm. Door throat X=497–511 in, Z=458–481 in, nominal 23 in / 584.2 mm, depth 355.6 mm. Previously inferred head height 2743.2 mm.
- Graphical cross-check at native pixels: pantry signed 88 in span ≈551 px, nearby vertical 14+12 in dimension chain ≈157 px. Vault clear inside outlines measure roughly 129 × 228 px, giving approx. 0.53 × 0.96 m with uncertainty several centimetres from line selection and local scale. Throat clear between the inner leaf/jamb lines is roughly 132–149 px (about 0.56–0.63 m depending on boundary), consistent with the previously raster-derived 584.2 mm. No 23-inch signed dimension is claimed. The cell dimensions have a possible mismatch of order 80 mm in both directions. No architectural displacement is made at this conceptual-finishing stage; a smaller true cell would also require separate access treatment.
- Lime plaster, flush painted lower strip, plain 304.8 mm stone flags, light plaster ceiling, compact dark-metal gas pendant (INFERRED). No projecting baseboard, furniture or door leaves in this exceptionally narrow cell. Day mode uses existing indirect illumination; evening lamp uses the previously accepted service-room shadow budget. Only the local service light selection extends to the vault zone; kitchen and pantry settings are restored outside it. All existing collision and architecture files remain unchanged.

## Passage diagnosis

The actual throat width by opposing-ray intersections is 584.199905 mm. The existing cylinder diameter is 600 mm, giving a 15.8 mm deficit; centered static overlap is 7.9004 mm per side. Current iterative collision resolution can still advance through the two opposing contacts; sampled movement in both directions reaches the opposite side but leaves up to 15.9001 mm penetration. This is FAIL for a collision-free passage, not a fully valid movement route. The quick-entry point is collision-free (0 mm overlap), and the existing room shortcuts provide an exit. Neither the aperture nor player radius/solver has changed.

Proposed, pending owner approval: a deliberate local squeeze/sideways passage mode associated with DINING-VAULT, with effective 540 mm width in the doorway and a checked entry/exit envelope; keep the normal 600 mm cylinder outside the localized mode. At center, the theoretical clearance is 22.1 mm each side. Independent collider overlap samples at 10 mm intervals along the full route using a diagnostic radius of 270 mm all return zero. The diagnostic call does not change player physics. Actual mode must include transitions, no penetration, cancellation and both-direction validation before acceptance. Alternative: retain explicit quick-entry/exit without a physical traversal claim.

## First-floor concept coverage

All eight named interior rooms on sheet 1 now have room-specific concept finishes: GUEST ROOM, LIBRARY, LIVING ROOM, KITCHEN, BREAKFAST ROOM, PANTRY, DINING ROOM and VAULT. The separately finished grand hall and principal staircase are also included. Secondary circulation and service stairs retain existing base geometry/finish; furnishing and historical decorative detail are separate. No unnamed room is independently asserted. Direct entry `?vault`.

## Verification

25 head/wall-clearance probes, nine ceiling and floor probes, 27 wall probes (including the inner door jambs), 26 metric-painted triangles. All geometry and visual finishes pass; no changes to wall geometry, collision or other room materials. The vault entrance is explicitly FAIL for free physical traversal until owner approves a local solution. Browser phone emulation and physical phone review are distinct.

Visual checks detected narrow-room point-shadow banding on the door-side walls at economy resolution. The direct visibility of the vault lamp to the empty convex cell is analytically unobstructed. Only for that lamp and those vault wall receivers (mask 8), evaluate visibility directly rather than sampling the grazing shadow map. The lamp still casts mapped shadows onto all other geometry; the existing pantry bias and other source shadows are retained. The previously accepted mask 7 receiver correction and prior room lighting settings are retained.
