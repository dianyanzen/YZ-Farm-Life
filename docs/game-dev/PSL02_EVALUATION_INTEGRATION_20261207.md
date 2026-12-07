# PSL-02 no-NPC evaluation integration

Date: 7 December 2026. Status: Vercel Tester deployed from the latest candidate and smoke-verified / visual approval pending / Docker deployment blocked.

## Scope and rules

This candidate continues the existing isolated HD World V2 pilot from source branch checkpoint `49caf42bf7161e5c8d003cf0aac144e22f7b39df` on a clean worktree based on `origin/main` `9955146f12ed650d912cf47b12155203f6033c0a`. It does not merge that older branch or change the production game renderer.

The pilot keeps the 48 x 24 tile / 1920 x 960 world, 40 px logical tiles, existing 25-degree camera reference, authored object footprints, two farm areas, 48 plots, 13 interaction targets, the CIK corridor, existing bridge, and locked scene boundaries. It adds no NPC, portal, new water infrastructure, resource cost, live database, login, save, or production API. Generated nursery and grass art replace only two visual candidates in the experimental pilot; production renderer and gameplay rules remain unchanged.

## Character and environment loop

The measured game, science, and UX acceptance values live in `docs/game-dev/PSL02_EVALUATION_PARAMETERS_20261207.json`. The browser smoke reads the desktop/mobile viewport sizes, rest tile, plot reachability, and interaction count from that contract. It is explicitly a pilot evaluation contract, not production game configuration or a claim that the water model is physically validated.

- The existing player moves with desktop keyboard/tap navigation or the mobile joystick and is depth-sorted with the fixed environment.
- The nursery tray now sits in the open yard at tile (7,6), next to the player-to-garden path; its interaction target is (7,7), clear of the HUD and garden footprints.
- The player can hoe a plot, plant a seed, water the plant, return to the existing home entrance to rest, advance one game day, and harvest a mature plant.
- Rest is scoped to the existing home approach tile. It uses the pilot's existing one-stage-per-day crop rule and existing crop moisture flag; it adds no clock, stamina, save field, or economy.
- The existing faucet interaction is an abstract gameplay flag. In this pilot it marks planted plots as watered. It does not establish a real source, pipeline, pressure, flow, or connection to the CIK river.
- Deterministic ambient groundcover and insect movement remain visual-only. They do not add collision or gameplay entities. There are no NPC actors.

## HD art candidate

One native ImageGen call produced an isolated bamboo seedling tray and five cucumber seedlings. The source master is `game-assets/masters/psl02/candidates/nursery-20261207.png` (1536 x 1024 RGBA; SHA-256 `e27b08a525685898a131efeb27a7e90faae6a489ecff6bb878617e99c52e8ba2`). The pilot uses a calibrated 256 x 256 transparent derivative at `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/assets/procedural/nursery.png` (SHA-256 `5a197fe5c10648c6fe473ea0bde0c1f40461bb036f9a6f6ff8621cc8f5c5d5ab`). The derivative preserves the full frame, clears alpha below 12, and scales the object to the pilot's existing one-tile nursery footprint. The hash and dimensions are checked by the pilot's embedded asset manifest when it loads.

The second native ImageGen call produced a 1254 x 1254 RGB tropical village grass surface master at `game-assets/masters/psl02/candidates/grass-surface-20261207.png` (SHA-256 `d1f69806fd3941f23896811c86ee15dd619ff18ab8bb707e6503b62b96cd4a5f`). A CPU-only derivative replaces the pilot's existing 128 x 128 grass material: center-roll, feather the join, and downsample with Lanczos; runtime SHA-256 `311734b6dacd748097490bbfee1d6f444114203f70a97bb3c43775085e640a5c`. The repeated 3 x 3 edge diagnostic has exact 0 RGB boundary difference. Browser render is captured; visual approval remains pending.

The master visual reference remains a composition reference only; it is not cut into runtime parts. Nursery art and the environment as a whole still require owner visual review at rendered desktop and mobile scale. The ground material, trees, house-yard density, and river-edge composition remain visually below that reference.

