import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Buffer } from 'node:buffer';
import * as bitcoin from 'bitcoinjs-lib';
import * as ecc from 'tiny-secp256k1';
import ECPairFactory from 'ecpair';
import type { EvidenceVerificationRequest, EvidenceVerificationResult } from '../services/value-operation-gate';

const mocks = vi.hoisted(() => ({
    verifier: undefined as undefined | ((request: EvidenceVerificationRequest) => Promise<EvidenceVerificationResult>),
    getPublicKeyNative: vi.fn(),
    signBatchNative: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
    Capacitor: { isNativePlatform: () => true },
    registerPlugin: vi.fn(() => ({ signBatch: mocks.signBatchNative })),
}));
vi.mock('../services/value-operation-evidence-verifier', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../services/value-operation-evidence-verifier')>();
    return {
        ...actual,
        verifyValueOperationEvidence: (request: EvidenceVerificationRequest) => mocks.verifier!(request),
    };
});
vi.mock('../services/enclave-storage', () => ({
    getPublicKeyNative: mocks.getPublicKeyNative,
}));

import {
    createValueOperationEnvelope,
    digestValueOperationEnvelope,
} from '../services/value-operation-gate';
import {
    createBitcoinPsbtOperationPayload,
    createDeterministicValueOperationIntent,
    prepareValueOperationAuthorization,
    requestValueOperationAuthorization,
} from '../services/value-operations';
import { signAuthorizedValueOperationNative } from '../services/value-signer';
import { buildPsbt } from '../services/psbt';
import type { UTXO } from '../types';

const ECPair = ECPairFactory(ecc);
const net = bitcoin.networks.testnet;
const owner = ECPair.makeRandom({ network: net });
const { address: ownerAddress } = bitcoin.payments.p2wpkh({ pubkey: owner.publicKey, network: net });
const recipient = ECPair.makeRandom({ network: net });
const { address: recipientAddress } = bitcoin.payments.p2wpkh({ pubkey: recipient.publicKey, network: net });
const utxo: UTXO = {
    txid: '11'.repeat(32), vout: 0, amount: 100_000, address: ownerAddress!,
    status: 'confirmed', isFrozen: false, derivationPath: "m/84'/1'/0'/0/0", privacyRisk: 'Low',
};
const psbtA = buildPsbt({
    utxos: [utxo], toAddress: recipientAddress!, amountSats: 50_000,
    changeAddress: ownerAddress!, feeRate: 5, network: 'testnet',
});
const psbtB = buildPsbt({
    utxos: [utxo], toAddress: recipientAddress!, amountSats: 40_000,
    changeAddress: ownerAddress!, feeRate: 5, network: 'testnet',
});
const ownerPubkeyHex = Buffer.from(owner.publicKey).toString('hex');

function verifiedBinding(request: EvidenceVerificationRequest): EvidenceVerificationResult {
    const envelope = createValueOperationEnvelope({
        operationType: request.intent.operationType,
        chain: request.intent.chain,
        layer: request.intent.layer,
        canonicalOperationDigest: request.canonicalOperationDigest,
        network: request.intent.network,
        purpose: request.intent.purpose,
        domain: request.intent.domain,
        nonce: request.intent.nonce,
        challenge: request.intent.challenge,
        audience: request.intent.audience,
        protocolKeyIdentity: request.custody.protocolKeyIdentity,
        algorithm: request.custody.algorithm,
        providerStatus: 'verified',
        evidenceStatus: 'verified',
        providerDigest: '11'.repeat(32),
        evidenceDigest: '22'.repeat(32),
    });
    return {
        kind: 'verified',
        resultClass: 'authoritative',
        providerStatus: 'verified',
        evidenceStatus: 'verified',
        providerDigest: '11'.repeat(32),
        evidenceDigest: '22'.repeat(32),
        boundEnvelopeDigest: digestValueOperationEnvelope(envelope),
        localAuthorizationExpiresAtMs: Date.now() + 10_000,
    };
}

