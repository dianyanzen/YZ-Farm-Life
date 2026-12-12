# Executor staging

Owner authorization covers a non-administrator executor account and ACLs within its dedicated workspace. Initialize-Executor.ps1 creates YFL-Astra-Executor disabled and C:\YFL-Astra-Executor only if neither exists. Random password is not persisted. No key, scheduler, owner account, parent ACL, firewall or antivirus setting is changed.

SYSTEM and Administrators retain FullControl. Executor receives root read/execute without inheritance, workspace/runtime Modify and tools read/execute. Controller grants no executor access. Parent inheritance is disabled at creation. No group membership is intentionally added; unexpected membership fails with the account disabled. Private provisioning.json records the SID. Partial failures preserve evidence; inspect before retry.

Run the reviewed script through Windows UAC. A non-elevated invocation must reject before mutation. This stage does not establish isolation: Everyone and Authenticated Users permissions elsewhere still apply. Do not enable the account, copy credentials or remove Assert-ExecutionIsolation until restricted execution and negative canary tests pass. Do not grant owner profile access to reuse the owner's CLI installation.

GitHub credentials stay in the controller identity. Provision ClassAI credentials only after negative access checks, in the isolated runtime; never copy owner auth.json, runtime tree, Git configuration, hooks, MCP configuration or environment wholesale. No ClassAI key is copied by this script. Token accounting remains observational, not a hard cap.

Rollback: use elevated Windows administration; compare account SID with the private provisioning record, disable that exact account, stop only its processes and verify none remain. Remove the account only after SID verification and review. Preserve workspace and evidence; no recursive deletion is provided. No user profile is created by this staging script; any later profile deletion requires separate review. No scheduled task or logon-policy change requires reversal.

Remaining gates: native account/ACL checks; restricted token or equivalent host boundary; negative tests with synthetic canaries instead of real secrets; process-tree containment/termination; crash recovery; duration/retry/token checks; synthetic GitHub–ClassAI–GitHub execution; final security review. Scheduler and unattended execution remain disabled pending separate activation approval.
