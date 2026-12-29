# INTERIOR-05D — All remaining second-floor rooms

Base: INTERIOR-05C, d2ebd6c1064409924b7f102103d1bff4827f8cd5. All 66 base model files match Git blob IDs. HABS PA-433 sheet 2 (north points left). Prior releases remain immutable. Checkpoints: source geometry and dimensional review; room catalog and window/door geometry; local browser geometry/movement; visual and WebGL tests; public verification before latest promotion.

| Room / plan label | Location | Historical signed clear dimensions | Retained model |
|---|---|---|---|
| Bedroom 3 / BEDROOM | north-west | 15′1″ × 16′0″ | 4597.4 × 4876.8 mm |
| Bedroom 4 / BEDROOM | west centre | 15′0″ × 16′0″ | 4572 × 4876.8 mm |
| Bedroom 5 / BEDROOM | south-west | 16′3″ × 20′8″ | 4953 × 6299.2 mm |
| BATH 1 | east, between Bedrooms 1/2 | 7′6″ × 9′3″ | 2133.6 × 2895.6 mm; residual −152.4 / +76.2 mm |
| BATH 2 | west, between Bedrooms 4/5 | 7′4″ width; no single signed depth | 2235.2 mm main width, narrowing to 1981.2 mm; 6426.2 mm overall from inner entry to rear wall, including the vestibule and stepped throat |
| SITTING ROOM | south-east | 18′0″ × 23′0″ | 5842 × 7010.4 mm main rectangle; +355.6 mm width residual; 177.8 mm existing southern return |
| Unlabelled east connecting passage | between Bath 1 and principal hall | no independent signed room dimensions | 2133.6 × 1930.4 mm bounding rectangle |
| Unlabelled service passage | at service stairs | 6′10″ passage dimension on plan | retained main 7416.8 × 2235.2 mm rectangle (slab stair opening retained), local 152.4 mm width residual |

Signed sizes take precedence as historical evidence. Existing partition/exterior positions retained, including the previously documented second-bedroom residual. No independent furniture or sanitary fixture reconstruction attempted. All existing fireplace and chimney masses across both floors remain unmodified; the three new bedrooms and sitting room retain their indicated fireplace/breast masonry where present. 

## Finishes and local geometry

- Bedrooms 3/4/5: sage, muted lavender and warm cream foliage, individually drawn motifs; wood boards, oak plinth/casings and light plaster ceilings. Sitting room: gold-terracotta botanical motif, wood boards, oak. Baths: simple washable two-tone plaster, plain geometric tile floors and painted plinth/casings; no undocumented plumbing fittings. Service passages: plain light plaster and wood boards, retaining the existing service stair construction and open slab. All finishes and small gas pendants INFERRED.
- 14 remaining window groups: use the established arch/splay loft including the existing 8-inch rise of 2-O088 and 16-inch splay-start of 2-O081. All 18 second-floor groups now have coordinated inner reveals and reconciled sills; retain external frames, aperture axes, decoration, and outer sill profiles. Interior lateral returns 40 mm inferred. Six remaining full-height gaps reconstructed with 2743.2 mm heads (INFERRED), including the inner west bath neck, no door aperture widened. Prior heads retained.
- Shared atlas for four individual wallpapers uses padded repeated tiles and explicit gradients. Existing day/evening modes and service-room point-shadow budget retained; selected new lamp uses the existing local slot. No extra light sampler beyond the 16-unit environment. Existing stairs, shafts, roof, first floor meshes, prior wall/floor masks and collision solver retained.

## Checks

150 doorway/head probes, 115 supported floor/ceiling probes, 252 wall probes with no gap/mask issues, 975 metric wallpaper triangles, 686 arch and 686 sill probes with no coincident masonry at sample points. Eight quick-entry positions have zero overlap and floor +4.2672 m. Nine new/adjacent passage routes traversed in both directions. Two sampled points in the existing service stair opening have no floor slab; this is retained, no fictitious infill. Existing service stair remains separate from the principal stair and is not certified as a completed attic access route by this stage. Geometry diff confined to level 1 wall ashlar, frame trim and inner plaster; level 0 and stack/stair/slab data unchanged. All eight day/evening views checked at phone resolution, shader links and 16-unit WebGL pass. Physical smartphone review pending.

All eight labelled rooms of the second floor (five BEDROOM, two BATH, SITTING ROOM) and the principal hall, upper landing and both service circulation zones now have concept finishes. First floor remains complete as documented in 04H and 05A. Quick entry: `?bedroomThree`, `?bedroomFour`, `?bedroomFive`, `?upperSitting`, `?bathEast`, `?bathWest`, `?serviceEast`, `?serviceWest`.

