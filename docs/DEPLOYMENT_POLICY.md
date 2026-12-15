# YZ Farm Life deployment policy

## Operation Finish PSL-02 | 15 December 2026

The owner's 15 December Master Work Order for final integration authorizes controlled manual deployment to the existing Vercel Tester and Official projects during this cycle. It supersedes the temporary 13 December Vercel freeze only for the manual stages and targets defined in that work order. It does not waive any deployment gate or authorize Git auto-deployment.

- Tester may receive only a scoped, rights-cleared, anonymous and database-free candidate after its build, security and desktop/mobile smoke checks pass. Use the existing Tester project and preserve rollback.
- Official remains blocked until the exact final `main` SHA passes all mandatory release gates, including strict assets, owner visual approval, security, `npm ci`, `npm run qa:release`, and Docker login/gameplay/save verification. Stage and verify before promotion.
- Do not create projects, domains or public aliases. Do not change production player data, database schema, RLS or credentials. Keep automatic Git deployment disabled and use `[skip vercel]` on integration commits.

## Historical cycle restriction | 13 December 2026

Issue #10 froze all Vercel activity for the previous cycle, including Tester, previews and settings. The 15 December owner work order supersedes that temporary restriction for its specified manual deployments. The earlier cycle's other safety rules and all release and owner review gates remain in force.

Project Lab owns HD visuals and placement. The shared game model owns mechanics and saves. Use individual HD pixel art files, cardinal buildings, a mobile D-pad without a virtual joystick, keyboard and pointer input, compact controls below the world and contextual help in YZ Phone. These decisions override earlier conflicting guidance for this cycle.


Last reviewed: 15 December 2026. The standalone game migration began on 26 November 2026. This policy governs current deployments; historical project names and migration branches do not override it.

## Permanent targets

The owner's 1 December decision establishes exactly two permanent Vercel endpoints.

| Target | Domain | Project ID |
|---|---|---|
| Official | https://yanzen-fl.vercel.app | `prj_NShhHPImzY1zNXHRksrYAOHGYkJ5` |
| Tester | https://yanzen-fl-tester.vercel.app | `prj_ILDAG2g3JDJy9QzkXPZegbJF25e8` |

Use controlled manual deployments. Do not create additional game projects, public domains or aliases. Vercel's automatically generated internal deployment URLs are not promoted public endpoints. Disable Git auto-deployment and routine previews. Keep experiments under `/lab` on Tester. The agricultural administration project remains separate and must not be changed.

The historical `yanzen-e-farmer-staging.vercel.app` redirect is not an approved game endpoint. Audit authentication and user dependencies before retiring any legacy alias. Verify target ownership and the current project configuration before deployment.

## Tester

Tester may host experimental prototypes, dummy data and candidates that have not passed the Official release suite. Require a successful scoped build, security review, anonymous smoke testing and clear experimental labeling. It must be public, static or client-only, without application login, Vercel authentication or passwords, any database (including QA Supabase), production APIs, credentials, real player data or production saves. NPCs, inventory, economy, quests and saves use synthetic fixtures; state remains in memory or a Tester-specific browser namespace. Do not import production authentication or database modules. Verify publication rights for assets and confirm zero database requests. Do not expose planning-only playable areas or spoilers. Report Tester availability only after actual deployment and domain verification.

Tester-first candidate QA (6 December, owner decision): use the existing Vercel Tester as the primary public visual and functional review environment for buildable HD replacement candidates, including actual shared game runtime components when isolated with synthetic fixtures. A full Official release PASS is not a precondition for scoped Tester builds. Execute build-time portable Chromium/Playwright or another authorized browser runner; require scoped build, security, publication rights and anonymous smoke checks before assigning the stable Tester domain. Preserve rollback, exact source SHA(s), test scope and owner visual approval separately. Tester stays anonymous, client-only, without production auth/database modules, APIs, secrets or real saves. No additional permanent project/domain, automatic Git deployment, or release-gate waiver. Do not claim a lab or module test proves full runtime parity. Official remains gated; Docker remains isolated QA. This clarifies historical Issue #10 Vercel restrictions as Official-only.

## Docker and Official

The owner's 29 November decision allows Docker internal DEV/QA to run buildable candidates before full release validation. [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10), successor to closed Issue #5, tracks release remediation. An issue does not automatically start a Codex session.

Docker candidates must use a clean checkout, exact SHA labels, `QA_CANDIDATE` status and explicit `YZ_DOCKER_BUILD_MODE=qa` (Next build without running the full suite first; compilation and type checking remain required). Use isolated QA environment variables and accounts. When the browser-visible and server-internal Supabase URLs differ, set `NEXT_PUBLIC_SUPABASE_COOKIE_NAME` to the same stable value at image build and runtime so both clients read the same session cookie. Never expose production player data, service-role keys, alter schemas/RLS or reset saves. Preserve the previous image and rollback path. If the candidate fails to build, diagnose and repair it; an isolated internal dev server may support diagnosis. Run independent tests even if an earlier strict gate fails. Record SHA, smoke outcomes and PASS, FAIL, BLOCKED or NOT RUN. Docker may remain ahead of Official for QA; roll it back if it is unusable or endangers data.

