# Contributing to YZ Farm Life

Thank you for helping develop this Sundanese-inspired farming RPG.

## Before contributing

Read [README.md](README.md) and [AGENTS.md](AGENTS.md). For substantial changes, open an issue describing the problem, expected behavior and reproduction steps. Do not post personal information, credentials, unpublished story material or security findings. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Language and editorial standards

Write developer documentation, technical comments, pull requests and issue descriptions in clear, professional English. Preserve Indonesian player-facing text, Sundanese expressions, character and location names, and cultural terminology. Documentation work does not authorize changes to gameplay or narrative. Apply the repository's Humanizer editorial guidance to prose without changing technical facts, commands or code identifiers.

## Development

- Use Node.js 24 and `npm ci` in an isolated local environment with synthetic data.
- Start local development with `npm run dev`. Report missing private fixtures or assets rather than bypassing tests.
- Keep changes focused. Preserve runtime contracts, world IDs, save compatibility and existing assets.
- Run relevant tests, `npm run qa:check` and `npm run qa:release` where applicable. Record the exact revision and actual PASS, FAIL, BLOCKED or NOT RUN results. Include visual evidence for visual changes.
- Open a focused pull request against `main` with scope, test evidence, risks, dependencies and asset provenance. Avoid unnecessary long-lived branches.
- Do not deploy or bypass release gates. Documentation-only changes do not require deployment.
- Submit only material you have permission to share. Identify third-party sources and license terms. Public repository visibility does not grant an unrestricted license; see [LICENSE_SCOPE.md](LICENSE_SCOPE.md).

## Review

The maintainer reviews correctness, scope, security, accessibility, performance and asset provenance. Changes may be revised or declined. Discuss disagreements respectfully and follow the [code of conduct](CODE_OF_CONDUCT.md).
