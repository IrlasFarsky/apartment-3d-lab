# WALK-08A

Base: INTERIOR-04B / 5096d49304ddd4fc29696283acf634791c718eb8.

## Reproduction

At 914.4 mm and 863.6 mm doorway centres the baseline accepts a full 6.552 rad yaw with zero position drift. Its resize handler, however, calls TouchInput.reset(), clearing both pointer IDs during a held gesture. Subsequent pointermove events from the same finger are silently ignored. In the baseline a 50 CSS px post-resize drag produced 0 rad instead of −0.26 rad. This reproduces the input failure in both openings, but the event sequence on the owner's Galaxy S24 Ultra was not captured.

The main entrance action button also covered part of the central/right mobile view area only when in range; blank HUD container space intercepted touch initiation. The mobile action button is now left of the look area, and non-interactive HUD space passes pointer events through.

## Fix and checks

Preserve pointer ownership on ordinary resize; orientation/blur/visibility/cancellation still reset input. Track owned pointer movement and termination at window capture phase even when the finger crosses HUD elements. Suppress browser gestures within the active touchscreen walk stage. No change to body radius (300 mm), collision geometry, door openings, camera controller or physics.

Local Chromium/WebGL: three door centres, wall, corner and stair approach each rotated 6.552 rad without position drift; each accepted −0.26 rad after resize, including motion over another element. Actual CDP touchscreen events confirmed horizontal/vertical rotation and simultaneous independent joystick/look pointers. Existing mobile/desktop movement and lighting-switch tests passed. Physical device verification remains with the owner.
