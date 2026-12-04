/**
 * Playwright skeleton (not installed, not part of `pnpm test`).
 * To enable: `scripts/pnpm-locked.sh add -Dw @playwright/test && npx playwright install chromium`,
 * start the web app (E2E_BASE_URL, default http://localhost:3000) against the test API, then
 * `npx playwright test -c tests/e2e`.
 */
import { expect, test } from "@playwright/test";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const CODE = process.env.E2E_CERT_CODE ?? "PI-NPYM-58"; // seeded demo certificate

test.describe("/v/[code] public verify page", () => {
  test.skip(true, "skeleton — enable once Playwright is installed and the web app runs against the test API");

  test("valid certificate renders the holder, mission and noindex", async ({ page }) => {
    const res = await page.goto(`${BASE}/v/${CODE}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText(CODE)).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  });

  test("unknown code shows the not-found state", async ({ page }) => {
    await page.goto(`${BASE}/v/PI-ZZZZ-ZZ`);
    await expect(page.getByRole("textbox")).toBeVisible(); // "check another ID" box
  });
});
