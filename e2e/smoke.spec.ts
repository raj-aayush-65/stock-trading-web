import { expect, test } from '@playwright/test';

/**
 * Smoke tests. Unauthenticated users are redirected to /login; the auth
 * screens render and client-side validation works. Expand with full
 * sign-up/sign-in journeys (against a test backend) as the suite grows.
 */
test('unauthenticated visit redirects to login', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('login form validates email', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
});

test('can navigate to signup', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Create one' }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
});