Official accepts only the final main SHA after all mandatory release gates pass: asset motion, fidelity, atomic compliance, visual approval, security, `npm ci` and `npm run qa:release`, and Docker smoke/login/save. A required FAIL, BLOCKED or NOT RUN prohibits Official deployment, including preview or staging. Do not fabricate results or disable validators. Repeat final QA if the SHA changes. After a successful release, both Official and Docker must report the same SHA; Docker may advance in the next QA cycle.

### Internal HTTP origin

Read `YZ_SERVER7_ORIGIN` from the owner-approved local environment (HTTP, private IPv4, port 3002; game at `/game`). This variable identifies Server 7 only: never set it to localhost, commit its actual value, or use a fallback. Stop Server 7 target verification when it is unset. Internal HTTPS is not required. Do not request a certificate, CA, domain or reverse proxy merely to satisfy a release check. Vercel continues to use HTTPS and normal TLS verification.

For local anonymous PSL-02 Tester Docker QA, do not use `YZ_SERVER7_ORIGIN`. Use the checked-in `compose.psl02-qa.yml`, which serves only static files from `experiments/pasirluyu-hd-vertical-slice/tester-lab`. The host source stays editable and its read-only container mount reflects edits immediately; no image rebuild is needed. The container itself has a read-only root filesystem, runs as a non-root user, drops Linux capabilities, and publishes only on loopback. In PowerShell:

```powershell
$env:PSL02_HOST_PORT = '3006' # Use 3002 when free; otherwise choose another free local port.
$env:PSL02_CONTAINER_NAME = 'yz-farm-life-psl02-qa'
docker compose -f compose.psl02-qa.yml up -d
$env:PSL02_EVALUATION_BASE_URL = "http://127.0.0.1:$env:PSL02_HOST_PORT/"
node scripts/deploy/smoke-psl02-evaluation.mjs
```

If the port or container name is occupied, choose a new value; do not stop or replace unrelated containers/listeners. To stop only this QA container, run `docker compose -f compose.psl02-qa.yml stop psl02-static-qa` with the same `PSL02_HOST_PORT` and `PSL02_CONTAINER_NAME` values. The smoke runner validates the landing page, linked routes, gameplay, desktop/mobile behavior, console errors and off-origin requests. This local Tester check has no application login, database, production API, credentials or real saves; it is not Server 7 release verification and does not prove authenticated `/game` behavior.

`YZ_SERVER7_ORIGIN` remains reserved for the owner-approved Server 7 private HTTP origin at port 3002. It must never be repurposed for localhost. The local Docker origin is configured separately with `PSL02_EVALUATION_BASE_URL`.

HTTP does not encrypt traffic. Restrict Docker to the trusted LAN and use non-production QA accounts. Do not weaken authentication, cookies, RLS, origin checks or Vercel TLS. Verify the exact configured origin without redirects, compare SHA and roster, and test gameplay, login and saves. Report actual authentication or secure-context failures.

## Server 7 Docker MCP Gateway

Server 7 uses Docker Desktop 4.99.0, Engine 29.9.3, the `desktop-linux` context and MCP Toolkit v0.44.3. Codex and VS Code point to the `ai_coding` profile over stdio. Keep image signature verification and secret blocking enabled. Keep credentials in Docker Desktop's configured credential store and keep profile backups, raw tool output and diagnostic logs local. A client registration or successful image signature check alone does not establish that its tools respond.

If gateway startup fails after a filesystem configuration change, back up the profile with `docker mcp profile export ai_coding <local-backup-file>`. On v0.44.3 the active profile is in `%USERPROFILE%/.docker/mcp/mcp-toolkit.db`. Use the SQLite online backup API for a consistent database snapshot while Docker Desktop is running. The catalog schemas for `desktop-commander.paths`, `git.paths` and `markitdown.paths` require arrays of strings. Pass structured values with a Windows-safe argument boundary. Windows PowerShell 5.1 can strip embedded quotes from arguments to native executables.

```python
import json
import subprocess

paths = json.dumps([r"C:\absolute\path\to\dedicated-yz-checkout"])
keys = ("desktop-commander.paths", "git.paths", "markitdown.paths")
command = ["docker.exe", "mcp", "profile", "config", "ai_coding"]
set_args = [arg for key in keys for arg in ("--set", f"{key}={paths}")]
get_args = [arg for key in keys for arg in ("--get", key)]
subprocess.run(command + set_args, check=True)
stored = json.loads(subprocess.check_output(command + get_args + ["--format", "json"]))
assert stored == dict.fromkeys(keys, json.loads(paths))
```

