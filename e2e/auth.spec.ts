import { expect, test } from '@playwright/test';

/**
 * Authenticated journey. Uses credentials from `.env.e2e` (git-ignored); see
 * `.env.e2e.example`. If the credentials are not set in the environment, this
 * journey is skipped so the suite still runs in clean checkouts / CI without
 * secrets. The account must be active in the target backend (signup alone
 * leaves it inactive and login is blocked).
 */
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
if (process.env.E2E_REQUIRE_AUTH === 'true' && (!email || !password)) {
  throw new Error(
    'Authenticated e2e requires E2E_EMAIL and E2E_PASSWORD for a synthetic development account.',
  );
}

test.describe('authenticated sign-in', () => {
  test.skip(!email || !password, 'Set E2E_EMAIL / E2E_PASSWORD in .env.e2e to run.');

  test('signs in and lands on the dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(email!);
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: 'Sign in' }).click();

    // On success we leave /login for the authenticated shell.
    await expect(page).not.toHaveURL(/\/login$/);
    await expect(page.getByText(/sample/i)).toBeVisible();
  });
});
