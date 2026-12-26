# Conxius Wallet

![CI](https://github.com/Conxian/conxius-wallet/actions/workflows/ci.yml/badge.svg) ![Security](https://img.shields.io/badge/Security-CXN%20Guardian-orange)

Conxius is a local-first, non-custodial universal-chain wallet with Bitcoin L1 as its canonical trust/finality root, published by Conxian Labs as the **Reference Client & Integration Blueprint** for the Conxian stack. Read [capability truth](docs/operations/CAPABILITY_TRUTH.md) before interpreting protocol/manager catalogs as live support or production signing qualification.

## Purpose

Show, end to end, how an integrator wires the Conxian stack together: hardware-isolated signing
(`conxius-enclave-sdk`), ISO 20022 translation and anchor publishing (`conxian-gateway`), and
state-transition proof verification (`conxian-nexus`). The wallet is the working artefact that
proves those layers compose. It is the reference implementation of that integration, not the
commercial product Conxian sells.

## Status

**Reference client, working software (v1.9.5; artifact publication pending, see #1144).** This
repository is Conxian Labs' public reference surface: the wallet and integration blueprint external
builders copy when connecting to Conxian rails. Commercial distribution of a consumer wallet — app
store presence, end-user support operations, regional marketing — is an ecosystem responsibility,
not this repository's mandate.

## Scope

This repository contains wallet application code, signer UX, and reference client flows. It does not
own canonical protocol logic, shared-core behavior, or infrastructure responsibilities that belong in
lower layers of the stack. It is a consumer of those layers, never their owner: when a flow needs new
protocol behaviour, the change lands in the owning repository and this client consumes it.

## Governance relation

This repository is maintained by Conxian Labs as a public reference surface for the Conxian
ecosystem: the code, the integration blueprint, and the evidence that the stack composes. Governance
of the underlying protocol is expected to decentralize progressively after mainnet.

## Audience

- protocol and integration developers building on Conxian rails, who need a working end-to-end
  example rather than a specification
- mobile and security engineers working on enclave-backed key management
- security reviewers auditing how signing, anchoring and proof verification fit together
- end users who want a reference build of a sovereignty-first wallet, with the caveat below

## What this repository is not

- It is not Conxian Labs' primary commercial product.
- It is not a protocol authority: canonical logic lives in `lib-conxian-core`, `conxian-nexus` and
  `conxian-gateway`.
- It is not a supported consumer distribution channel. Builds are published as a reference surface;
  anyone shipping a consumer wallet is expected to fork, brand and support their own.

## Relationship to the Conxian stack

- `Conxius Wallet` is the reference client and integration blueprint: one flow that demonstrates
  `conxius-enclave-sdk` signing, `conxian-gateway` anchoring and `conxian-nexus` proof verification.
- `lib-conxian-core` houses shared protocol primitives that live below the client layer.
- `conxian-gateway` provides middleware and integration services.
- `conxius-enclave-sdk` provides the hardware-attestation and signing primitives the wallet builds on.
- `conxian-labs-site` is the public product and documentation surface.

## Interop baseline

If you are building a wallet and want to talk to these rails, read
[docs/operations/INTEROP_BASELINE.md](docs/operations/INTEROP_BASELINE.md) first. It states, per BIP,
what an external implementation can rely on today and what is only proven against our own artefacts.

The short version: **BIP-174 (PSBT) and BIP-322 are `partial`.** PSBT handling is exercised by our own
tests but does not consume the published BIP-174 vectors, and message verification in
`lib-conxian-core` is structural only — it answers "unsupported" rather than "valid" until a script
verifier exists. Derivation paths for BIP-84 and BIP-86 are correct in shape and untested against
another wallet's output.

Fork this repository only to see how the layers compose. To build a product, consume the layers.

## Security and privacy model

- Zero Secret Egress via local privacy filtering before AI or network transmission
- Hardware-isolated signing through StrongBox and device-backed secure storage
- Sovereign-first RPC preference for user-controlled infrastructure where supported

## Governance references

- Operating Model: [docs/operations/OPERATING_MODEL.md](docs/operations/OPERATING_MODEL.md)
- Product Requirements: [docs/business/PRD.md](docs/business/PRD.md)
- Sovereign State: [docs/state/Sovereign_State.md](docs/state/Sovereign_State.md)
- SDK Policy: [docs/architecture/SDK_OWNERSHIP_AND_VERSION_POLICY.md](docs/architecture/SDK_OWNERSHIP_AND_VERSION_POLICY.md)
- Control Plane: [docs/architecture/CONTROL_PLANE_MODULES_MAP.md](docs/architecture/CONTROL_PLANE_MODULES_MAP.md)
- Ownership: [CODEOWNERS](CODEOWNERS)

## Release discipline

- Semantic Versioning is enforced.
- Production releases are tagged and require synchronized version updates across `package.json`, `metadata.json`, `android/app/build.gradle.kts`, `README.md`, and `CHANGELOG.md`.
- Release guidance and changelog formatting standards are documented in [CONTRIBUTING.md#release--changelog-guidance](CONTRIBUTING.md#release--changelog-guidance).
- Promotion to `main` requires successful validation and approval according to repository policy.
- Release gates and external GitHub settings: [docs/operations/CI_CD_BASELINE.md](docs/operations/CI_CD_BASELINE.md)
- Rollback procedure: [docs/operations/RELEASE_ROLLBACK.md](docs/operations/RELEASE_ROLLBACK.md)

## Prerequisites

- **Node.js**: `26.x` (strictly enforced by toolchain check)
- **Package Manager**: `pnpm` (strictly version `12.21.0`)
- **Android Development**: Android Studio with SDK 37 (compileSdk) / SDK 35 (targetSdk) and Java/JVM 21
- **Capacitor CLI**: For mobile bridge operations

## Development

```bash
# Install dependencies (requires pnpm 12.21.0)
pnpm install

# Run the local hygiene and verification suite (Security + Tests + Build)
pnpm run verify

# Start development server
pnpm run dev

# Run unit tests
pnpm test

# Run E2E tests
pnpm run test:e2e
```

## Security

Do not disclose vulnerabilities publicly. Use [SECURITY.md](SECURITY.md) or `security@conxian.org`.

## Policies

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SUPPORT.md](SUPPORT.md) (Tier 1 Support Expectations & SLAs)
- [SECURITY.md](SECURITY.md)
- [CODEOWNERS](CODEOWNERS)
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [CHANGELOG.md](CHANGELOG.md)
- [LICENSE](LICENSE)
- [docs/operations/OPERATING_MODEL.md](docs/operations/OPERATING_MODEL.md)
- [docs/business/PRD.md](docs/business/PRD.md)
- [docs/state/Sovereign_State.md](docs/state/Sovereign_State.md)

## Contact

- General: [info@conxian-labs.com](mailto:info@conxian-labs.com)
- Support: [support@conxian-labs.com](mailto:support@conxian-labs.com)
- Security: [security@conxian.org](mailto:security@conxian.org)

## Code of Conduct

All contributors and participants are expected to adhere to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT
