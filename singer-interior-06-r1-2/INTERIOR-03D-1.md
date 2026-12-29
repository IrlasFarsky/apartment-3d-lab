# INTERIOR-03D.1 — Stair guards

Base: INTERIOR-03A-R3.2, f299455e16bbf21e39d65b8d4ad080ae0dbc961a.

Historical sheets 1 and 2 establish semicircular inner and outer stair lines, start-post symbols and the upper opening. The accepted 23 risers and floor elevations 0 / 4.2672 m govern the rail height. The oak section (70 mm wide, 56 mm high), turned spindle profile, 863.6 mm nominal centre height, bearing offsets, and four new termination posts are INFERRED. The two accepted ground-floor posts remain in their exact positions. The upper inner rail ends at a separate landing post rather than floating above the ground-floor right post.

New: two continuous curved handrails, upper opening guard, 159 turned balusters and four termination posts. One batched mesh uses the existing oak texture. Continuous collision surfaces follow the rails and their stair elevations.

Checks:
- Existing post bounds and base contacts: PASS (692 samples).
- All new spindle centres and four offset samples per spindle, and new post centres: PASS (maximum sampled gap <0.001 mm).
- WALK-07B ordinary movement input: PASS, full ascent to 4.2672 m and descent to 0 m; living-room opening both ways; free movement between accepted posts.
- Three collision probes: PASS, inner rail, outer rail, landing opening guard.
- WebGL, portrait/landscape mobile emulation, touch/desktop controls, gas switch and daylight restoration: PASS.
- Original architectural and lighting files retained, finish texture assets retained.
- Local mobile viewport rendered and inspected. Physical phone acceptance remains pending.

Historical references: HABS PA-433 sheets 00001a and 00002a. No original railing section or exact spindle design is asserted.
