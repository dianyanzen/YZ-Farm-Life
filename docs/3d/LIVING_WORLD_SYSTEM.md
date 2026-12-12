# Living World System

V4 adds living-world behavior incrementally inside the existing game. The shared game state remains authoritative for day, time, weather, crops, irrigation, inventory and player actions. Rendering reads that state; it does not create another save or clock.

## Vegetation interface

Each animated asset declares a fixed world ground anchor, independent collision footprint, sprite frame size, playback duration, frame count and named motion profile. Profiles are `idle`, `breeze`, `wind`, `strong-wind` and `rain`; only compiled and reviewed profiles should be selectable. Actual CPU renders and sprite metadata determine supported frame rates. Avoid inventing unavailable clips.

Choose a profile from shared weather/wind state. Use a stable hash of the placement ID to determine a bounded initial phase and small playback-rate variation; preserve it across texture changes. This prevents copies moving in lockstep. A moving blade must not move the whole tree's base, change the root collision box or cause depth to depend on leaf tips. Profile transitions should preserve loop phase or use documented blend/crossfade behavior; arbitrary frame reset creates pops.

Honor reduced motion by selecting a stable idle frame and stopping continuous environmental deformation. Test that this also disables redundant runtime motion: a pre-rendered vegetation clip must not receive a whole-PNG sine rotation in Phaser.

## Existing environmental systems

The inherited HD lab contains river flow/glints, localized intake cues, irrigation open/closed state, wind and ambient fauna experiments. Their presence is source evidence, not a production motion pass. Keep water particles clipped to actual visible water and localized to their relevant effect; bridge or dry-road pixels should not acquire water glints. Preserve bird exclusions where wing/heading motion remains unapproved.

Extend the library by category only after representative pilot evidence: crops need growth/action compatibility; mechanical objects need correct pivots; humanoids and animals need grounded gait/contact. Smoke tests of an action or skeleton do not validate species or character animation quality.

## Runtime observation

The Docker QA interface should expose motion profile, frame index, instance phase, fixed ground point, root footprint and shared weather in developer mode only. Record natural motion at actual size and nearest-neighbor zoom, plus CPU/frame-time samples. Input and farming tests run while animation is playing. Mobile viewport emulation supplies layout evidence; physical-device performance remains separate.

Source-based placement checks are in [the navigation report](COLLISION_NAVIGATION_REPORT.md). Actual runtime status and evidence belong to the integrated Docker report; this architecture note does not claim clips are deployed or approved.