## Verification

Command: `node scripts/deploy/smoke-psl02-evaluation.mjs <external-evidence-directory>`. The smoke also checks the static lab landing page and its four linked candidate/reference routes.

Observed on 7 December 2026: PASS. The exact browser run loaded 80 player frames, 22 existing environment files, and 355 pilot material/prop files. Core logic: 71 checks. Geometry: 19/19 footprints clear, zero overlap, 48/48 plots reachable, all 13 interaction targets reachable, 814 reachable tiles. Desktop executed hoe → plant → water → rest for three days → harvest, with harvest count 1. Mobile emulation at 390 x 844 exercised the joystick and primary action, with no horizontal overflow. Browser JavaScript errors: 0. Off-origin requests: 0. NPC actors: 0.

The local and deployed runs verify both image manifests and the grass material in rendered desktop/mobile sessions. On the deployed domain, the smoke passed with 71 core checks, 19/19 clear footprints, 48/48 reachable plots, 13/13 reachable interactions, no JS errors, no external requests and zero NPC actors. The root lab landing page and four linked routes returned HTTP 200 anonymously. The deployed grass and nursery response hashes exactly match their runtime catalog hashes. Refreshed screenshots and report are stored in `docs/game-dev/evidence/psl02-evaluation-20261207/`. Physical-device QA and owner visual approval remain pending; this is not a real hydraulic simulation or Official release QA.

## Deployment record

- Vercel Tester project: `prj_ILDAG2g3JDJy9QzkXPZegbJF25e8`; domain: `https://yanzen-fl-tester.vercel.app`.
- READY deployment: `dpl_Dr9gBiu2T6fpcY8uQkGRa3xAWyJH`, promoted from static candidate source commit `731ba92f8d4a404cefa23d92fb93aecb77e7bc74`. The 466-file dry run detected framework `Other`, no build command, and the deployment output had no function artifacts. This static package avoids the earlier project build failure caused by the Hobby plan's 12-function limit.
- The existing stable domain was smoke-tested after promotion: `https://yanzen-fl-tester.vercel.app`. Previous production deployment kept for rollback: `dpl_AYDrbwfqcQMU5ircSdrfLyzz73WQ`.
- Local Docker Tester QA: PASS on 7 December 2026. The `yz-farm-life-tester-426eb97-qa` container served only the static Tester lab from a read-only bind mount on `127.0.0.1:3003:3000`; `PSL02_EVALUATION_BASE_URL=http://127.0.0.1:3003/` ran the existing smoke script against Docker. Results: 71 core checks, desktop PASS, mobile PASS at 390x844, zero NPC actors, zero off-origin requests and zero console errors. Evidence is in the external local directory `YZ-Docker-QA-evidence-426eb97` (desktop and mobile screenshots plus `psl02-evaluation.json`); it is not committed because it is machine-local QA evidence. Host port 3002 was occupied by Windows IP Helper Service, so it was left untouched and the Tester used loopback port 3003.
- Server 7 release-target verification: BLOCKED because the owner-approved `YZ_SERVER7_ORIGIN` is unset. This variable remains reserved for the Server 7 private IPv4 target; local Tester Docker QA uses `PSL02_EVALUATION_BASE_URL` and does not substitute for Server 7 verification. No Server 7 target was modified.
- Official remains blocked by strict motion, fidelity, atomic and visual-approval gates.

## Remaining gates

1. Review the rendered artwork at the deployed desktop and mobile screenshots. The generated assets remain candidates, not approval of the whole scene.
2. Verify the scene at a physical mobile device; only responsive mobile emulation was tested.
3. Set the owner-approved `YZ_SERVER7_ORIGIN` only when verifying the Server 7 release target, then run the isolated QA deploy and smoke. Local Docker Tester QA has passed separately and is not a Server 7 mirror.
4. Run the repository's exact-SHA quality and security checks before any Official promotion. Official stays blocked by the existing strict motion, fidelity, and atomic gates until those gates pass.
