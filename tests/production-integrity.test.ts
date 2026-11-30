import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { PRODUCTION_GATEWAY_URL, endpointsFor } from '../services/network';
import { STACKS_DEFAULT_PATH } from '../services/stacks';

const source = (relative: string) => readFileSync(path.join(process.cwd(), relative), 'utf8');

describe('production network and derivation defaults', () => {
  it('routes the default gateway to the production host', () => {
    expect(PRODUCTION_GATEWAY_URL).toBe('https://api.conxian-labs.com');
  });

  it('uses mainnet endpoints for the mainnet network', () => {
    const endpoints = endpointsFor('mainnet');
    expect(endpoints.BTC_API).toBe('https://mempool.space/api');
    expect(endpoints.STX_API).toBe('https://api.mainnet.hiro.so');
    expect(endpoints.LIQUID_API).toBe('https://blockstream.info/liquid/api');
  });

  it('keeps the Stacks signing path on mainnet coin type', () => {
    expect(STACKS_DEFAULT_PATH).toBe("m/44'/5757'/0'/0/0");
  });

  it('keeps the identity signing path on mainnet coin type', () => {
    expect(source('services/enclave-storage.ts')).toContain(`"m/84'/0'/0'/0/0"`);
  });

  it('does not ship testnet BIP-84 derivation paths in services', () => {
    const serviceSources = readdirSync(path.join(process.cwd(), 'services'))
      .filter((file) => file.endsWith('.ts'))
      .map((file) => source(path.join('services', file)))
      .join('\n');
    expect(serviceSources).not.toContain("m/84'/1'");
  });
});
