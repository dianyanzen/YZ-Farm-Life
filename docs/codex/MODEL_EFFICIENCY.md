# YCAIES v1.1 — Model efficiency

Status: repository candidate; local Windows validation pending. This tooling does not modify game runtime, assets, deployment or release gates.

## Model policy

GPT-6.2 Sol is the ceiling. Only gpt-6-luna, gpt-6.1-terra and gpt-6.2-sol are permitted. All Astra variants are excluded. Use Standard speed. Choose directly by task complexity and risk; do not spawn agents for trivial work. The named agents in .codex/agents are scoped configurations, not a global enforcement mechanism. The skill cannot guarantee that the current session changes models or prevent manual selection of a forbidden model.

## Repository use

Start a fresh Codex session from this repository after checkout. Select an allowed main model in the supported model picker. Invoke $model-efficiency, or follow the root AGENTS.md policy. Verify each requested agent actually loads and uses its intended model. If the installed client or account cannot access a configured model, stop that route and report the limitation; do not silently fall back outside the whitelist.

## Optional Windows global installation

Before making any local changes, inspect codex --version, current model picker, current configuration, and docs. Copy the skill directory into $HOME/.agents/skills/model-efficiency and the three named TOML files into the agents directory in the effective CODEX_HOME (normally $HOME/.codex). Back up each existing destination before replacement, and review any conflicts; avoid duplicate repo/user skill entries. Do not overwrite config.toml, credentials, MCP, trusted projects, existing agent configurations, or AGENTS.md. Merge the model policy into global AGENTS.md manually after review. Restart Codex and verify discovery. Rollback by restoring the backup or removing only the newly installed files. No installer is executed by this PR.

## Local acceptance tests (NOT RUN)

| Case | Expected |
|---|---|
| Inventory / documentation | Luna or direct deterministic command when cheaper |
| Routine UI / tests | Terra, unless complexity warrants Sol |
| Security / complex debugging | Sol directly |
| Sol fails acceptance tests | Narrow, diagnose, retest; no Astra |
| Unsupported model or effort | Report unavailability; no silent fallback |
| Existing release policy | Unchanged; Docker QA and Vercel gates remain in force |
| Main model mismatch | Recommend supported model change; do not claim automatic switch |
| Agent overhead | Avoid unnecessary delegation; measure parent + child usage |

Record actual model, reasoning effort, before/after five-hour and weekly quota indicators, new/cached input and output token counts when observable, test result, retries, and elapsed time. Use local aggregate logs only; do not commit usage records, secrets, or source content to GitHub. Compare controlled repeated tasks with/without routing and the same acceptance tests. Do not consume extra paid credits solely for a benchmark unless owner authorizes.

For 500-credit scenarios, use verified current Codex credit rates per million tokens: (new input * input rate + cached input * cached rate + output * output rate) / 1,000,000. Check token accounting to avoid double counting cached tokens. Include parent/delegation overhead. Plus's included allowance is not a published fixed credit amount. A controlled observed quota fraction can yield an experimental equivalent only, separately for each reset window; never call it an official balance or guaranteed capacity.

## References

- https://developers.openai.com/codex/subagents/
- https://developers.openai.com/codex/skills/
- https://chatgpt.com/codex/settings/usage

Schema and skill paths checked against official docs on 2026-12-01. Actual account/model availability and live task tests must be verified on the installed client.
