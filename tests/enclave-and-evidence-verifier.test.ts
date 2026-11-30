import { describe, expect, it } from "vitest";
import { signNonValueMessageNative } from "../services/enclave-storage";
import type { NonValueNativeSigningRequest } from "../services/enclave-storage";
import { verifyValueOperationEvidence } from "../services/value-operation-evidence-verifier";
import type { EvidenceVerificationRequest } from "../services/value-operation-evidence-verifier";

const validNativeRequest: NonValueNativeSigningRequest = {
  intentClass: "non-value-message",
  purpose: "wallet-message",
  domain: "conxius.wallet.message",
  vault: "default_vault",
  messageHash: "ab".repeat(32),
  network: "mainnet",
};

describe("enclave-storage (real off-device gate, no software fallback)", () => {
  it("refuses to sign off-device", async () => {
    await expect(signNonValueMessageNative(validNativeRequest)).rejects.toThrow(
      /Native Enclave not available/,
    );
  });

  it("rejects a value-shaped native signing input", async () => {
    const valueShaped = { ...validNativeRequest, amount: "1000" } as unknown as NonValueNativeSigningRequest;
    await expect(signNonValueMessageNative(valueShaped)).rejects.toThrow(
      /Value-shaped native signing input is not allowed/,
    );
  });
});

describe("verifyValueOperationEvidence (real fail-closed adapter)", () => {
  it("returns unsupported for any request until a trusted verifier is qualified", async () => {
    const request = {
      intent: {},
      intentDigest: "00".repeat(32),
      canonicalOperationDigest: "11".repeat(32),
      confirmation: { confirmationId: "c1", intentDigest: "00".repeat(32) },
      custody: {},
      opaqueEvidence: undefined,
    } as unknown as EvidenceVerificationRequest;

    const res = await verifyValueOperationEvidence(request);
    expect(res.kind).toBe("unsupported");
    if (res.kind === "unsupported") {
      expect(res.reason).toBe("unsupported_provider");
    }
  });
});
