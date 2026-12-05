# PSL-02 Tester Lab

This package preserves the 459-file World V2 playable pilot and adds a Lab landing page and one Visual Master Reference V2. The playable environment uses the approved pilot package. The master is presented as an experimental art reference.

Source runtime baseline: `6f5648245aa960ab388d63bb03d5067c23e4a3d2`. Runtime entrypoint SHA-256: `c53a5ced4de1cec7529428fe9f817b66b190fce9db34fe8181fbda58b65dfb6a`. Master PNG SHA-256: `f45071e224cb7e4b4d5bb45e722427d8d66525a2998a1f9474ead715ee2cbab0`. The master was generated using native ImageGen from the World V2 capture and the project's V1 visual direction. Owner approval covers publication of both candidates as Tester experiments. Game release and asset-wide licensing are separate.

Serve the contents of this directory from the origin root for a local review at `/lab/`. For the existing Vercel Tester, assemble this `lab` directory with the verified legacy root, HD Rendering Lab, prototype download, and existing Tester configuration. Keep Git auto-deployment disabled. The package uses static fixtures and same-origin assets.


## Adaptive HUD candidate (2026-12-05)

The packaged playable entry `lab/psl02/index.html` is the current Tester-specific candidate; the historical offline `world-v2.html` stays unchanged. The original runtime checksum above is historical, not the checksum of this HUD revision. HUD runtime commit `fd3708795de7affd0106779c3b05820d48603cd1`, HTML Git blob `756f6dc37152fd07f4b688f59eec9c4fdc74f4f7`. Dashboard and masterplan remain part of this candidate.

- Portrait uses a separate bottom control dock; landscape overlays the same controls. Both use safe-area padding, aspect-correct framing, no orientation lock and no manual game zoom. CSS and UI text are provisional; original HUD artwork is not generated yet.
- The fixed virtual joystick drives the existing four-direction tile controller. Separate run toggle and adjacent-facing contextual action use the original movement/action dispatcher. The existing tool selector is synchronized with three functional hotbar buttons. Independent captured touch pointers support action while holding the joystick; native click remains available for mouse/keyboard. Pointer cancellation, blur, reset, day change, visibility and resize clear input; selection and game state persist on rotation. Tap navigation and desktop keyboard remain.
- Exact-source JavaScript compilation passed. The unchanged core self-test returned 69 checks; footprint clearance 19/19, overlapping footprints 0, reachable plots 48/48, interaction targets 13/13 and reachable tiles 814. A mocked DOM/clock harness executed the actual final handler code and passed 12 checks: dead zone/queue cancellation, walk, independent second-finger run and duplicate-click suppression, release, pointercancel, lost capture, global input cancellation, hoe/plant/water, collision and resize state retention. Earlier pure vector/camera checks passed 8/6 cases. These are code-level tests, not browser/touch-device evidence.
- The reviewed assembly script `scripts/deploy/review-psl02-dashboard.mjs` allows the scoped runtime change, compares all unchanged packaged files to the pinned baseline, verifies the original public deployment before assembly, and adds staged anonymous browser checks for both orientations, actual joystick touch, farming actions, rotation, layout and desktop regression. The script has not been run in Server 7; browser, physical-device, visual and release gates remain NOT RUN / NOT_GRANTED. No deployment, Official, database, asset, engine, geometry or save schema changes.


## Immersive gameplay candidate (2026-12-05)

Runtime checkpoint `89c7164a19eccb2df58544c07b2c935e4b1b245b`; HTML Git blob `bd90f1510bc3d5a187bee8a451e11fb46f7ffe59`. Only the playable page uses the fixed immersive viewport. Portrait and landscape remain supported, with safe-area padding, aspect-correct camera framing, contextual controls and a desktop hotbar. The ordinary Tester dashboard and planning routes are unchanged.

The game menu pauses input and ambient time, clears captured controls and provides resume, user-initiated native fullscreen where available, local lab settings and exit to the Lab. Browser denial or unsupported fullscreen retains the immersive viewport. Close the dialog before changing native fullscreen to avoid top-layer stacking conflicts. No forced orientation, PWA install manifest, service worker, persistent save, new artwork, database or Official changes. The lab session remains temporary.

JavaScript compilation and the unchanged 69-check gameplay core passed; 19/19 footprint clearance, 48/48 plots and 13/13 interaction targets remain reachable. Seven mocked menu/fullscreen checks passed on the preceding runtime blob (unsupported, menu clear, resume/focus, native enter, native exit, denial, loading). The final dialog-close change was syntax checked; actual fullscreen/browser behavior remains unverified. Staged QA script updated at `157a19687aa8f15e51b34428ef976d79f4740b34`. Native browser/device QA, visual approval, PWA installation and deployment remain NOT RUN / NOT_GRANTED.
