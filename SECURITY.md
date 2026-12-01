# Security policy

## Scope
This repository is under active development. Security reports are welcome for the current main branch and the currently deployed application. No support guarantees are implied.

## Reporting a vulnerability
Use GitHub private vulnerability reporting at https://github.com/dianyanzen/YZ-Farm-Life/security/advisories/new if enabled. If it is unavailable, contact the maintainer privately to request a secure reporting channel; do not disclose vulnerability details in a public issue.

Include the affected version or commit, a minimal reproduction using synthetic data, impact, and remediation suggestions. Do not include credentials, personal data, full production database records or unpublished private material. Do not test against production without explicit authorization. Do not access, modify or extract other users' data.

## Maintainer process
Triage, reproduce in an isolated environment, assess impact, revoke/rotate exposed credentials as necessary, fix and test, then coordinate disclosure. No fixed response SLA is promised. Do not publish sensitive findings in public CI logs.

## Baseline controls
- Keep authentication, authorization and database Row Level Security intact.
- Never commit environment secrets, service-role keys, private keys, private character data or production exports.
- Review dependencies, third-party notices and secret-scanning findings before release.
- Maintain the existing Docker QA and Vercel release gates; public visibility does not authorize exposing internal infrastructure or bypassing security controls.
