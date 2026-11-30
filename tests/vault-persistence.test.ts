import { beforeEach, describe, expect, it } from 'vitest';
import { loadVault, persistState, STORAGE_KEY } from '../services/enclave-storage';

// The vitest environment is `node` (no DOM), so provide a minimal in-memory
// Web Storage for the vault's web persistence path.
function installMemoryStorage() {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => (mem.has(k) ? (mem.get(k) as string) : null),
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() {
      return mem.size;
    },
  };
  (globalThis as any).localStorage = storage;
  (globalThis as any).sessionStorage = storage;
}

const SECRET_STATE = {
  version: '1.9.5',
  mode: 'sovereign',
  walletConfig: {
    type: 'single',
    mnemonicVault: 'abandon ability able about above absent',
    backupVerified: true,
  },
};

describe('encrypted vault persistence (persistState / loadVault)', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('refuses to persist without a PIN (fail closed, nothing written)', async () => {
    await expect(persistState(SECRET_STATE, undefined)).rejects.toThrow(/PIN/);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('refuses a too-short PIN', async () => {
    await expect(persistState(SECRET_STATE, '12')).rejects.toThrow(/PIN/);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('stores ciphertext only — never the plaintext mnemonic', async () => {
    await persistState(SECRET_STATE, '1234');
    const stored = localStorage.getItem(STORAGE_KEY) as string;
    expect(stored).toBeTruthy();
    expect(stored).not.toContain('abandon');
    expect(stored).not.toContain('mnemonicVault');
    expect(JSON.parse(stored)).toMatchObject({ v: 1 });
  });

  it('round-trips with the correct PIN', async () => {
    await persistState(SECRET_STATE, '1234');
    await expect(loadVault('1234')).resolves.toEqual(SECRET_STATE);
  });

  it('rejects a wrong PIN', async () => {
    await persistState(SECRET_STATE, '1234');
    await expect(loadVault('9999')).rejects.toThrow('Invalid Credentials');
  });

  it('returns null when no vault exists', async () => {
    await expect(loadVault('1234')).resolves.toBeNull();
  });

  it('migrates a legacy plaintext vault by re-encrypting under the entered PIN', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SECRET_STATE));
    expect(localStorage.getItem(STORAGE_KEY)).toContain('abandon');

    const loaded = await loadVault('4321');
    expect(loaded).toEqual(SECRET_STATE);

    const after = localStorage.getItem(STORAGE_KEY) as string;
    expect(after).not.toContain('abandon');
    expect(JSON.parse(after)).toMatchObject({ v: 1 });

    await expect(loadVault('4321')).resolves.toEqual(SECRET_STATE);
    await expect(loadVault('0000')).rejects.toThrow('Invalid Credentials');
  });
});
