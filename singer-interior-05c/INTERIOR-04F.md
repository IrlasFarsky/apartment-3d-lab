# INTERIOR-04F — Kitchen

Base: INTERIOR-04E at 4b4bf6a0dd7be115df1623a200c5082afa911d72. All 54 base model files matched Git blobs. Publication baseline 25c66a59dda34f8657d199a187f63e7b61b385af.

HABS PA-433 sheet 1 labels KITCHEN, clear 15 ft 1 in × 16 ft (4597.4 × 4876.8 mm). The kitchen has two 36-inch window groups (1-O023 and 1-O027), one 36-inch exterior door (1-O030), and the shared fireplace breast with BREAKFAST ROOM. All original wall faces and fireplace masonry are retained.

The service-corridor opening retains 27 in (685.8 mm) clear width. Its left jamb is the original deeper exterior masonry return, so only its concealed upper-side interface is split to complete the 108-in inferred head. The existing 40-in (1016 mm) breakfast opening retains its accepted head and receives a simple casing on the kitchen face. The exterior door retains the original 36-in aperture, flat head and closed static leaf; its room-side casing follows the existing reveal, and the door has no new interaction. Both window reveals and the exterior door reveal preserve the actual 4-inch horizontal splay and the exterior frame profiles. The two sills retain exterior dimensions and use 40 mm inferred room-side returns (1197.6 mm overall).

Practical service-room finish: light limewashed plaster, muted gray-green painted wooden 110 mm baseboards and 45 mm casings, staggered 304.8 × 457.2 mm gray-brown stone flags and a restrained dark-metal gas pendant. Flagstones and finish colors are design reconstruction. Existing daylight and evening controls retained; the local receiver adjustment is restricted to the kitchen reveals.

## Mobile correction

With an additional sampled room finish and point shadow, the first evening build failed to link fragment shaders on a 16-texture-unit WebGL2 context (GL 1282, texture image unit limit). The final kitchen has analytic whitewash and stone materials with no extra texture sampler. This preserves existing six room texture samplers and their exact existing styles, plus all ten evening shadow samplers. The new build links every program in the same 16-unit environment, maximum 16 active samplers, no GL errors. No global lighting, texture, radius or physics change is made.

## Verification

- 50 passage/head probes, 189 rectangular reveal probes (including the exterior door), 24 sill probes, 23 ceiling probes, 22 wall/junction probes plus 12 retained masonry-jamb probes. No overlap detected at sampled wall or sill points; reveal and head residual below 0.001 mm.
- 76 whitewash-mapped triangles; metric UV residual below 0.002 mm. Geometry differences from 04E limited to kitchen exterior-opening masonry, sill trim and the service opening head / retained jamb interface. All previous room geometry and exterior profiles preserved.
- Both internal passages traversed in both directions. The original closed exterior leaf stops movement at the same opening; no door was enlarged. Day and evening viewed at phone resolution with all shaders linked; joystick and quick entry passed mobile emulation. Physical smartphone review remains pending.

Unfinished named first-floor rooms after this stage: PANTRY (service pantry), VAULT (vault). The existing narrow vault opening is outside this stage and remains unchanged. Direct entry: `?kitchen`.
