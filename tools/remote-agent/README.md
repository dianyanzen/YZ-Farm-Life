# Remote Agent prototype

Status: incomplete, disabled, not approved for unattended execution.

Issue #10 is the control issue. Commands must occupy the complete body of an unedited owner comment: `/astra run` followed by a newline and task text. Controls use `/astra pause`, `/astra cancel`, `/astra resume`, or `/astra done`, followed by a newline and the original task comment ID. Cancelled tasks cannot resume. A new comment is required. `done` is accepted only after review.

The identity probe comment 7433264301 is never a task. REST verified user ID 24239933, app ID 1144995, slug chatgpt-codex-connector and the supplied challenge. Integration authorization checks both user and app; the example keeps it disabled. A comment submitted through another app is rejected even if its user ID matches the owner.

Files:

- Policy.ps1: identity, command syntax, runtime and state helpers.
- Worker.ps1: one-shot polling, exclusive lock, conservative recovery, bounded public status reports.
- Run-ClassAITask.ps1: isolated child invocation using the existing ClassAI runtime.
- Schedule.ps1: optional disabled scheduled task; no task has been registered.
- Test-Worker.ps1: offline policy, persistence, locking, runtime rejection and parsing checks.

Use a dedicated existing development worktree. Keep configuration, credentials, logs and state outside every checkout. Windows Credential Manager is supported through Git's credential helper; prompts are disabled and values remain in memory. An optional DPAPI PSCredential file is supported. Never commit either credential form. Private-directory ACLs must be verified before use.

The example configuration has placeholder paths and Enabled=false. RuntimeDigest must match reviewed config.toml plus catalog.json. The scheduler and Poll require a local activation-approval.json containing OwnerApproved=true, Security=PASS, EndToEnd=PASS and the exact ConfigDigest. Do not create that approval until its assertions are established. The child uses on-request approval and workspace-write; permissions failures must remain failures. No bypass or automatic trust option is used.

Run offline checks with `powershell -NoProfile -File tools/remote-agent/Test-Worker.ps1`. Current tests pass. They do not establish sandbox isolation, a safe arbitrary-task executor or live readiness.

Outstanding security and operational gates:

- Test actual child timeout, cancellation, restart/crash windows, reporting failures, duplicate submissions and full GitHub-to-ClassAI-to-GitHub behavior.
- Verify private ACLs and the native sandbox prevents access to worker state, credentials and unrelated checkouts. Environment filtering alone is not a credential boundary.
- Review project/user hooks, MCP configuration and inherited tooling before activation. Runtime digest detects changes but does not establish safe configuration contents.
- Verify GitHub scopes and least privilege. Existing owner credentials are powerful; prompts are not access controls.
- Token budget is checked from completed-turn usage after execution. It is not a hard streaming limit; timeout is the execution bound.
- The schema reports model-claimed tests, not independently verified test results. Detailed prose stays local; public comments contain bounded status fields only.
- Current label updates replace the fetched issue label list and may race another editor. Correct this before activation.
- A reporting failure can leave public status behind local state. Durable report reconciliation remains required.
- Interactive scheduled-task logon requires the Windows account to remain logged on. No service installation or password storage was performed.

No automatic merge, push, deployment, asset deletion or production approval is authorized by this prototype. Human review remains required. Never mark the security gate PASS on the strength of offline tests alone.

## Security continuation

Execution is now blocked in Worker.ps1, Run-ClassAITask.ps1 and Schedule.ps1 by Assert-ExecutionIsolation. The prototype has no implemented isolated executor; configuration or activation approval cannot waive this block. The existing child design runs under the credential owner's Windows account. Environment exclusions alone do not prove protection against account-scoped secrets. No attempt was made to read secrets through a sandbox or defeat its restrictions.

New checks only: Test-SecurityBoundaries.ps1 passes duration, attempt and token boundary fixtures and verifies the execution gates. These are policy checks, not native process-tree or live end-to-end tests. Existing passing tests were not repeated. Runtime token threshold now includes equality; accounting still occurs after completion and is not a hard spend cap.

Status label writes now add/remove only owned status labels rather than replacing every issue label. Live concurrent reporting and durable recovery still require testing.

Final security review: BLOCKED, not PASS. GitHub–ClassAI–GitHub synthetic execution, native process termination/recovery, strict token enforcement and full reporting recovery remain incomplete. A separate restricted Windows executor identity or approved isolated environment with a credential broker is required before testing real credentials. Creating accounts, changing ACL/access policy, or installing an isolation service requires owner authorization under AGENTS.md. No scheduler registration, activation or deployment performed.