Use native Windows backslashes so v0.44.3 translates the target to a Linux container path. Scope each bind to a dedicated YZ checkout with no credentials or unrelated repositories. Set `MCP_GATEWAY_DOCKER_BIND_ALLOWED_PATHS` to that exact host directory in each client's gateway environment and in the shell for direct tests. The gateway defaults those binds to read-only. Check actual container bind targets and permissions and use harmless in-scope and out-of-scope fixtures to verify the boundary. If GitHub and GitHub Official register duplicate tool names, back up the gateway configuration and run `docker mcp feature enable tool-name-prefix`. This setting applies to all gateway runs and changes exposed names to forms such as `github__get_file_contents` and `github-official__get_file_contents`. Preserve both GitHub servers. Verify which backend handles a call when tool names overlap. Run `docker mcp gateway run --profile ai_coding --dry-run`, then verify `initialize`, `tools/list` and an actual benign `tools/call` through each client. When cold startup pauses after image verification, check for pinned image downloads before restarting. Use `docker inspect` with selected fields and `docker stats --no-stream` for QA resource evidence.

On 7 December 2026, the three stored values were repaired and verified as arrays. The prefixed gateway initialized over stdio and listed 165 tools. Sequential Thinking invocation passed through the Codex CLI, Codex Desktop bundled app-server and VS Code Codex extension backend. GUI invocation was not verified. Direct MCP calls read the YZ repository through both GitHub servers and exercised local Git, Desktop Commander, Context7, MarkItDown, public Docker Hub and headless Chromium. Docker inspection confirmed a read-only project bind, and a probe outside the bind returned path not found. Docker Hub account lookup and Google Maps reported missing or invalid credentials. The existing internal port proxy for the approved origin forwarded to an unavailable loopback port and the HTTP probe reset. The isolated read-only Tester container used a different loopback port and returned HTTP 200. At PR #25 head `7287f5791b2fb2beaf6a4587c37b265d975fd6b5`, desktop and mobile smoke passed, with 75 core checks, 48 reachable plots, a connected 30-tile footpath with zero conflicts and zero off-origin requests. The smoke report SHA-256 is `3e647f89330543a6c72a1ac420f78820c667fe173705c1adae1cebd6a9a1a7ee`. This evidence covers the anonymous static lab.

## End-to-end release authorization

An owner instruction explicitly requesting implementation through deployment authorizes the scoped cycle: analysis, design, production, implementation, testing, remediation, review, commit/push, integration, final-SHA QA, controlled deployment, verification and documentation. See [END_TO_END_RELEASE_WORK_ORDER.md](game-dev/END_TO_END_RELEASE_WORK_ORDER.md).

Do not request routine confirmations or stop at a READY build. Continue independent authorized work, escalating genuine blockers. Mandatory approvals, branch protection, access boundaries, data safeguards and planning-only restrictions remain in force. Analysis-only tasks are read-only; documentation-only changes use [skip vercel] and do not deploy.

## Release gates

1. Confirm the game-only boundary. The candidate must not expose farm/admin entry points; debug-route pruning applies only to the dedicated Vercel checkout. Preserve shared components, historical SQL and assets pending dependency review.
2. In a clean Server 7 candidate checkout with Node 24, run `npm ci` and `npm run qa:release`. This covers game-boundary auditing, type checking, asset indexes and quality, game tests (including save/RLS and assets), Canvas/Phaser browser checks, roster, lint and Next build. Hosted `npm run qa:check` is supplementary. Preserve exact-SHA logs, screenshots, save-regression evidence and separate authenticated smoke evidence.
3. Preserve accounts, RLS, `yz_game_saves`, environment configuration, the canonical 248-character roster and rollback. Do not migrate or reset the live database during repository separation.
4. After applicable QA and final integration, prepare the Official candidate using `npm run build:vercel:game-playtest` with `NEXT_PUBLIC_YZ_GAME_PLAYTEST=1`. Verify project ID, revision and alias. Stage without assigning the public domain until candidate checks pass.
5. Retain one live deployment and two rollback candidates as a target. Do not remove deployments without authorization and alias review. Verify actual live status before claiming deployment.

Source consolidation is governed separately from release authorization.

## Reproducible QA

Use a clean checkout isolated from live services, without production credentials. From the repository root in Bash:

