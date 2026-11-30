import { describe, expect, it } from 'vitest';
import { decryptJson, encryptJson, isSeedEnvelope } from '../services/seed';

const SECRET = {
  version: '1.9.5',
  walletConfig: { type: 'single', mnemonicVault: 'abandon ability able about above absent' },
};

describe('PIN vault crypto (encryptJson / decryptJson)', () => {
  it('round-trips a JSON value under the correct PIN', async () => {
    const envelope = await encryptJson(SECRET, '1234');
    await expect(decryptJson(envelope, '1234')).resolves.toEqual(SECRET);
  });

  it('produces an AES-GCM envelope with no plaintext leakage', async () => {
    const envelope = await encryptJson(SECRET, '1234');
    expect(envelope).not.toContain('abandon');
    expect(envelope).not.toContain('mnemonicVault');
    expect(isSeedEnvelope(JSON.parse(envelope))).toBe(true);
  });

  it('fails closed on a wrong PIN', async () => {
    const envelope = await encryptJson(SECRET, '1234');
    await expect(decryptJson(envelope, '4321')).rejects.toThrow('Invalid Credentials');
  });

  it('fails closed on tampered ciphertext (GCM authentication)', async () => {
    const envelope = JSON.parse(await encryptJson(SECRET, '1234'));
    envelope.data[0] = envelope.data[0] ^ 0xff;
    await expect(decryptJson(JSON.stringify(envelope), '1234')).rejects.toThrow('Invalid Credentials');
  });

  it('uses a fresh salt/iv per encryption so ciphertext is non-deterministic', async () => {
    const a = await encryptJson(SECRET, '1234');
    const b = await encryptJson(SECRET, '1234');
    expect(a).not.toEqual(b);
  });

  it('isSeedEnvelope only accepts the v1 envelope, never legacy plaintext', () => {
    expect(isSeedEnvelope({ version: '1.9.5' })).toBe(false);
    expect(isSeedEnvelope(SECRET)).toBe(false);
    expect(isSeedEnvelope('not-an-envelope')).toBe(false);
    expect(isSeedEnvelope(null)).toBe(false);
    expect(isSeedEnvelope({ v: 1, salt: [], iv: [], data: [] })).toBe(true);
  });
});
