---
name: model-efficiency
description: Route Codex tasks by complexity, risk, and measured cost; use deterministic tools first, optimize context, and escalate only within Luna, Terra, and GPT-6.2 Sol. Apply to coding, QA, analysis, and repository maintenance.
---

# YCAIES v1.1 — Adaptive Model Efficiency

## Owner policy
Allowed model IDs: `gpt-6-luna`, `gpt-6.1-terra`, `gpt-6.2-sol`. Maximum: GPT-6.2 Sol. All Astra variants and other models are forbidden for new sessions, delegates, fallback, and escalation unless the owner explicitly changes this policy. Do not claim enforcement by the skill itself: if the running model cannot be verified or changed, report the limitation and recommend the appropriate supported session/model selection. Never silently select a different model.

## Routing
Classify before acting; use the lowest capable tier, not a mandatory cheapest-first ladder.
| Tier | Model | Initial effort (if supported) | Examples |
|---|---|---|---|
| E | gpt-6-luna | low/medium | inventory, summaries, routine Git, mechanical validation |
| S | gpt-6.1-terra | medium | routine implementation, tests, UI, small refactors |
| X | gpt-6.2-sol | medium/high | architecture, difficult debugging, security, visual QA, cross-module changes |

Use a script instead of inference for deterministic checks. For trivial tasks complete directly if spawning a delegate would cost more. For independent substantial work, use an explicit named custom agent with verified model configuration when supported. A delegate's model is not the main session model. Do not claim the main model has switched; use a documented session change or a new explicit-model session when required. Verify model IDs and supported reasoning levels against installed Codex and account access; fail closed on unavailable or unknown model selection.

Escalate on failed acceptance tests, material uncertainty, or discovered complexity; don't blindly repeat. If Sol at the highest supported effort cannot resolve a task, narrow the problem, reproduce, inspect evidence, and report remaining blockers. Never escalate to Astra.

## Context and credit efficiency
- Default Standard speed; Fast only with explicit user request.
- Reuse current evidence, inspect targeted files/diffs, cap irrelevant command output, checkpoint long work, avoid repeated scans.
- Avoid parallel agents unless work is genuinely independent and benefit exceeds orchestration cost. Include parent and delegate usage in estimates.
- Never reduce required QA, security checks, approval gates, or release standards for cost savings. Existing repository policies remain binding.
- Never purchase credits, enable automatic top-ups, change plan, or access production secrets to optimize usage.

## Evidence and reporting
Report chosen tier, actual model/effort only if observable, why escalation occurred, acceptance tests and outcomes, and practical next efficiency recommendation. Record aggregate new input, cached input and output tokens when exposed; do not log prompts, secrets, personal data or source code. Estimate credits only from verified dated Codex credit rates, not API dollar prices. Unknown usage remains unknown. Included Plus allowance is not a published fixed credit balance; estimate separately for five-hour and weekly windows with controlled trials and no concurrent use or resets. Never present estimates as official quotas.

See `docs/codex/MODEL_EFFICIENCY.md` for installation, verification and benchmark scenarios.
