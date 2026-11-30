import { describe, it, expect } from "vitest";
import * as bitcoin from "bitcoinjs-lib";
import BIP32Factory from "bip32";
import * as ecc from "tiny-secp256k1";
import { signSchnorr, verifySchnorr } from "../services/ecc";

const bip32 = BIP32Factory(ecc);

// BIP-340 (noble) expects a 32-byte private key and a 32-byte x-only public key;
// bip32 v5 may return a 33-byte (0x00-prefixed) private key and a 33-byte compressed pubkey.
const priv32 = (k: Uint8Array) => (k.length === 33 ? k.subarray(1) : k);
const xOnly = (k: Uint8Array) => (k.length === 33 ? k.subarray(1, 33) : k);

describe("B2B Gateway signing (real crypto path)", () => {
  const seed = Buffer.from("00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff", "hex");
  const corporateVault = bip32.fromSeed(seed).derivePath("m/86'/0'/0'/0/0");

  it("derives a corporate key and produces a verifiable BIP-340 signature for an invoice reference", () => {
    const payload = { message: "B2B invoice reference inv_corporate_001" };
    const messageHash = bitcoin.crypto.sha256(Buffer.from(JSON.stringify(payload)));

    const signature = signSchnorr(messageHash, priv32(corporateVault.privateKey!));

    expect(Buffer.from(signature).toString("hex")).toMatch(/^[0-9a-f]{128}$/);
    expect(verifySchnorr(signature, messageHash, xOnly(corporateVault.publicKey))).toBe(true);
  });

  it("rejects a signature over a tampered invoice reference", () => {
    const payload = { message: "B2B invoice reference inv_corporate_001" };
    const messageHash = bitcoin.crypto.sha256(Buffer.from(JSON.stringify(payload)));
    const signature = signSchnorr(messageHash, priv32(corporateVault.privateKey!));

    const tampered = bitcoin.crypto.sha256(
      Buffer.from(JSON.stringify({ message: "B2B invoice reference inv_corporate_999" })),
    );

    expect(verifySchnorr(signature, tampered, xOnly(corporateVault.publicKey))).toBe(false);
  });
});

