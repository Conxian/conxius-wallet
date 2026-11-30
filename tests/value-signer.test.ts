import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Buffer } from 'node:buffer';
import * as bitcoin from 'bitcoinjs-lib';
import * as ecc from 'tiny-secp256k1';
import ECPairFactory from 'ecpair';
import { signAuthorizedValueOperationNative } from '../services/value-signer';
import { digestBitcoinPsbtOperation, type AuthorizedValueOperation } from '../services/value-operations';
import { createValueOperationEnvelope, digestValueOperationEnvelope } from '../services/value-operation-gate';
import { buildPsbt } from '../services/psbt';
import type { UTXO } from '../types';

const ECPair = ECPairFactory(ecc);
const net = bitcoin.networks.testnet;
const owner = ECPair.makeRandom({ network: net });
const { address: ownerAddress } = bitcoin.payments.p2wpkh({ pubkey: owner.publicKey, network: net });
const recipient = ECPair.makeRandom({ network: net });
const { address: recipientAddress } = bitcoin.payments.p2wpkh({ pubkey: recipient.publicKey, network: net });
const utxo: UTXO = {
    txid: '11'.repeat(32),
    vout: 0,
    amount: 100_000,
    address: ownerAddress!,
    status: 'confirmed',
    isFrozen: false,
    derivationPath: "m/84'/1'/0'/0/0",
    privacyRisk: 'Low',
};
const realPsbt = buildPsbt({
    utxos: [utxo],
    toAddress: recipientAddress!,
    amountSats: 50_000,
    changeAddress: ownerAddress!,
    feeRate: 5,
    network: 'testnet',
});
const ownerPubkeyHex = Buffer.from(owner.publicKey).toString('hex');

const mocks = vi.hoisted(() => ({
    native: vi.fn(),
    getPublicKeyNative: vi.fn(),
    signBatchNative: vi.fn(),
    consumeStage: vi.fn(),
    workerDerive: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
    Capacitor: { isNativePlatform: mocks.native },
    registerPlugin: vi.fn(() => ({ signBatch: mocks.signBatchNative })),
}));
vi.mock('../services/enclave-storage', () => ({
    getPublicKeyNative: mocks.getPublicKeyNative,
}));
vi.mock('../services/value-operations', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../services/value-operations')>();
    return { ...actual, consumeAuthorizedValueOperationStage: mocks.consumeStage };
});
vi.mock('../services/worker-manager', () => ({ workerManager: { derivePath: mocks.workerDerive } }));

const envelope = createValueOperationEnvelope({
    operationType: 'bitcoin-transfer', chain: 'bitcoin', layer: 'l1',
    canonicalOperationDigest: digestBitcoinPsbtOperation(realPsbt), network: 'testnet', purpose: 'test',
    domain: 'conxius.wallet', nonce: 'operation:test', challenge: 'confirm:test', audience: 'native-value-signer',
    protocolKeyIdentity: 'bitcoin-account-0', algorithm: 'secp256k1-ecdsa',
    providerStatus: 'verified', evidenceStatus: 'verified', providerDigest: '11'.repeat(32), evidenceDigest: '22'.repeat(32),
});
const envelopeDigest = digestValueOperationEnvelope(envelope);
const authorization = {
    kind: 'authorized',
    envelope,
    envelopeDigest,
    capability: { envelopeDigest },
} as unknown as AuthorizedValueOperation;

const request = {
    authorization,
    psbt: realPsbt,
    network: 'testnet' as const,
    vault: 'conxius_vault',
};

describe('native value signer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.native.mockReturnValue(true);
        mocks.getPublicKeyNative.mockResolvedValue({ pubkey: ownerPubkeyHex });
        mocks.consumeStage.mockReturnValue({ kind: 'consumed', stage: 'sign', envelopeDigest: authorization.envelopeDigest });
        mocks.signBatchNative.mockImplementation(async ({ hashes }: { hashes: string[] }) => ({
            signatures: hashes.map((hash) => ({
                signature: Buffer.from(ecc.sign(Buffer.from(hash, 'hex'), owner.privateKey!)).toString('hex'),
                pubkey: ownerPubkeyHex,
            })),
        }));
    });

    it('never invokes native or worker signing on web', async () => {
        mocks.native.mockReturnValue(false);
        await expect(signAuthorizedValueOperationNative(request)).resolves.toEqual({
            kind: 'unsupported', reason: 'non_native_platform',
        });
        expect(mocks.getPublicKeyNative).not.toHaveBeenCalled();
        expect(mocks.signBatchNative).not.toHaveBeenCalled();
        expect(mocks.workerDerive).not.toHaveBeenCalled();
    });

    it('consumes the exact sign stage immediately before native signing', async () => {
        const outcome = await signAuthorizedValueOperationNative(request);
        expect(outcome).toMatchObject({
            kind: 'signed',
            signed: {
                kind: 'signed-bitcoin-value-operation',
                network: 'testnet',
            },
        });
        if (outcome.kind !== 'signed') throw new Error(`expected signed, received ${outcome.kind}`);
        expect(Object.isFrozen(outcome.signed)).toBe(true);

        const tx = bitcoin.Transaction.fromHex(outcome.signed.transactionHex);
        expect(tx.ins.length).toBe(1);
        expect(tx.outs.length).toBe(2);
        expect(tx.outs[0].value).toBe(50_000n);
        expect(tx.ins[0].witness.length).toBe(2);

        expect(mocks.consumeStage).toHaveBeenCalledWith(authorization, 'sign', authorization.envelopeDigest);
        expect(mocks.consumeStage.mock.invocationCallOrder[0]).toBeLessThan(mocks.signBatchNative.mock.invocationCallOrder[0]);
        expect(mocks.getPublicKeyNative.mock.invocationCallOrder[0]).toBeLessThan(mocks.consumeStage.mock.invocationCallOrder[0]);
        expect(mocks.signBatchNative.mock.calls[0][0].hashes).toHaveLength(1);
        expect(mocks.workerDerive).not.toHaveBeenCalled();
    });

    it('does not call native signing when the capability is forged, mismatched, or already consumed', async () => {
        for (const reason of ['forged_authorization', 'mismatched_authorization', 'consumed_authorization'] as const) {
            mocks.consumeStage.mockReturnValueOnce({ kind: 'rejected', reason });
            await expect(signAuthorizedValueOperationNative(request)).resolves.toEqual({ kind: 'rejected', reason });
        }
        expect(mocks.signBatchNative).not.toHaveBeenCalled();
        expect(mocks.workerDerive).not.toHaveBeenCalled();
    });

    it('returns typed failure after native rejection without fallback', async () => {
        mocks.signBatchNative.mockRejectedValueOnce(new Error('rejected'));
        await expect(signAuthorizedValueOperationNative(request)).resolves.toEqual({
            kind: 'rejected', reason: 'native_signing_failed',
        });
        expect(mocks.workerDerive).not.toHaveBeenCalled();
    });
});
