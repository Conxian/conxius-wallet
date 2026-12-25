# API surface — conxius-wallet

Measured 2026-12-24.

Conxius Wallet is a client application. It exposes **no public HTTP API**; it calls the Conxian
gateway and signs locally.

| Concern | Evidence | Measured 2026-12-24 |
|:---|:---|:---|
| Production gateway | `services/network.ts` → `PRODUCTION_GATEWAY_URL` = `https://api.conxian-labs.com` | `/api/v1/health` → HTTP 200 |
| Testnet gateway | `services/network.ts` → `https://gateway.testnet.conxianlabs.com` | no response (HTTP 000) — dead |
| Build override | `VITE_GATEWAY_URL` | read in `services/network.ts` and `services/real-world.ts` |

Consequence: the wallet has no server surface to secure, but it trusts one gateway URL. A dead
testnet URL means testnet builds cannot reach a backend; fix the host or remove the branch.

This is an inventory, not an OpenAPI contract.
