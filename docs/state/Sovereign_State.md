---
title: Sovereign State
layout: page
permalink: /docs/state/sovereign
---

# Sovereign State (v1.9.5)

**Context:** Phase 5 Native Migration Complete. COO Alignment Complete (2026-06-30).
**Status:** BASELINE HARDENING IN PROGRESS — see the [Technical Debt Register](../operations/TECHNICAL_DEBT_REGISTER.md) before treating release readiness as verified.

## Release-baseline authority

The [Technical Debt Register](../operations/TECHNICAL_DEBT_REGISTER.md) is the
canonical inventory for open and completed release-hardening work. Historical
audit documents are evidence records, not a substitute for current validation.

## BitVM2 current state

BitVM2 is **RESEARCH / QUARANTINED**. The wallet has no reviewed BitVM2
verifier, challenge backend, segment generator, or authoritative dispute signer.
The TypeScript and Android paths validate the canonical envelope fields
(`schemaVersion`, proof, verification-key identifier/digest, ordered public
inputs, curve, circuit ID, encoding, network/block context, tap count/index,
domain separation, and transaction/state bindings) and return typed
non-authoritative outcomes. No input can be treated as `verified`, and
simulation cannot authorize signing.

## Wallet value-operation containment (updated 2026-07-25)

Issue [#444](https://github.com/Conxian/conxius-wallet/issues/444) is
**Implemented — fail-closed containment; production execution unsupported**.
The deterministic, provider-neutral boundary is implemented in
`services/value-operation-gate.ts`,
`services/value-operation-evidence-verifier.ts`,
`services/value-operations.ts`,
`services/value-operation-result.ts`,
`services/value-operation-authorization-queue.ts`,
`services/value-signer.ts`, and `services/bitcoin-broadcast.ts`.

The version-1 envelope binds schema/version, operation type, chain/layer,
canonical operation digest, network, purpose/domain, nonce/challenge, audience,
protocol-key identity, algorithm, provider/evidence status, and provider/
evidence digests. Canonical encoding and domain-separated SHA-256 vectors make
the binding deterministic without persisting or documenting sensitive payloads.
Execution callers must supply exact `{ authorization, artifact }` requests and
handle discriminated outcomes rather than bare txids, preimages, booleans, or
completion strings.

The concrete production verifier always returns `unsupported_provider`.
Confirmation, provider evidence, protocol-key custody, and provider receipts
are separate boundaries: confirmation, native selection, and debug/simulation
status are never evidence. The App/context queue and reviewed Dashboard,
PaymentPortal, NTTBridge, protocol-adapter, raw broadcast, and signer paths stop
before side effects when evidence or a qualified receipt is unavailable. Stage
tracking is process-local containment only, not durable replay prevention.

No provider or hardware tier is qualified by this work. External verification,
roots/collateral/revocation, trusted time, distributed replay, receipts/finality,
production support, rollout, independent review, and release acceptance remain
pending. SDK canonical rail/trust/replay work, CON-1517/CON-1543, provider
operations, and CON-1512 remain separate. See the
[focused evidence record](../reports/ISSUE_444_VALUE_OPERATION_GATE_CONTAINMENT.md).

## Implementation state note (updated 2026-07-20)

PR #390 merged on July 20, 2026 at commit
`35ca6e0127006f6e82e1fac7b9c972a51a29fde7`. Its native BIP-352 slice includes bounded Esplora
transaction ingestion, native Rust/JNI scanning, Room cursor/match persistence, shallow reorg
fail-closed checks, and the public-only Compose path `DashboardScreen` → `WalletViewModel` →
`SilentPaymentScanCoordinator`. Live issue and pull-request counts are intentionally omitted here;
consult GitHub for current review state.

This note is not release validation. Android SDK-dependent compilation and unit tests, native
ABI packaging, Room migration execution, and device/emulator flows remain unverified in the current
environment. The issue-355 benchmark is host-only; compact-filter discovery, spending/tweak
recovery, native address encoding, authoritative spentness, labels/passphrases, raw/merkle proof
verification, and deeper reorg recovery remain outside this merged slice.

## Implementation state note (updated 2026-10-04)

PR #663 repaired four `core-bitcoin` conformance suites (`EvmSignerTest`,
`ArkManagerTest`, `ProtocolManagerTest`, `EsploraBlockSourceTest`) that CI had
been compiling but never executing, and CI now runs the full
`:core-bitcoin:testDebugUnitTest` source set with no allowlist. Root causes were
test-only (Android `Log`/`org.json` "not mocked" stubs in JVM tests, two
`EvmSigner` test-vector/assertion errors) plus one real correctness bug: the
BIP-352 Esplora parser inverted `TaprootOutput.isUnspent` (`spentFlag == true`
instead of `== false`), which would have mislabeled unspent taproot outputs as
spent during receiver scanning. Production `EvmSigner` (EIP-155/1559/712) was
re-verified correct against `eth-account` and a standalone BouncyCastle 1.86
reference (RFC-6979 output matches libsecp256k1).

