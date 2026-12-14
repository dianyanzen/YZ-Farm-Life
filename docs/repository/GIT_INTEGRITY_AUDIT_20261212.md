# Git integrity audit, 12 December 2026

Status: FAIL for the local object store; repair not attempted. Read-only checks confirmed missing tree `ba2e083c053a066dcfc6f0e9cf48b07018869ea2`. This is consistent with the previously reported `geometric-repack` failure, but it does not establish how the object was lost. Return to [project progress](../3d/PROJECT_PROGRESS.md).

## Measured findings

- `git fsck --full --no-reflogs --no-dangling` returned nonzero (10 in the captured native invocation). It reported an invalid cache-tree pointer in the linked `YZ-Farm-Life-main` index and a broken link from tree `d7881bec7b5d1e33c86993a4fa1c67d876141d67` to the missing tree.
- `git ls-tree d7881bec7b5d1e33c86993a4fa1c67d876141d67` identifies the missing child as `A01-v2`; traversal places its parent at `game-assets/candidates/characters`. The sibling `npc-motion` tree exists.
- `git rev-list --objects --all --missing=print` lists the missing object. Read-only traversal of all 124 local refs (101 distinct tips) found it in ancestry reachable from 56 refs / 38 distinct tips. [Exact affected refs](evidence/git-missing-object-refs-20261212.json) include local and remote-tracking `main`, the integration branch, PR #33's branch and the remote-tracking PR #21 branch. A remote-tracking name is a local ref; this does not prove GitHub's object store is damaged.
- Current `main` contains a different, readable A01-v2 tree, `3d5515863eead7155d1bb8ddfc7c927a4c25a424`. The new worktree checked out its 6,752 tracked paths successfully. This does not repair the missing historical tree.
- The audit enumerated 38 worktrees; 24 showed dirty entries, including the new audit worktree. [Worktree inventory](evidence/worktree-inventory-20261212.json) preserves branch/HEAD and filename-only status. No existing worktree was reset, stashed, switched, removed or repaired.

Queries for `maintenance.strategy`, `maintenance.auto` and `gc.auto` returned no configured values in the audited checkout. No maintenance command was run. Worktree creation and the cleanup commit use command-local `-c maintenance.auto=false -c gc.auto=0`; no persistent Git configuration is changed.

## Consequences and next decision

Historical path logs and repack can fail when they traverse the missing tree. The failure must remain visible; a successful checkout, commit or incremental push is not an integrity PASS. The cleanup diff is based on the readable main tree and introduces only documentation and audit evidence.

Keep all affected refs and local indexes. Before any future retirement or maintenance, preserve the affected worktree/index, obtain an independently verified copy of the missing object from an intact clone or trusted remote, verify its object ID and ancestry, then rerun full integrity checks. That is a separate repair task. Do not reconstruct the object from guessed asset content, delete refs to silence the error, run gc/prune, force-push or rewrite history. The current task authorizes diagnosis only.

The published inventories omit host absolute paths and file contents. Raw fsck output remains local. Remote object availability and the cause of the loss were not established by this audit.
