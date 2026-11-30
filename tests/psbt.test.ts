import { describe, expect, it } from "vitest";
import * as bitcoin from "bitcoinjs-lib";
import * as ecc from "tiny-secp256k1";
import ECPairFactory from "ecpair";
import {
  buildPsbt,
  buildSbtcPegInPsbt,
  estimateVbytes,
  finalizePsbtWithSigs,
  getPsbtSighashes,
} from "../services/psbt";
import type { UTXO } from "../types";

const ECPair = ECPairFactory(ecc);
const net = bitcoin.networks.testnet;

const owner = ECPair.makeRandom({ network: net });
const { address: ownerAddress } = bitcoin.payments.p2wpkh({ pubkey: owner.publicKey, network: net });
const recipient = ECPair.makeRandom({ network: net });
const { address: recipientAddress } = bitcoin.payments.p2wpkh({
  pubkey: recipient.publicKey,
  network: net,
});

const utxo: UTXO = {
  txid: "11".repeat(32),
  vout: 0,
  amount: 100_000,
  address: ownerAddress!,
  status: "confirmed",
  isFrozen: false,
  derivationPath: "m/84'/1'/0'/0/0",
  privacyRisk: "Low",
};

describe("psbt (real bitcoinjs build/sign/finalize)", () => {
  it("estimateVbytes is floored and monotonic in inputs", () => {
    expect(estimateVbytes(1, 2)).toBeGreaterThanOrEqual(110);
    expect(estimateVbytes(2, 2)).toBeGreaterThan(estimateVbytes(1, 2));
  });

  it("builds a PSBT with the expected outputs and change", () => {
    const psbt = buildPsbt({
      utxos: [utxo],
      toAddress: recipientAddress!,
      amountSats: 50_000,
      changeAddress: ownerAddress!,
      feeRate: 5,
      network: "testnet",
    });

    const parsed = bitcoin.Psbt.fromBase64(psbt, { network: net });
    expect(parsed.inputCount).toBe(1);
    expect(parsed.txOutputs.length).toBe(2);
    expect(parsed.txOutputs[0].value).toBe(50_000n);
    expect(parsed.txOutputs[1].value).toBeGreaterThan(0n);
  });

  it("derives sighashes, signs with a real key, and finalizes a valid tx", () => {
    const psbt = buildPsbt({
      utxos: [utxo],
      toAddress: recipientAddress!,
      amountSats: 50_000,
      changeAddress: ownerAddress!,
      feeRate: 5,
      network: "testnet",
    });

    const hashes = getPsbtSighashes(psbt, Buffer.from(owner.publicKey), "testnet");
    expect(hashes.length).toBe(1);

    const signatures = hashes.map(({ hash, index }) => ({
      // finalizePsbtWithSigs expects the raw 64-byte (r||s) signature; bitcoinjs DER-encodes it.
      index,
      signature: Buffer.from(ecc.sign(hash, owner.privateKey!)),
    }));

    const txHex = finalizePsbtWithSigs(psbt, signatures, Buffer.from(owner.publicKey), "testnet");
    const tx = bitcoin.Transaction.fromHex(txHex);
    expect(tx.ins.length).toBe(1);
    expect(tx.outs.length).toBe(2);
    expect(tx.outs[0].value).toBe(50_000n);
  });

  it("builds an sBTC peg-in PSBT with a peg-in output and an OP_RETURN", () => {
    const psbt = buildSbtcPegInPsbt({
      utxos: [utxo],
      stacksAddress: "ST000000000000000000002AMW42H",
      amountSats: 50_000,
      changeAddress: ownerAddress!,
      feeRate: 5,
      network: "testnet",
      pegInAddress: recipientAddress!,
    });

    const parsed = bitcoin.Psbt.fromBase64(psbt, { network: net });
    expect(parsed.inputCount).toBe(1);
    expect(parsed.txOutputs[0].value).toBe(50_000n);
    // peg-in output + OP_RETURN (+ optional change)
    expect(parsed.txOutputs.length).toBeGreaterThanOrEqual(2);
  });
});
