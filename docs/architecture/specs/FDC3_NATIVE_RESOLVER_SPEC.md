# Technical Specification: FDC3 Native Android Resolver (CON-1181)

**Version:** 2.0
**Status:** IMPLEMENTED BRIDGE — NOT A DESKTOP AGENT
**Owner:** Sovereign Engineering

> **Correction (2026-11-28).** Earlier versions of this spec registered
> `com.finos.fdc3.intent.*` Android actions and vendor MIME types as "FDC3".
> Those are not FDC3 and have been removed. FDC3 is a Desktop Agent API, not an
> Android intent convention. The wallet now exposes a signature-protected
> Android bridge that carries a standard intent name and context in a versioned
> JSON envelope. Real Desktop Agent and App Directory support belongs in the
> Conxian Connector on the platform side.

## 1. Overview
FDC3 (Financial Desktop Connectivity and Collaboration) allows financial apps to interoperate. This spec defines the wallet-side transport for an intent that has already been resolved by a Desktop Agent or by the Conxian Connector.

## 2. Intent Registration

### 2.1 AndroidManifest.xml
The wallet does not register fake FDC3 intent filters. It declares a
signature-protected permission for bridge broadcasts:

```xml
<permission
    android:name="com.conxius.wallet.permission.FDC3_CONTEXT"
    android:protectionLevel="signature" />
```

`Fdc3Plugin.kt` sends an explicit `com.conxius.wallet.fdc3.RAISE_INTENT`
action to a co-operating receiver. The old public `com.finos.fdc3.intent.*`
filters were removed because they let arbitrary third-party intents launch the
wallet.

## 3. Bridge Implementation (Fdc3Plugin.kt)

### 3.1 Plugin Methods
- `raiseIntent(envelope)`: Sends `{ "schema": "conxian.fdc3.bridge.v1", "intent": "ViewInstrument", "context": { ... } }` to a co-operating Android app.
- `broadcast(envelope)`: Sends the same versioned envelope to apps holding `com.conxius.wallet.permission.FDC3_CONTEXT`.

### 3.2 Data Mapping
The context is transported as JSON inside one `conxian.fdc3.envelope` extra.
It is not flattened into Android `Bundle` extras, because flattening loses
nested identifiers and standard fields.

## 4. UI/UX Flow
1. A Desktop Agent or the Conxian Connector resolves a standard intent.
2. It calls `fdc3Service.raiseIntent("ViewInstrument", { type: "fdc3.instrument", id: { ticker: "BTC" } })`.
3. The wallet bridge sends an explicit, JSON-enveloped intent to a co-operating receiver.
4. The receiver decides whether to open the wallet; the wallet does not advertise itself as a global FDC3 handler.

## 5. Security
- **Signature-protected broadcast**: only apps signed with the same key can receive bridge broadcasts.
- **Standard intent allowlist**: only `ViewInstrument`, `ViewQuote`, `StartPayment`, `ViewOrders`, `ViewHoldings`, `ViewAnalysis`, `ViewContact`, and `ViewProfile` are accepted.
- **Namespaced contexts**: only `fdc3.*` and `conxian.*` context types are accepted.
- **No arbitrary intent launch**: the old public intent filters were removed.
