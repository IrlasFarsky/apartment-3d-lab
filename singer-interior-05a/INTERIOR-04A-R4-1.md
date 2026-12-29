# INTERIOR-04A-R4.1 — Level bay ceiling, sill overhang and evening shadow correction

Base: INTERIOR-04A-R4 b436b7ee8d2d59081e4cf4a86f0a8f15a3fa1767.
Sources: HABS PA-433 TIFF sheets 1, 2, 4 and 6; R4 geometry and diagnostic data. The owner has authorized the level ceiling and 40 mm sill shoulders. Both are INFERRED design decisions.

## Ceiling

The previous 127.5 mm drop/fascia was a reconstructed internal finish. The exterior south bay roof S1–S5 remains unchanged. Its exact minimum over the bay ceiling footprint is +4.055533 m, 93.13 mm above the new level +3.9624 m. No historic interior section establishes framing depth. The actual upper slab ends at X=896 in; its underside is continued by a nonstructural 1.344489 m² lining, sharing the existing slab material and local UV coordinates. Only the internal 0.406783 m² portion of the old bay closure at 151 in is removed. The three internal wall faces are extended to the same ceiling plane, preserving the external cornice and roof. The old fascia is removed. No second-storey structural slab or playable footing is added.

## Sills

1-O012: original exterior and interior sill width 1828.8 mm; the inner reveal width is 1981.2 mm. The previous sill ended 76.2 mm short of each inner reveal edge. The new sill follows the splayed reveal behind its original 18.5-inch depth datum and reaches a room-side width of 2061.2 mm (40 mm on each side). Exterior width, height, thickness and depth retained. The source wall-volume clipping is rerun against the widened sill, so the R4 coincidence is not reintroduced. Historical plan confirms the splay but no exact interior sill projection is dimensioned.

The bay sills retain their 3 in (76.2 mm nominal side projections) and already reconciled miter-adjacent union. The narrow middle facet has only approximately 7.3 mm of straight wall between the reveal and each inner corner; individually forcing a 40 mm return would cross the corner. No additional bay projection was introduced. All 36 windows remain corrected.

## Wallpaper / shadows

The actual room wall planes have no positive-area coplanar overlap in the 10 interior spans. Metric UV error remains below 0.002 mm. Texture uses generated mipmaps, trilinear minification, linear magnification and anisotropy 8. At an identical mobile-emulated camera, replacing the wallpaper with a flat color retained the waves, disabling the living-room point-light shadow removed them, and reducing anisotropy/blur did not resolve them. The identified cause is PCF point-light self-shadowing on shallow-angle walls.

Only the living-room light's normalized depth bias is adjusted from -0.001 to -0.008 at 256 px and -0.004 at 512 px. Lights, brightness, texture images, UVs and shadow map resolution are unchanged. In a flat-color test on three wall patches, adjacent-pixel second-difference red-channel RMS fell from 14.881 / 12.832 / 14.213 to 0.664 / 3.095 / 1.352 in economy mode, and 0.664 / 2.010 / 1.366 in detail mode. Six blocked light rays across the living-room partitions have at least 180.18 mm wall path, exceeding the maximum 49.24 mm applied distance bias. Shadows remain enabled. The draw count at the tested mobile viewport is unchanged (55); triangle count 127208 -> 127239 (+0.024%). These are emulation/renderer measurements, not physical smartphone FPS.

## Validation

- 41/41 base files match Git blobs.
- 34 ceiling height probes at +3.9624 m passed; analytical minimum roof clearance 93.13 mm. Tested points include both sides of the slab/lining seam.
- Exterior sill width 1828.8 mm, interior 2061.2 mm, overhangs 40.0 mm (actual mesh probes). 540 sill-face and 180 below-sill wall probes passed across 36 groups. Independent solid clipping: remaining wall/sill coincidence below 1e-8 m² for all groups.
- Both doorways, arch profiles, bay miter corners, staircase and metric wallpaper UVs passed. Day/evening screenshots inspected. Mobile emulation and WebGL passed.
- Original roof, outward architecture, window apertures, doors, hall finish and movement preserved. Physical smartphone review pending.
