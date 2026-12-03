# Documentation and editorial standard

Effective 3 December 2026.

## Language boundary

English is the standard for repository documentation, README files, technical guidance, agent skills, architecture notes, development comments, issue descriptions and pull requests. Use natural, professional prose that is appropriate for the reader.

The game remains Indonesian-language. Preserve all player-facing dialogue, narrative, quests, menus, HUD, notifications, tutorials, cutscenes, item labels, YZ Phone, Warga and Kronik content. Sundanese phrases, place names, character names and cultural terms remain unchanged. Quoted game examples in English technical documents retain their original wording. A documentation edit must never translate or rewrite game content by implication.

Character Bible files and fictional story material require content-boundary review: translate only technical scaffolding where appropriate; retain the narrative itself. Do not expose private records or spoilers.

## Editorial workflow

Apply [Humanizer](../../.agents/skills/humanizer/SKILL.md) to developer prose. State facts directly, preserve the author's voice, remove repeated status commentary and generic promotional language, and distinguish decisions from implementation and measured results. Preserve commands, paths, IDs, numeric contracts, hashes, dates, quoted evidence, metadata keys, citations and license notices. Update obsolete operational instructions only when the current policy or verified source supports the correction.

Read the complete file before rewriting it. Preserve dated historical evidence as historical; do not rewrite a failed result into a pass. Keep third-party notices and license texts intact. Do not invent project adoption, test outcomes or release status.

## Repository safety

Use a documentation-only change set when possible. Review the diff, internal links and affected skill front matter. Keep runtime source, public game content, data catalogs, assets, saves, database and deployment configuration unchanged during this editorial pass. Technical code comments may be translated in a separate reviewed change when their non-player-facing role is confirmed.

Main is the permanent source branch; QA evidence is a separate ref. The current source candidate is unreleased. Never interpret copy editing as approval to deploy, activate assets, modify a release gate or publish private data.
