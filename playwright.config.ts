import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * Load e2e credentials from `.env.e2e` (git-ignored) into process.env, without
 * adding a dotenv dependency. Missing file is fine — the authenticated journey
 * skips itself when E2E_EMAIL / E2E_PASSWORD are unset. Existing env vars win,
 * so CI can inject secrets instead of a file.
 */
function loadE2eEnv() {
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const raw = readFileSync(resolve(here, '.env.e2e'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch {
    // No .env.e2e present — authenticated journey will skip.
  }
}

loadE2eEnv();

/**
 * End-to-end tests run against the dev server. Playwright starts it
 * automatically (webServer) so `npm run test:e2e` is one command.
 * Unit/component tests are separate — those use Vitest.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
