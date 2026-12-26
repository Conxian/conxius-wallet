# Conxius Wallet

![CI](https://github.com/Conxian/conxius-wallet/actions/workflows/ci.yml/badge.svg) ![Security](https://img.shields.io/badge/Security-CXN%20Guardian-orange)

Conxius is a local-first, non-custodial universal-chain wallet with Bitcoin L1 as its canonical trust/finality root. Read [capability truth](docs/operations/CAPABILITY_TRUTH.md) before interpreting protocol/manager catalogs as live support or production signing qualification.

## Purpose

Provide a non-custodial mobile wallet that unifies Bitcoin-native rails, Stacks, and emerging L2 ecosystems behind hardware-isolated signing and privacy-first defaults.

## Status

**Active development (v1.9.5); production authorization and artifact publication are pending ([#1144](https://github.com/Conxian/conxius-wallet/issues/1144)).** This repository is the public wallet and reference client layer for the Conxian ecosystem.

## Scope

This repository contains wallet application code, signer UX, and reference client flows. It does not own canonical protocol logic, shared-core behavior, or infrastructure responsibilities that belong in lower layers of the stack.

## Governance relation

This repository is maintained by Conxian Labs as a public product surface for the Conxian ecosystem. Governance of the underlying protocol is expected to decentralize progressively after mainnet.

## Audience

- end users seeking a sovereignty-first, non-custodial wallet
- mobile and security engineers working on enclave-backed key management
- protocol and integration developers connecting wallet flows to Conxian services

## Relationship to the Conxian stack

- `Conxius Wallet` is the public wallet and reference client.
- `lib-conxian-core` houses shared protocol primitives that live below the client layer.
- `conxian-gateway` provides middleware and integration services.
- `conxius-enclave-sdk` provides the hardware-attestation and signing primitives the wallet builds on.
- `conxian-labs-site` is the public product and documentation surface.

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
