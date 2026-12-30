# SINGER-BASEMENT-01 — checkpoint: historical access

Input: INTERIOR-06-R2 c466a0ab4ca89c1c710456d69f6e596566eda312.
State: awaiting owner consent for local approved first-floor slab modification.

## Evidence
HABS PA-433 sheet 1, original TIFF 9618 × 7584, SHA-256 0ac62ac8965a611924bc4759e03632bb00216dd2e60c4c4bc6055c6eb99d9066. Crop x2550 y3500 width1350 height650. The service stair is labelled TO CELLAR DN. with the descent toward +X; the reverse UP arrow has the annotation 12 R. That number is not a documented cellar descent count. No separate basement floor plan or full basement section is present in the six drawings.

Existing local source singer-04b/build.py: first-floor service stair is constructed as hidden trace, X 141–273 inches, Z 368–408 inches. In decks(), the service stair hole is subtracted only on level 1; level 0 slab is continuous. The modern base retains it. No foundation or basement volume exists in geometry.bin.

## Measured candidate
Coordinates use X, horizontal Z, elevation Y (m).
- X 3.5814–6.9342, Z 9.3472–10.3632.
- Run zone 3352.8 × 1016 mm, projected area 3.4064448 m².
- Floor elevation 0, underside −0.3048. The 3.4064448 m² is covered by the slab at both heights, i.e. 100% closed.
- Triangle clipping returned no positive projected area from 0/inner/plaster, 0/wall/ashlar, 0/stack/brick, 0/stair/tread or 0/deck/stone.
- Proposed basement finished floor depth −2.95 m and nominal clear height 2.6452 m below existing first floor (before beams). Preliminary stair hypothesis: 14 rises × 210.71 mm, 13 goings × 254 mm = 3302 mm. These are design assumptions subject to 3D clearance, landing, rail and collision checks.
- Request: approve local cutting of the deck on the historical trace only and protective railing in the service stair zone. All other previously accepted interiors and exterior geometry remain untouched.

No geometry, publications or latest manifest changed. No claim of basement reconstruction or final stair acceptance.

Owner approval received for the opening 3352.8 × 1016 mm and physical stair. Implementation and verified dimensions are recorded in BASEMENT-01.md.
