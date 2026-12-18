import { expect, test } from '@playwright/test';
import { assertAccessible, auditAccessibility } from '../src';

test.describe('Accessibility audit helper (@axe-core/playwright)', () => {
  test('passes on a clean accessible page', async ({ page }) => {
    await page.setContent(`
      <!doctype html>
      <html lang="en">
        <head><title>Accessible Page</title></head>
        <body>
          <main>
            <h1>System Overview</h1>
            <label for="search-input">Search</label>
            <input id="search-input" type="text" />
            <button type="button">Submit</button>
          </main>
        </body>
      </html>
    `);

    const result = await assertAccessible(page);
    expect(result.blockingViolations).toEqual([]);
    expect(result.passesCount).toBeGreaterThan(0);
  });

  test('fails on critical violations and supports excluding third-party widgets', async ({ page }) => {
    await page.setContent(`
      <!doctype html>
      <html lang="en">
        <head><title>Inaccessible Widget</title></head>
        <body>
          <main>
            <h1>Portal</h1>
            <div id="third-party-widget">
              <button type="button"></button>
            </div>
          </main>
        </body>
      </html>
    `);

    const audit = await auditAccessibility(page);
    expect(audit.blockingViolations.some((v) => v.id === 'button-name')).toBe(true);
    await expect(assertAccessible(page)).rejects.toThrow(/button-name/);

    const scoped = await assertAccessible(page, { exclude: ['#third-party-widget'] });
    expect(scoped.blockingViolations).toEqual([]);
  });
});
