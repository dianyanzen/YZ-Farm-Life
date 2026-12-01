# Contributing to YZ Farm Life

Thank you for helping improve this Sundanese-inspired farming RPG. English and Indonesian are welcome.

## Before contributing
Read README.md and AGENTS.md, including scope and quality gates. Open an issue describing the problem, expected behavior and reproduction steps before substantial changes. Avoid posting personal data, secrets, security findings, or unpublished story material. For vulnerabilities use SECURITY.md.

## Development
- Use Node.js 24 and npm ci. Use an isolated local environment with dummy/test data, never production credentials or real resident records.
- Run npm run dev for local development. Some private fixtures may be required for full QA; report unavailable prerequisites rather than bypassing validation.
- Keep changes focused; preserve existing runtime contracts, assets and world IDs.
- Run relevant tests, npm run qa:check, and npm run qa:release where applicable. Record exact commands, commit SHA and PASS/FAIL/BLOCKED/NOT RUN. Include visual evidence for visual changes.
- Open a pull request against main with summary, test evidence, risks, and any new dependencies/asset provenance.
- Do not deploy, publish private files, or bypass any release gates. Documentation-only changes do not require game deployment.
- Submit only work you have rights to share. Clearly identify third-party material and its license. The repository is currently public but the proposed open-source license scope is pending review; do not assume an unrestricted license or contributor grant.

## Review
The maintainer reviews scope, correctness, security, accessibility, performance, and asset provenance. Changes may be revised or declined. Respect other contributors and avoid harassment or discrimination.
