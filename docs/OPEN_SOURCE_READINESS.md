# Open-source publication readiness

Status: IN REVIEW. Public visibility has been enabled, but a full publication audit has not been completed. Do not claim that the entire repository is open source, that historical secrets are absent, or that external adoption has been demonstrated.

## Proposed licensing model
- MIT for original software that the owner has verified and approved for public redistribution.
- Original artwork, music, narrative, characters, branding, and other non-code creative materials are excluded from the proposed software license unless expressly licensed separately.
- Third-party materials remain under their respective terms. Identify provenance and retain required notices. Verify geographic and asset source rights.
- Private data, private fixtures and operational configuration must not be included in any public distribution.
- An approved file-level or directory-level inventory and rights review must precede activation of the license. Public visibility does not confer a license.

## Publication gate (owner/maintainer)
1. Confirm public profile visibility, repository scope, ownership and intended license.
2. Audit every branch, tag and reachable commit for secrets and private data, including Git LFS, release assets, issues, PRs and Actions artifacts as applicable. Audit code and assets for redistribution rights. Do not paste findings in public logs or issues.
3. If confidential data or a secret is exposed, restrict public access as appropriate, revoke/rotate secrets immediately, remove exposed material, review forks/caches and follow GitHub sensitive-data removal guidance. History rewriting requires coordinated review and is not a substitute for revocation.
4. Validate a clean clone with synthetic fixtures, safe environment examples and the documented install/test process. Record real outcomes, not assumed passes.
5. Publish the agreed MIT license for approved software only, retain notices and document excluded materials. Update README and this gate after review.
6. Document actual maintenance evidence and adoption (stars, downloads, external usage where available). Do not fabricate metrics.
7. Apply for external maintainer support only using accurate descriptions of the project, license, adoption and current security posture.

## Local audit instructions
Use an isolated, authorized local clone, never run against production. Fetch all relevant refs, including tags. Install Gitleaks from its official distribution and inspect its help for the installed version.

```sh
git fetch --all --tags --prune
gitleaks git --log-opts="--all" --redact --exit-code 1
git log --all --name-only --pretty=format: --diff-filter=ACMR
```

Review findings and historical paths locally for confidential data, credentials, personal information, unlicensed assets, internal configuration and spoilers. The filename list and scanner cannot prove absence of sensitive content. Review GitHub security settings and any remote artifacts separately. Do not upload audit output to the public repository. See https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository.

## Evidence status
README and contribution/security documentation: prepared for review. Full history audit, rights inventory, license activation, external adoption, clean-clone build, profile visibility and GitHub security settings: NOT VERIFIED. No production deployment requested.
