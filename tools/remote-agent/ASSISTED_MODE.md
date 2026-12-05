# Assisted mode decision — server inventory

Read-only inventory at base 38c33afc: Windows Server 2025 Standard Evaluation (10.0.26100); Hyper-V Installed, hypervisor present, vmms/vmcompute running. Containers feature Available (not installed). Docker daemon 29.9.3 is Linux Docker Desktop; available images are YFL application QA images, not isolated executor images. No dedicated executor VM was identified by the accessible virtualization inventory. WSL listed docker-desktop only. No roles, network settings, reboot or container changes performed.

| Option | Actual readiness | Decision |
| --- | --- | --- |
| Windows Restricted Token | Native mechanism available through Codex; full filesystem/credential/network boundary and process containment not verified | Insufficient evidence for unattended executor |
| Hyper-V isolated Windows container | Hyper-V installed, but Windows Containers absent and daemon Linux | Requires infrastructure changes outside current scope |
| Dedicated VM | Hyper-V present; no ready executor guest identified | Guest provisioning/toolchain would add infrastructure |
| Existing Linux Docker | Daemon available; only application images identified | Do not reuse application images or host credentials; Windows CPU Worker venv is not portable |
| Assisted interactive session | Existing ClassAI launcher and Windows tools | Selected fallback; no unattended security claim |

Host Node.js 24.22.1, Python 3.12.10, Codex CLI 0.172.0 and existing CPU Worker venv are available. Presence does not prove every CPU package or guest compatibility. Existing ClassAI runtime identity evidence is reused; no inference was needed for inventory. No dedicated executor key is provisioned. Restricted-token isolation is not inferred from the CLI sandbox label.

## Assisted workflow

Controller fetches Issue #10 comments through authenticated GitHub REST with pagination and saves a private JSON snapshot: Repository, Issue=10, Comments. Preserve original API fields; do not let task authors supply identity metadata. Show-AssistedQueue.ps1 accepts this trusted controller snapshot and emits JSON records only. Native owner commands are eligible; integration commands remain disabled. Identity probe, edits and unauthorized actors are rejected by existing policy. Deduplication is per snapshot only. Snapshot is not live reauthorization: refetch selected comment and compare digest before proceeding.

Human selects one task and explicitly supplies its text to the existing Start-ClassAIAstra.ps1 interactive session in the chosen worktree. Do not pipe queue output to a shell, invoke commands automatically, or reuse autonomous Worker.ps1. Keep normal on-request approvals and inspect requested changes. Credentials remain in their existing controller/session contexts; this fallback does not create an executor or claim credential isolation. Human cancellation uses the interactive session controls; there is no unattended crash retry.

After reviewing the diff and actual test results, controller posts a bounded checkpoint to Issue #10. Never post raw logs, paths, tokens or model output without review. Token usage is reported when exposed, not enforced as a hard cap. Existing automated worker and scheduler remain blocked. No activation approval is created.

P1 mandatory unattended security gates and P2 isolated synthetic GitHub–ClassAI–GitHub remain NOT RUN/BLOCKED. Assisted queue presentation test is not an end-to-end inference test. Resume unattended work only when a suitable isolated environment and dedicated credentials exist; do not expand infrastructure solely to remove this blocker.
