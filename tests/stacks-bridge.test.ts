import { beforeEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({
  stacksAddressNative: vi.fn(),
  stacksSignDigestNative: vi.fn(),
}));

vi.mock('../services/enclave-storage', () => native);

import {
  STACKS_DEFAULT_PATH,
  deriveStacksAddress,
  signStacksDigest,
} from '../services/stacks';

describe('Stacks native signing boundary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('derives the mainnet address through the native boundary', async () => {
    native.stacksAddressNative.mockResolvedValue({ address: 'SP2J6K76H5B6A8A5C6A8A5C6A8A5C6A8A5C6A8A5' });

    await expect(deriveStacksAddress()).resolves.toBe('SP2J6K76H5B6A8A5C6A8A5C6A8A5C6A8A5C6A8A5');
    expect(native.stacksAddressNative).toHaveBeenCalledWith({
      path: STACKS_DEFAULT_PATH,
      network: 'mainnet',
    });
  });

  it('signs a digest through the native boundary and returns its signature', async () => {
    const digest = 'a'.repeat(64);
    native.stacksSignDigestNative.mockResolvedValue({ signature: 'b'.repeat(130) });

    await expect(signStacksDigest(digest)).resolves.toBe('b'.repeat(130));
    expect(native.stacksSignDigestNative).toHaveBeenCalledWith({
      path: STACKS_DEFAULT_PATH,
      network: 'mainnet',
      digest,
    });
  });

  it('propagates native rejection', async () => {
    native.stacksSignDigestNative.mockRejectedValue(new Error('digest must be 32 bytes'));

    await expect(signStacksDigest('')).rejects.toThrow('digest must be 32 bytes');
  });
});