async function authorizePsbt(psbt: string) {
    const prepared = prepareValueOperationAuthorization({
        intent: createDeterministicValueOperationIntent({
            operationType: 'bitcoin-transfer', chain: 'bitcoin', layer: 'l1',
            payload: createBitcoinPsbtOperationPayload(psbt), network: 'testnet',
            purpose: `artifact-binding-${psbt}`, domain: 'conxius.wallet', audience: 'native-value-signer',
        }),
        summary: { title: 'Authorize transfer', action: 'Send Bitcoin', amount: '1 sat', network: 'testnet', purpose: 'Test' },
        custody: { boundary: 'wallet-native-enclave', protocolKeyIdentity: 'bitcoin-account-0', algorithm: 'secp256k1-ecdsa' },
        evidence: { opaqueEvidence: { test: 'verified' } },
    });
    const authorization = await requestValueOperationAuthorization(prepared, 'confirmed');
    if (authorization.kind !== 'authorized') throw new Error('Expected test authorization.');
    return authorization;
}

describe('authorized PSBT artifact binding', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.verifier = async (request) => verifiedBinding(request);
        mocks.getPublicKeyNative.mockResolvedValue({ pubkey: ownerPubkeyHex });
        mocks.signBatchNative.mockImplementation(async ({ hashes }: { hashes: string[] }) => ({
            signatures: hashes.map((hash) => ({
                signature: Buffer.from(ecc.sign(Buffer.from(hash, 'hex'), owner.privateKey!)).toString('hex'),
                pubkey: ownerPubkeyHex,
            })),
        }));
    });

    it('rejects swapping PSBT B beside a genuine authorization for PSBT A without native calls or stage consumption', async () => {
        const authorization = await authorizePsbt(psbtA);

        await expect(signAuthorizedValueOperationNative({
            authorization, psbt: psbtB, network: 'testnet', vault: 'test-vault',
        })).resolves.toEqual({ kind: 'rejected', reason: 'mismatched_authorization' });
        expect(mocks.getPublicKeyNative).not.toHaveBeenCalled();
        expect(mocks.signBatchNative).not.toHaveBeenCalled();

        await expect(signAuthorizedValueOperationNative({
            authorization, psbt: psbtA, network: 'testnet', vault: 'test-vault',
        })).resolves.toMatchObject({ kind: 'signed' });
        expect(mocks.signBatchNative).toHaveBeenCalledOnce();
    });

    it.each([
        ['public-key fetch failure', () => mocks.getPublicKeyNative.mockRejectedValueOnce(new Error('unavailable'))],
        ['malformed public key', () => mocks.getPublicKeyNative.mockResolvedValueOnce({ pubkey: 'not-a-key' })],
    ] as const)('does not consume on %s and permits a valid retry with the same real authorization', async (_name, failPreparation) => {
        const authorization = await authorizePsbt(psbtA);
        failPreparation();

        await expect(signAuthorizedValueOperationNative({
            authorization, psbt: psbtA, network: 'testnet', vault: 'test-vault',
        })).resolves.toMatchObject({ kind: expect.stringMatching(/rejected|unsupported/) });
        expect(mocks.signBatchNative).not.toHaveBeenCalled();

        await expect(signAuthorizedValueOperationNative({
            authorization, psbt: psbtA, network: 'testnet', vault: 'test-vault',
        })).resolves.toMatchObject({ kind: 'signed' });
        expect(mocks.signBatchNative).toHaveBeenCalledOnce();
    });

    it('rejects a malformed PSBT before native signing', async () => {
        const malformed = '70736274ff00ff';
        const authorization = await authorizePsbt(malformed);

        await expect(signAuthorizedValueOperationNative({
            authorization, psbt: malformed, network: 'testnet', vault: 'test-vault',
        })).resolves.toEqual({ kind: 'rejected', reason: 'invalid_native_artifact' });
        expect(mocks.signBatchNative).not.toHaveBeenCalled();
    });
});
