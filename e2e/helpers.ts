import { expect, type Page } from '@playwright/test';
import { webcrypto } from 'node:crypto';

/**
 * The wallet now requires an initialized, PIN-encrypted vault. These helpers seed a
 * known encrypted vault (PIN `123456`) so each test boots to a deterministic lock
 * screen, unlocks, and reaches the dashboard. A fresh document re-locks by design.
 */
export const TEST_PIN = '123456';

const TEST_VAULT_STATE = { version: '1.9.5', mode: 'sovereign' } as const;

let vaultEnvelopeCache: string | null = null;

/** Builds the same PBKDF2(200k)+AES-256-GCM envelope that `services/seed.ts` produces. */
async function buildVaultEnvelope(): Promise<string> {
  if (vaultEnvelopeCache) return vaultEnvelopeCache;
  const enc = new TextEncoder();
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await webcrypto.subtle.importKey('raw', enc.encode(TEST_PIN), 'PBKDF2', false, ['deriveKey']);
  const key = await webcrypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const ciphertext = await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(TEST_VAULT_STATE)));
  vaultEnvelopeCache = JSON.stringify({
    v: 1,
    salt: Array.from(salt),
    iv: Array.from(iv),
    data: Array.from(new Uint8Array(ciphertext)),
  });
  return vaultEnvelopeCache;
}

/**
 * Clears storage and (by default) seeds a known encrypted vault before navigation so
 * each test is independent and boots to a deterministic lock screen. Pass
 * `{ seedVault: false }` to exercise the first-run onboarding path.
 */
export async function resetBrowserState(page: Page, opts: { seedVault?: boolean } = {}): Promise<void> {
  const vault = (opts.seedVault ?? true) ? await buildVaultEnvelope() : null;
  await page.addInitScript((vaultJson: string | null) => {
    // Reset only the first document in this test. A reload is part of the
    // persistence contract and must retain the fixture set by the test.
    if (!sessionStorage.getItem('__playwright_state_reset')) {
      localStorage.clear();
      sessionStorage.clear();
      if (vaultJson) localStorage.setItem('conxius_vault', vaultJson);
      sessionStorage.setItem('__playwright_state_reset', '1');
    }
  }, vault);
}

/** Unlocks the lock screen with the test PIN if it is currently shown. */
export async function unlockIfLocked(page: Page): Promise<void> {
  const unlock = page.getByRole('button', { name: 'Unlock Enclave', exact: true });
  if (!(await unlock.isVisible().catch(() => false))) return;
  for (const digit of TEST_PIN) {
    await page.getByRole('button', { name: digit, exact: true }).click();
  }
  await unlock.click();
}

export async function waitForWalletShell(page: Page): Promise<void> {
  const dashboard = page.getByRole('button', { name: 'Open Satoshi AI Chat', exact: true });
  const unlock = page.getByRole('button', { name: 'Unlock Enclave', exact: true });

  // Wait until the boot sequence ends and either the lock screen or dashboard appears.
  await expect
    .poll(async () => (await unlock.isVisible().catch(() => false)) || (await dashboard.isVisible().catch(() => false)), {
      timeout: 25_000,
    })
    .toBe(true);

  await unlockIfLocked(page);

  await expect(dashboard).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Network Activity', exact: true })).toBeVisible({
    timeout: 20_000,
  });
}

export async function openFeature(page: Page, desktopLabel: string, mobileLabel: string): Promise<void> {
  const viewportWidth = page.viewportSize()?.width ?? 1280;

  if (viewportWidth < 768) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const menu = page.locator('div.p-6.pb-32.animate-in');
    const menuItem = menu.getByRole('button', { name: mobileLabel, exact: true });
    await expect(menuItem).toBeVisible();
    await menuItem.click();
    return;
  }

  await page.getByRole('button', { name: desktopLabel, exact: true }).click();
}

/**
* Legacy NTT persistence keys. The bridge clears these unbound identifiers on
* mount so they cannot restore synthetic pending or completed transfer state.
*/
export const bridgePersistenceKeys = {
  transaction: 'PENDING_NTT_TX',
  target: 'PENDING_NTT_TARGET',
} as const;
