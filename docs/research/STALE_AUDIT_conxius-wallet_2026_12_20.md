# Stale-claim audit — conxius-wallet (session 5 of 16)

> **Date:** 2026-12-20 | **Commit:** `6ffb22d` | **Method:** current-facing docs vs code/config
> **Scope:** README, AGENTS, SECURITY, package.json, metadata.json, Android gradle
> **Excluded by design:** `archives/*`, dated session and audit reports.

## Verdicts

| # | Claim | Source | Evidence | Verdict | Action |
|:--|:---|:---|:---|:---|:---|
| 1 | "**Production** (v1.9.5; artifact publication pending)" | README | AGENTS: "not production-authorized per org-wide governance"; #1144 open with no APK/AAB/SBOM assets | **Overstated / contradictory** | Rewritten: active development, authorization + artifacts pending |
| 2 | `conxius-enclave-sdk` v2.1.0 | AGENTS | Enclave SDK is 2.2.1 | **Stale** | Fixed to v2.2.1 |
| 3 | Version 1.9.5 across `package.json`, `metadata.json`, `android versionName` | README release discipline | All three are 1.9.5 | Accurate | — |
| 4 | "1.9.x supported; < 1.9.5 unsupported" | SECURITY | Consistent with 1.9.5 | Accurate | — |
| 5 | "#1144: v1.9.5 production release has no APK/AAB/SBOM assets" | README | Issue is **open** | Accurate | — |
| 6 | 7 README documentation links | README | All exist | Accurate | — |

## Fixed in this PR

- README: status reconciled to "Active development (v1.9.5); production authorization and
  artifact publication pending (#1144)".
- AGENTS: enclave SDK pin → v2.2.1.

## Unverifiable without device/runtime

- Zero Secret Egress, StrongBox hardware signing, sovereign-first RPC preference — need a
  device and a running backend.
- Artifact/SBOM publication — #1144.

## Next session

`conxian_market` (L2 transparency). Then `lib-conxian-core`, `conxian-business`, the three
sites, `.github`, `.github-private`, `conxian-tenant0-access`,
`dual-spiral-research-extension`, `governance-provider`.
