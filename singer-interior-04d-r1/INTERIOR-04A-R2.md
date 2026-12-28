# INTERIOR-04A-R2 — Door heads

Base: INTERIOR-04A, c96d998f4659983e3b65c8d7966f5971b48acf9d.
HABS PA-433 sheet 1 establishes the hall–living opening width 36 inches. The living–library width is a graphic estimate of 34 inches. The adopted head of 108 inches (2743.2 mm) is the owner's design reconstruction (INFERRED). Historical internal door heights and transoms remain unknown.

| Opening | Plan bounds (inches) | Clear width | Clear height | Wall depth |
|---|---|---:|---:|---:|
| H-LIVING | X 667–703, Z 300–307 | 914.4 mm | 2743.2 mm | 177.8 mm |
| LIBRARY-LIVING | X 632–642, Z 60–94 | 863.6 mm | 2743.2 mm | 254 mm |

The reusable door-heads.js takes explicitly selected openings. It removes the concealed upper jamb faces and forms full-depth heads, using the existing partition and ceiling planes. The underside is at 108 inches and the upper edge meets the 156-inch ceiling; nominal height of the wall above is 1219.2 mm. Eight vertices and twelve net triangles were added to 0/inner/plaster; all other source geometry groups are unchanged. Existing hall and living wallpaper spans cover the new surfaces, and the original plain living-side casing is shortened and joined by a matching 55 mm head piece outside the clear passage. No door leaf or transom is reconstructed.

Validation:
- 35/35 local base files match commit Git blobs.
- 50 vertical ray samples: clear head 2743.2 mm, maximum numerical error <0.001 mm.
- Width probes at six elevations and five depths: 914.4 and 863.6 mm.
- 100 horizontal rays blocked above the heads; 30 rays through the clear portions pass. The restored wall is opaque and casts shadows; no geometrical light path through the added wall.
- WALK movement through both openings in both directions passed. Stair ascent and descent passed at 4.2672 and 0 m.
- Hall wallpaper on restored face checked; both room-side finishes and day/evening images visually inspected in mobile emulation. WebGL and portrait/landscape interaction passed. Physical smartphone acceptance pending.
- No window, sill, other opening, architecture, furniture, or lighting-setting changes.
