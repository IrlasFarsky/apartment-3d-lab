# INTERIOR-04A-R3 — Living-room window reveals

Base: INTERIOR-04A-R2 e8986a915f466fe51bec274f96480c1215e5be59.
Sources: HABS PA-433 TIFF sheet 1 (plan), sheet 6 (east paired window) and sheet 4 (south bay). The two new user screenshots were not available among the attachments; the defect was reproduced in independent matched camera views.

## Local construction

- 1-O012: the old side splay continued to the crown rather than the springing, leaving two vertical slots above the curved head. The existing external profile (34 points) is reused; from depth 0 to 18.5 in the width stays 66 in, then the arch soffit loft follows the 6 in side flare to the 24 in interior plane. The inner width is 78 in, spring 2866.0 mm, crown 3069.2 mm, sill 897.7 mm. The three-dimensional interior head is INFERRED. Sheet 1 records the 15-in shoulder and splay, but does not establish the full vertical interior casing profile; no speculative projection or decorative casing added.
- 1-S01, 1-S11, 1-S21: the adjacent independent rectangular walls overlapped at four bay corners. The actual inner and outer wall lines intersect at plan coordinates (907.670487,120), (928,149.712365), (928,174.287635), (907.670487,204) inches. The five wall sections and corresponding low-cut caps are mitered at these points. Existing 30, 24, 30-inch window openings and arch profiles are retained; no new splay is imposed on the 12-inch bay walls.
- Living-room wallpaper now uses per-triangle metric UVs, with a continuous cumulative perimeter coordinate and 460 mm vertical repeat. Only coplanar interior faces are painted; recessed plaster is retained. The hall wallpaper attributes are preserved when partitioning triangles at finish boundaries.
- Brown marks were reproduced and traced through the transparent pane. They are the paired exterior hood1_arch band details at approximately height 2.44–2.50 m, plan Z = -0.10 to -0.12 m (outside the exterior wall). The band projects approximately 15.2 mm into the rough-aperture width in the outward plane. Sheet 6 shows the exterior side decorations; the approved exterior shapes are preserved, pending any separate decision about their exact profile.
- The horizontal pale strip at the bay mouth is the intentionally modelled vertical plaster fascia at X=872 in between main ceiling 3.9624 m and bay lining 3.8349 m (127.5 mm height, including 0.5 mm lining offset). Sheet 4 confirms the low exterior bay cornice and roof, but no interior section determines the precise ceiling height. The existing inferred levels and lining are unchanged.
- Under-sill coincident surfaces remain deferred to 04A-R4; the sill/frame and external ornament catalogs were not edited.

## Verification

- 37/37 base file Git hashes verified. Only the local wall ashlar and low-cut group are geometrically modified at runtime. Original geometry.bin, window records, frame/trim, glass, exterior ornament, roof, doorway corrections, stair, and lighting assets remain identical.
- All 166 outer face triangles at the four tested window walls exactly match the original indices (76 + 30 + 30 + 30).
- 90 twin arch probes, 66 bay arch probes, and 64 bay corner probes passed. Maximum geometric residual <0.002 mm in these numerical tests; this is computation precision, not historical certainty.
- 219 textured triangles checked: horizontal and vertical UV distances agree with real metric distances to within 0.002 mm.
- Both doorways retain 914.4 / 863.6 mm widths and 2743.2 mm heights; ascent/descent to 4.2672 / 0 m and passage in both directions passed.
- Matched daylight views and evening bay view inspected in mobile emulation. WebGL and mobile controls passed. Physical smartphone viewing remains for owner acceptance.
