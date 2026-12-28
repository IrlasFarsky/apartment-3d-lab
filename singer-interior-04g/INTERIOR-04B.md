# SINGER-INTERIOR-04B — First-floor library

Base: INTERIOR-04A-R4.1, 409a02af31aae5536387ff0f2ecf5d456ee9d0a8. All 43 base files verified against Git blobs.

## Historical and reconstructed geometry

HABS PA-433 sheet 1 labels the room LIBRARY and records 17 ft 8 in × 18 ft 8 in (5384.8 × 5689.6 mm). The accepted model has the correct width but the actual library-facing rear partition plane is Z=210 in instead of 216 in, giving 5537.2 mm clear depth (152.4 mm difference). The existing partition, fireplace mass at X=488–560 in, window and doors retain their positions. The finish boundary is the actual room face, with the hall face at Z=216 in retaining its accepted wallpaper. Four redundant concealed masonry junction triangles are removed; the longer continuous side walls are preserved.

The shared 34-inch (863.6 mm) opening to the living room retains its accepted 108-inch (2743.2 mm) head. The existing 36-inch (914.4 mm) opening to the north passage now has the same 108-inch inferred head, using the previously verified algorithm. The matching paired window 1-O008 retains its documented 66-inch aperture, 6-inch internal splay, existing external arch profile and frame. The R4.1 widened-sill algorithm gives 2061.2 mm internal sill width (40 mm side returns), retains 1828.8 mm external sill, and subtracts masonry against the widened sill solid. No exterior architecture is changed.

## Finish

Warm red-brown leaf wallpaper, metric continuous perimeter UVs, the existing wooden floor pattern, dark oak simple 166 mm baseboards and 55 mm casings, and warm plaster ceiling. Baseboards terminate at the outer edges of casings and at the existing fireplace. One modest warm gas pendant is INFERRED design, using a cached 256/512 px point shadow map, with R4.1 depth bias -0.008/-0.004. Existing hall and living lighting settings and controls retained. Direct walkthrough destination: ?library.

## Checks

- Living-only generic twin-reveal routine produces bit-identical previous source geometry; the library correction is local to 1-O008.
- 90 library arch and 25 ceiling probes passed. Sill dimensions 1828.8 / 2061.2 mm verified; independent overlap residual across all 36 sills below 1e-8 m², and 540 rendered sill probes passed.
- 123 library painted triangles checked against metric UV distances. Both faces of the shared rear partition checked: library wallpaper on Z=210 in, hall paper on Z=216 in. Colours and pattern retained in accepted rooms.
- Both library openings traversed with normal movement in both directions. Hall–living passage and ascent/descent 0 / 4.2672 m also passed. Mobile interface and new Library quick-entry control passed.
- Five opaque wall shadow rays blocked; shortest wall path 190.25 mm exceeds 44.44 mm economy shadow bias reach. Day and evening views inspected in portrait mobile emulation; WebGL and portrait/landscape interaction passed. No physical phone test performed.
- No furniture, bookshelves, molding, decorative carving or new room architecture added.
