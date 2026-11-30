import { test, expect } from '@playwright/test';
import { resetBrowserState, unlockIfLocked, waitForWalletShell, TEST_PIN } from './helpers';

/**
 * Wallet lifecycle: first-run onboarding, lock on boot, wrong/correct PIN, and re-lock.
 * Uses the shared vault-seeding helpers so the PIN/encryption path is exercised for real.
 */
test.describe('Wallet lifecycle — create, lock, unlock', () => {
  test('first run with no vault shows onboarding and hides the dashboard', async ({ page }) => {
    await resetBrowserState(page, { seedVault: false });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Initialize/i }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Open Satoshi AI Chat', exact: true })).toHaveCount(0);
  });

  test('seeded vault locks on boot; wrong PIN stays locked; correct PIN unlocks', async ({ page }) => {
    await resetBrowserState(page);
    await page.goto('/');

    const unlock = page.getByRole('button', { name: 'Unlock Enclave', exact: true });
    await expect(unlock).toBeVisible({ timeout: 25_000 });

    for (const digit of '999999') {
      await page.getByRole('button', { name: digit, exact: true }).click();
    }
    await unlock.click();
    await page.waitForTimeout(1500);
    await expect(unlock).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Satoshi AI Chat', exact: true })).toHaveCount(0);

    for (const digit of TEST_PIN) {
      await page.getByRole('button', { name: digit, exact: true }).click();
    }
    await unlock.click();
    await waitForWalletShell(page);
  });

  test('lock control re-locks the vault and re-unlocks', async ({ page }) => {
    await resetBrowserState(page);
    await page.goto('/');
    await waitForWalletShell(page);

    await page.getByTitle('Lock Enclave').click();
    await expect(page.getByRole('button', { name: 'Unlock Enclave', exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Open Satoshi AI Chat', exact: true })).toHaveCount(0);

    await unlockIfLocked(page);
    await waitForWalletShell(page);
  });
});
