import { defineConfig, type UserConfig } from 'vite';
import type { InlineConfig } from 'vitest/node';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Vite's config type doesn't include Vitest's `test` key; declare the union
// explicitly so `tsc -b` accepts it without relying on triple-slash ambient
// augmentation (which isn't picked up under project-reference builds).
type ViteConfigWithTest = UserConfig & { test?: InlineConfig };

// https://vite.dev/config/
const config: ViteConfigWithTest = {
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
    // Bound worker contention so the final coverage run avoids spurious timeouts.
    maxWorkers: 2,
    minWorkers: 1,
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
        // Market: canvas chart (render-only; pure mapping in chartData.ts is
        // tested) and query/mutation-driven interactive widgets (e2e-covered).
        'src/features/market/PriceChart.tsx',
        'src/features/market/AddToWatchlist.tsx',
        'src/features/**/types.ts', // type-only declarations (no runtime)
        'src/features/**/schemas.ts', // declarative Zod schemas (validated via forms + e2e)
        'src/features/**/api.ts', // thin API bindings over apiClient (e2e-covered)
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
};

export default defineConfig(config as UserConfig);
