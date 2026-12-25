# Wallet interop baseline

An integrator should not have to read this repository to connect to the Conxian stack. This page says
what a standard Bitcoin wallet or tool can rely on today, what is partial, and what is not proven — with
the file that carries each claim, so the claim can be checked rather than believed.

The rule: **a row is `conformant` only when a test or a published vector exercises it.** Anything else is
`partial` or `untested`, and the difference is stated, not blurred.

## Baseline

| BIP | what an integrator needs | status | where the behaviour lives | gap |
|---|---|---|---|---|
| **BIP-174** (PSBT v0) | build, sign, finalize, extract | **partial** | `services/psbt.ts` — `buildPsbt`, `getPsbtSighashes`, `finalizePsbtWithSigs`, `getUnsignedTxHex`; `tests/psbt.test.ts` (4 cases) | no consumption of the BIP-174 published test vectors, so "PSBT" here means "the shapes this wallet emits", not "any PSBT a stranger sends" |
| **BIP-322** (generic message signing) | sign a message; a third party verifies it | **partial** | signing: enclave domain `wallet-bip322` at `m/84'/0'/0'/0/0` (`services/enclave-storage.ts`, `services/signer.ts`). Verification: `lib-conxian-core` `src/bitcoin/bip322.rs` | core verification is **structural only** — `verify_message_checked` returns "unsupported without a script verifier" (see its own tests). A signature this wallet produces cannot yet be verified by a Conxian component |
| **BIP-84** (native segwit derivation) | derive the same addresses from the same seed | **partial** | `m/84'/0'/0'/0/0` in `services/enclave-storage.ts`, `services/identity.ts` | no published derivation-vector test (a known seed → known addresses). Path shape is consistent; agreement with an external wallet is unproven |
| **BIP-86** (taproot derivation) | derive taproot addresses | **partial** | `TAPROOT_DEFAULT_PATH = "m/86'/0'/0'/0/0"` in `services/babylon.ts` | same as BIP-84: path is right, cross-wallet agreement is untested |
| **BIP-32 / BIP-39** | seed and key tree | **assumed** | consumed via `bitcoinjs-lib` and the enclave SDK | not audited in this pass; treated as inherited from the libraries rather than claimed here |

`partial` is not a criticism of the code. It is the honest label for behaviour that works for our own
flows and has not been proven against a stranger's input.

## What this means for an integrator

- **Forking this repository is the wrong move.** It is a reference client: it shows how the layers
  compose, and it carries application choices (screens, onboarding, storage) that belong to whoever is
  building the product.
- **Consume the layers instead**: `conxius-enclave-sdk` for signing and attestation, `conxian-gateway`
  for ISO 20022 translation and anchor publishing, `conxian-nexus` for state-transition verification,
  `lib-conxian-core` for primitives.
- **Expect to write your own PSBT and message handling.** Until the BIP-174 and BIP-322 rows move from
  `partial` to `conformant`, interop is proven against our own artefacts, not against the ecosystem's.

## What would move each row to `conformant`

1. **BIP-174**: consume the published test vectors, including a vector produced by another
   implementation, and fail the build when the signature or the finalized transaction differs.
2. **BIP-322**: implement the script verifier path in `lib-conxian-core` so `verify_message_checked`
   answers `true`/`false` instead of `unsupported`; add the BIP-322 vectors.
3. **BIP-84 / BIP-86**: publish a derivation vector (mnemonic → account xpub → first five addresses)
   and assert it in CI, so a mismatch with another wallet is a red build rather than a support ticket.

Each of those is a testable change, which is why they are written as acceptance criteria rather than
intentions.

## Related

- `docs/operations/CAPABILITY_TRUTH.md` — what is live versus catalogued
- #727 — replace static SDK coverage claims with negotiated capability status
- #1375 — this document's tracking issue