## 🛡️ Security Architecture
- **CXN Guardian**: Local privacy filtering active for all AI/Network egress.
- **The Conclave**: Android Keystore-backed mnemonic protection, requesting StrongBox where supported with an explicit TEE fallback for existing AES storage; universal StrongBox backing and device qualification are not claimed.
- **KeyMint / Play Integrity boundary**: The dedicated P-256 authorization evidence and Play Integrity `1.6.0` opaque-token client seams are implemented. The wallet-local value-operation gate now contains reviewed execution paths, but its production verifier is intentionally unsupported; backend verification, real-device qualification, durable replay/freshness policy, authoritative decisions, and release acceptance remain open. See the [CON-1544 qualification report](../reports/CON_1544_KEYMINT_AUTHORIZATION_BOUNDARY.md).
- **Fail-Closed**: `ProductionRuntimeGuard.failClosed()` enforces release-build safety across native managers; the TypeScript signer must also reject native enclave failures without software fallback.
- **Secret Scanning**: A checksum-verified, tokenless Gitleaks CLI plus optional
  GitGuardian are integrated in CI. `.gitleaks.toml` is narrow and
  `.gitleaksignore` is intentionally empty.
- **Dependency Security**: Security overrides are authoritative in `pnpm-workspace.yaml` and reproduced in `pnpm-lock.yaml`; pnpm `11.13.0` ignores the obsolete `package.json` `pnpm` field. The versioned ledger in `scripts/ci/dependency-audit-exceptions.json` currently matches three low-or-higher findings: pending exceptions for high `bigint-buffer@1.1.5` and low `elliptic@6.6.1`, both expiring **2026-10-19**, plus a low `esbuild@0.27.3` `not-affected` disposition for production/release. `CON-1525` and GitHub `#399` are tracking context only; no approval is recorded.
- **Security Journal**: `.jules/` hardening journal documents vulnerability patterns and prevention guides.

## Dependency audit disposition state (reviewed 2026-07-22)

The prior compatible-override change fixed and removed these advisories from the
current audit ledger: `GHSA-2g4f-4pwh-qvx6` for `ajv@8.12.0` via `8.18.0`,
`GHSA-w5hq-g745-h8pq` for `uuid` versions `8.3.2`, `10.0.0`, and `11.1.0`
via `11.1.1`, and `GHSA-4x5r-pxfx-6jf8` for `@babel/core@7.29.0` via `7.29.7`.

The current `pnpm audit --audit-level=low --json` result has exactly three
findings. `GHSA-3gc7-fjrx-p6mg` (`bigint-buffer@1.1.5`, high) is a time-bound
exception for production Wormhole/Solana paths because npm has no published
`1.1.6+`; `GHSA-848j-6mx2-7j84` (`elliptic@6.6.1`, low) is a time-bound
exception for production Wormhole/CosmJS and Payjoin paths because npm has no
published `6.6.2`. Both exceptions expire on **2026-10-19** and have approval
status **pending**. `CON-1525` and GitHub `#399` are tracking references only,
not approval evidence; no approver or approval date is recorded.

`GHSA-g7r4-m6w7-qqqr` (`esbuild@0.27.3`, low) is explicitly tracked as
`not-affected` for production/release: the advisory is limited to the local Vite
development-server response-read surface, release artifacts use `pnpm run build`
and do not expose that server, and `esbuild@0.28.1` breaks
`vite-plugin-top-level-await` production builds. Default PR CI emits a pending
approval warning and may pass; the Android release workflow runs
`--require-approved-exceptions`, uploads evidence from `$RUNNER_TEMP`, and blocks
promotion until both exception records have real durable approval URL,
approver, and approval date. This state does not mark CON-1525 complete.

## ⛓️ Protocol Support
- **L1**: BDK Kotlin (Native)
- **Lightning**: Breez (Native/TS Bridged)
- **L2s**: sBTC (Clarity 4), Liquid, RBTC, BOB, B2, etc.
- **Asset Protocols**: Ordinals, Runes, RGB, Taproot Assets.
- **Bridge/Messaging**: Trust-tier policy enforcement via `services/trust-policy.ts` (T1-T4).
- **FDC3**: Signature-protected Android bridge (`services/fdc3.ts` → `Fdc3Plugin.kt`) using standard intent names. Not a Desktop Agent; AppD and `fdc3.payment` live in the platform connector.
- **BitVM2**: Research/scaffolding only; verification and dispute signing are quarantined pending a reviewed native backend.
- **Value operations**: Reviewed Ark, RGB, StateChain, Maven, Taproot Assets,
  Monetization, Wormhole/NTT, Lightning/backend, swap, DLC, PayJoin/CoinJoin,
  merchant, protocol broadcast/verification, and UI execution paths are
  contained and unavailable for production until authoritative evidence and
  provider receipts are integrated.

## 🏗️ Infrastructure
- **Gateway**: OData v4 synchronization for ERP/Institutional workflows.
- **Wasm**: Local-first verification layer for high-performance mobile execution.
- **CI/CD**: GitHub Actions with pinned SHAs, dependabot (npm daily, actions/gradle weekly).
- **Build policy**: pnpm `11.13.0` via the root `packageManager` declaration and Corepack. The TypeScript dual-toolchain boundary keeps the TypeScript 7 CLI available as `tsc`, while `tsc6` and the imported `typescript` API remain on the TypeScript 6 line for the current `typescript-eslint` tooling. Issue #396 adds explicit dual validation; it is not approval for a TypeScript 7-only/default promotion. See [`TYPESCRIPT_DUAL_TOOLCHAIN.md`](../operations/TYPESCRIPT_DUAL_TOOLCHAIN.md) and the register for current validation evidence.

## 📜 Historical Repository State (2026-06-30)
- **Branch**: `main` only. All 13 stale branches archived.
- **Issues**: 0 open.
- **Milestones**: 0 open.
- **PRs**: 0 open.
- **Last commit**: `c2dc78b fix(security): add pnpm overrides...`
- **Verification**: Do not rely on the historical all-green claim above; current lint, build, Android, E2E, artifact, and protocol evidence is tracked in the register.
