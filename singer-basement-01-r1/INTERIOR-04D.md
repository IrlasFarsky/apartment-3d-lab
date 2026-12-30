# INTERIOR-04D — Dining room

Base: INTERIOR-04C at 866f0eb631697427c717f9c39d567859b8c1d780. All 48 base model files matched Git blobs. Publication baseline: 4398e540e165cf55fba877cd571850a896a82e56.

HABS PA-433 sheet 1 labels DINING ROOM, clear 16 ft 3 in × 20 ft 8 in (4953 × 6299.2 mm), plus the 4 ft 6 in (1371.6 mm) bay throat. The original drawing shows a fireplace, vault and sideboard; the existing fireplace and all room boundaries are preserved. No furniture or sideboard is added.

Hall and pantry openings retain 36 in (914.4 mm); the vault opening retains 23 in (584.2 mm). The three 108 in (2743.2 mm) heads are design reconstruction. Both primary routes and the bay remain walkable. The vault is narrower than the 600 mm nominal player diameter. The previous version and this version both admit the same movement through it in the current collision solver; it is not certified as a full-width clear passage. No radius or collision algorithm change is made.

Three splayed single arches 1-O044, 1-O048, 1-O051 retain their exterior profiles, frames and 36/42/42 in aperture widths. The room-side sill widths are 1197.6/1350/1350 mm, with 40 mm inferred side returns. Three 24 in bay windows preserve the accepted geometry, stepped reveals and historical facade contours. The pre-existing bay banding visible from inside is retained. The source has no interior bay section; the 151 in facet ceiling is preserved, and a missing soffit across the 24 in return and the 127 mm step to the main ceiling are lined in plaster. The correction stays inside the envelope, with sampled roof clearance at least 239.1 mm. No roof or facade geometry is moved.

Warm ochre/gold leaf wallpaper, metric uninterrupted perimeter UV, dark oak baseboards and plain casings, wooden floor, warm plaster and a single reconstructed gas pendant. The existing daylight/lighting controls are reused. The shadow receiver adjustment is restricted to the new room's thick reveals and bay lining. Slight variation in evening brightness across the recessed bay is natural at this concept stage.

## Verification

- 75 door-head/clear-path probes, 189 arch probes, 36 sill probes, 9 bay-opening probes, 45 ceiling probes, and five probes of the ceiling step passed. No masonry overlap at tested sill points. Arch plane residual below 0.001 mm.
- 362 wallpaper triangles; metric UV residual below 0.002 mm. Geometry differences outside the new interior lining are confined to dining splayed window masonry/sills and the three door heads. Existing exterior geometry, fireplace and previous room geometry are preserved.
- Hall and pantry traversed in both directions, bay entered and exited. The vault's narrow traversal behavior matches the base model.
- Day and evening views inspected at phone resolution, WebGL and shortcut passed. The mobile shortcut bar now measures its own height so the movement stick remains accessible as room buttons accumulate. Physical smartphone review remains pending.

Direct entry: `?dining`.
