# AI Game Studio: structure and governance

Established 27 November 2026; status refreshed 3 December 2026. This is development guidance, not release approval.

## Purpose

GitHub is the shared source of truth for ChatGPT and Codex. AGENTS.md remains the primary contract. Keep policy in canonical documents and read the domain guidance relevant to the task. Record owner-approved policy changes before release and report conflicts.

## Repository structure

| Concept | YZ Farm Life implementation |
|---|---|
| CLAUDE.md equivalent | AGENTS.md; scoped AGENTS.md only when necessary |
| Markdown rules | AGENTS.md and canonical documents in docs/game-dev |
| Commands and skills | .agents/skills/*/SKILL.md; existing skills and review workflow |
| Agents | .codex/agents/*.toml; scoped read-only reviewers |
| Settings and MCP | .codex/config.toml if needed; separate ChatGPT connection, least privilege, secrets outside Git |
| Hooks | Existing CI checks; local Codex hooks deferred pending trust and testing |
| Local overrides | Personal configuration outside Git, subject to security boundaries |

Vendor references: https://learn.chatgpt.com/docs/build-skills ; https://learn.chatgpt.com/docs/agent-configuration/subagents ; https://learn.chatgpt.com/docs/config-file/config-basic ; https://learn.chatgpt.com/docs/hooks .

Codex configuration does not automatically activate roles in ordinary ChatGPT sessions. ChatGPT reads GitHub explicitly. Delegate only when a specialist improves the result.

## Working model

Follow AGENTS.md §1A for autonomous implementation. The parent agent owns delivery and may run independent tasks in parallel. Unavailable reviewers, hosted CI or live access do not prevent safe engineering work; record their actual impact. Use one work order to track evidence and blockers.

A01 v2 artwork was produced through owner-approved image generation, with technical admission, runtime preparation and QA handled by the development pipeline. The existing GLB renderer is an experimental alternative for individual frames. The new HD chibi direction requires separate visual calibration before production. Visual approval cannot be replaced by dimensions or hashes. [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10) remains active; #5 is historical. PR #19 has merged into main as an unreleased source candidate. Main is the permanent source branch; qa-evidence is evidence only.

## Skill routing

- Artwork: yz-farm-atomic-assets and yz-farm-art-director; follow the asset and scale standards in AGENTS.md.
- Dialogue: humanizer and yz-farm-dialogue; Warga: yz-farm-encyclopedia; cutscenes: yz-farm-cutscene with explicit production approval.
- Gameplay, security and QA: yz-farm-quality-review. game_reviewer and security_reviewer may work in parallel; use visual_reviewer for visual changes.
- Deployment: yz-farm-deployment and docs/DEPLOYMENT_POLICY.md. Automatic deployment is disabled.
- Developer documentation: humanizer and docs/game-dev/DOCUMENTATION_STANDARD.md. English documentation does not change Indonesian game text.

The parent agent integrates findings, implements fixes, runs tests and reports results. Reviewers do not edit or deploy. Never share secrets or real player data with reviewers.

## Delivery and evidence

Analyze, design, implement, test, review and document. Deploy and verify only when authorized and required gates pass. For documentation-only changes, inspect the diff, links and configuration as applicable and use [skip vercel]. Record base/head SHA, commands, actual results, unrun tests, risks and rollback. Configuration alone does not prove success.

The old migration branch and legacy aliases are historical. Use the verified main revision and the two existing Official/Tester targets defined in the deployment policy. Verify targets before release, without delaying independent coding or testing. Do not change aliases or configuration without authorization.

## Enforcement

Markdown instructions and reviewer roles are not security sandboxes. Connector permissions, RLS, approval, branch protection and CI are separate controls. Avoid broad access, deployment hooks, MCP credentials and environment changes without demonstrated need and verification. Evaluate skills on relevant gameplay, asset and save scenarios before claiming effectiveness. Remove redundant instructions only after review.
