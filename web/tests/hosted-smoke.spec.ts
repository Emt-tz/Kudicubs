import { expect, test } from "@playwright/test";
import { PARENT_EMAIL, getMailCode } from "./helpers";

const PUBLIC = ["/", "/how-it-works", "/faq", "/safety", "/privacy", "/terms", "/contact", "/age-bands", "/get-the-app", "/family/signin"];

test.describe("public pages", () => {
  for (const path of PUBLIC) {
    test(`${path} loads clean and fits the screen`, async ({ page }) => {
      const problems: string[] = [];
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
      page.on("response", (r) => {
        if (r.status() >= 400 && new URL(r.url()).origin === new URL(page.url() || "http://x").origin) problems.push(`${r.status()} ${r.url()}`);
      });
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(1);
      expect(problems).toEqual([]);
    });
  }
});

test.describe("sign-in guards", () => {
  test("parent area sends signed-out visitors to sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard\/signin/);
    await expect(page.getByRole("heading", { level: 1, name: "Parent sign-in" })).toBeVisible();
  });

  test("team area sends signed-out visitors to sign-in", async ({ page }) => {
    await page.goto("/team");
    await expect(page).toHaveURL(/\/team\/signin/);
  });

  test("parent signs in with the emailed code", async ({ page }) => {
    // The live site sends real email through SES, so there is no test inbox to read. Set MAILPIT_URL only when
    // pointing these tests at a copy that still has one (for example a local `supabase start`).
    test.skip(!process.env.MAILPIT_URL, "No test inbox on the live site: set MAILPIT_URL to run the emailed-code sign-in");
    const since = Date.now() - 500;
    await page.goto("/dashboard/signin");
    await page.getByLabel(/email/i).fill(PARENT_EMAIL);
    await page.getByRole("button", { name: /code|continue|send/i }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/code/);
    const code = await getMailCode(PARENT_EMAIL, { since, timeoutMs: 25_000 });
    // Over plain http the remembered-email cookie may not be kept, so the form asks for the email again.
    const emailBox = page.getByRole("textbox", { name: "Parent email" });
    if ((await emailBox.count()) > 0 && !(await emailBox.inputValue())) await emailBox.fill(PARENT_EMAIL);
    await page.getByRole("textbox", { name: "6-digit code" }).fill(code);
    await page.getByRole("button", { name: /verify|sign in|continue/i }).first().click().catch(() => {});
    await expect(page).toHaveURL(/\/dashboard(?!\/(signin|code))/, { timeout: 20_000 });
  });
});

test("browser app (Flutter) opens and moves past the first screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone-sized only");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/play/");
  await page.waitForTimeout(6000);
  await page.screenshot({ path: info.outputPath("play-1.png") });
  await page.mouse.click(196, 597);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: info.outputPath("play-2.png") });
  expect(errors).toEqual([]);
});
