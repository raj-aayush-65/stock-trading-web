import { defineConfig, loadEnv, type UserConfig } from 'vite';
import type { InlineConfig } from 'vitest/node';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Vite's config type doesn't include Vitest's `test` key; declare the union
// explicitly so `tsc -b` accepts it without relying on triple-slash ambient
// augmentation (which isn't picked up under project-reference builds).
type ViteConfigWithTest = UserConfig & { test?: InlineConfig };

/**
 * Resolve the API base URL ONCE here, with a single, explicit, logged order of
 * precedence — so there is exactly one place this is decided and no silent
 * surprises (this file is the "absolute fix" for the API-URL confusion):
 *
 *   1. process env `VITE_API_URL`  (Vercel/CI dashboard var) — ALWAYS wins.
 *   2. a committed `.env[.mode]`   `VITE_API_URL`            — local convenience.
 *   3. local dev server only       → http://localhost:8000.
 *   4. a deployed BUILD with none of the above → FAIL LOUDLY (no silent
 *      localhost baked into a shipped bundle).
 *
 * Injected via `define` so it bypasses Vite's ".env file beats process env"
 * precedence for VITE_ vars — the dashboard value can no longer be shadowed by
 * a committed file.
 */
function resolveApiUrl(mode: string, command: 'build' | 'serve'): string {
  const fromProcess = process.env.VITE_API_URL?.trim();
  const fromEnvFile = loadEnv(mode, process.cwd(), '').VITE_API_URL?.trim();
  const resolved = fromProcess || fromEnvFile || '';

  if (resolved) {
    const source = fromProcess ? 'process env (dashboard/CI)' : `.env (${mode})`;
    console.log(`[vite] VITE_API_URL = ${resolved}  (from ${source})`);
    return resolved;
  }
  if (command === 'serve') {
    console.log('[vite] VITE_API_URL unset — local dev fallback http://localhost:8000');
    return 'http://localhost:8000';
  }
  throw new Error(
    '[vite] VITE_API_URL is not set for this build. Set it in the Vercel ' +
      'project env vars (per environment) or in a committed .env file. Refusing ' +
      'to bake a localhost URL into a deployed bundle.',
  );
}

// https://vite.dev/config/  (function form: receives { mode, command })
const config = ({
  mode,
  command,
}: {
  mode: string;
  command: 'build' | 'serve';
}): ViteConfigWithTest => ({
  // Resolved here and injected so the app reads a guaranteed value.
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(resolveApiUrl(mode, command)),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Playwright specs live in e2e/ and run with their own runner.
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      // What's excluded and why (see .kiro/steering/testing.md "ignorable"):
      //  - bootstrap/entry + router composition: no logic to unit-test
      //  - thin env config, barrel re-exports, type decls
      //  - screens / context / socket hook: UI-integration, covered by
      //    Playwright e2e rather than unit tests
      exclude: [
        'src/main.tsx',
        'src/App.tsx',
        'src/config/**',
        'src/vite-env.d.ts',
        'src/**/index.ts',
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/features/**/*Screen.tsx',
        'src/features/**/AuthShell.tsx',
        'src/features/**/AuthContext.tsx',
        'src/features/**/RequireAuth.tsx',
        'src/features/realtime/**',
        'src/features/**/types.ts', // type-only declarations (no runtime)
        'src/features/**/schemas.ts', // declarative Zod schemas (validated via forms + e2e)
        'src/features/**/api.ts', // thin API bindings over apiClient (e2e-covered)
        'src/features/**/mockData.ts', // sample/demo fixtures (not a feature)
        'src/i18n/**', // i18n config + locale data (no logic)
        'src/ui/form/**', // RHF-bound field wrappers (Controller glue, e2e-covered)
        'src/ui/shell/**', // presentational app chrome (header/sidebar, e2e-covered)
        'src/ui/toast/**', // presentational toast viewport (e2e-covered)
        'src/ui/theme/theme.ts', // static palette/token data
        'src/ui/theme/tokens.ts', // static token data
        'src/ui/theme/useTheme.ts', // thin store selector hook
        'src/ui/theme/ThemeToggle.tsx', // small presentational component (e2e-covered)
        'src/app/**', // router/layout composition (e2e-covered)
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});

export default defineConfig(config as never);
