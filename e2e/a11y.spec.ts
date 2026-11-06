import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Automated accessibility checks with axe-core on the key unauthenticated
 * pages. This is a real, runnable a11y gate (not a manual checklist) — it flags
 * WCAG A/AA violations. Full conformance still needs manual AT testing
 * (see docs/ACCESSIBILITY.md). Report-only by default via the quality runner.
 */
const PAGES = ['/login', '/signup'];

for (const path of PAGES) {
  test(`a11y: ${path} has no serious/critical violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();

    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    // Log a readable summary so report mode is useful even when it passes.
    if (serious.length) {
      console.log(
        `axe ${path}:\n` + serious.map((v) => `  [${v.impact}] ${v.id}: ${v.help}`).join('\n'),
      );
    }
    expect(serious, `serious/critical a11y violations on ${path}`).toEqual([]);
  });
}