```bash
set -euo pipefail
test -z "$(git status --porcelain)"
sha="$(git rev-parse HEAD)"
log="$(mktemp "${TMPDIR:-/tmp}/yz-qa-${sha:0:12}-XXXXXX.log")"
{
  printf 'QA SHA: %s\n' "$sha"
  node --version
  npm --version
  npm ci && npm run qa:release
} 2>&1 | tee "$log"
printf 'QA PASS: %s; log: %s\n' "$sha" "$log"
```

Keep logs outside the repository and redact sensitive material before sharing. Nonzero exit status blocks the gate; diagnose before retrying. `qa:check` does not deploy, mutate the live database or perform the production build. `qa:release` adds Next build after type checking and game tests, without repeating them. Do not prune Vercel routes in the QA working checkout.

Browser fixtures do not prove live login/save. When Actions reports startup_failure with zero jobs, mark hosted QA NOT RUN and require complete Server 7 evidence for the same SHA. Inspect required checks and branch protection before integration; never disable them automatically. Do not place a runner with LAN or secret access on untrusted PR workflows.

Use the existing Auto QA Evidence workflow where applicable. Publish only allowlisted, sanitized summaries to `qa-evidence`, never raw logs, private files or credentials. The tested SHA and evidence commit are different.

## Controlled Official promotion

Use the same tested full SHA for both targets. Prepare the Docker package and stage the existing Official project with:

```sh
vercel deploy --prod --skip-domain --project prj_NShhHPImzY1zNXHRksrYAOHGYkJ5 --scope dianyanzens-projects
```

Pass the tested SHA to both runtimes as `YZ_RELEASE_SHA`. Preserve the active deployment and package for rollback. Test roster, login and save on candidates before promotion. Do not assign Official traffic until mandatory checks pass. After activation, verify:

```sh
node scripts/deploy/verify-mirrored-release.mjs <full-sha> https://yanzen-fl.vercel.app/game "$YZ_SERVER7_ORIGIN/game"
```

The check must fail if either target reports an incorrect SHA or the roster of 248 is not ready. Roll back a failed Official promotion and any unsafe Docker candidate. Verify authenticated login and save separately with QA accounts. Run checks from an authorized machine that can reach both targets.

When Docker uses port mapping or a reverse proxy, set `YZ_GAME_PUBLIC_ORIGIN` to the exact player-facing origin, including protocol and port, with no path or trailing slash. Save and reset enforce this origin. A private LAN alias may be added through `YZ_GAME_ALLOWED_ORIGINS` as a comma-separated list of exact origins; keep this value in the local runtime environment and never commit it.

Browser Auth uses the same-origin `/supabase/auth/v1` route. The route forwards only the game's allowlisted Auth methods to `SUPABASE_URL_INTERNAL` (or the configured public Supabase URL when no internal URL is set), checks the request origin, bounds request bodies and does not expose Supabase response cookies. Keep the Supabase host port private; LAN clients should contact the game origin only.

## Password recovery

Before making any authorized Supabase Auth configuration changes, verify the current redirect allowlist and Official recovery route (`https://yanzen-fl.vercel.app/login?mode=recovery`) as well as any still-required legacy redirects. The internal Docker origin comes from the approved environment. Do not add or remove redirects without authorization. The reset email template must use the Supabase confirmation URL and forward the intended redirect. Configure SMTP and verify public email delivery with a QA account when applicable. PKCE recovery requires the browser that initiated the request because it retains the verifier.

Before promotion, ensure agricultural domains are not attached to the game and legacy Git integrations cannot take over the Official domain.

## Historical migration and source exceptions

The agricultural application `dianyanzen/Yanzen-E-Farmer` is hibernated, not deleted. The game repository is now public; the migration record originally described a private repository, 76 matching branches, baseline `982fb5d`, `migration/game-only-20261126` and `qa/merchant-visual-20261126`. The former staging name, alias and agricultural project are historical references, not active targets. Code separation does not physically separate databases.

- 28 November 2026: one-time source consolidation authorized before full QA. See [MAIN_SOURCE_CONSOLIDATION_20261128.md](game-dev/MAIN_SOURCE_CONSOLIDATION_20261128.md).
- 29 November 2026: one-time Work Order #5 / PR #9 source consolidation (reviewed head `add8ef995b7b01bcb590bc1ca1dbdd949d7a1d81`). Historical blockers included hosted QA NOT RUN, strict asset gates, sitting artwork and 25 height exceptions among 84 candidate exports. Issue #5 is now closed and superseded by #10.
- 3 December 2026: owner-authorized source-only consolidation of PR #19 merged candidate `df8d55d` at `ba1486f`. Main remains UNRELEASED_CANDIDATE. Latest documented strict failures are not resolved by that merge. Final native QA, login/save and visual approval remain unverified; Issue #10 stays open.

These exceptions preserve history, branch protection, data and planning-only boundaries. They do not permit deployment or establish a permanent waiver of integration QA. Never force-push or treat an unreleased source merge as release approval.
