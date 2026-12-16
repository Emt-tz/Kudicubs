import { expect, test, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, apiSignIn, signInAs } from "./helpers";

// Needs the local stack, `node scripts/seed.mjs` and `node scripts/seed-school.mjs`.
// One sign-in at a time: the local mail service sends one code per second per address.
test.describe.configure({ mode: "serial" });

const ADMIN = "school-admin@example.com";
const TEACHER = "teacher@example.com";
const OTHER_ADMIN = "other-school-admin@example.com";
const PARENT = "parent@example.com";

const NAV = ["Overview", "Learners", "Classes", "Learning Progress", "Game Activities", "Teacher Resources", "Reports", "School Settings"];
const PAGES: [string, RegExp][] = [
  ["/school", /School overview/],
  ["/school/learners", /^Learners$/],
  ["/school/classes", /^Classes$/],
  ["/school/progress", /Learning progress/],
  ["/school/activities", /Game activities/],
  ["/school/resources", /Teacher resources/],
  ["/school/reports", /^Reports$/],
  ["/school/reports/weekly", /Weekly school summary/],
  ["/school/reports/class-performance", /Class performance/],
  ["/school/reports/learner-progress", /Learner progress/],
  ["/school/reports/engagement", /Engagement report/],
  ["/school/settings", /School settings/],
];

async function noRuntimeErrors(page: Page, url: string, heading: RegExp) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto(url);
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  expect(errors).toEqual([]);
}

test.describe("signed out and wrong role", () => {
  test("every school page sends a signed-out visitor to school sign-in", async ({ page }) => {
    for (const [url] of PAGES) {
      await page.goto(url);
      await expect(page).toHaveURL(/\/school\/signin$/);
    }
    await expect(page.getByRole("heading", { name: "Sign in to the School portal" })).toBeVisible();
  });

  test("the CSV export refuses a signed-out request", async ({ request }) => {
    const res = await request.get("/school/reports/weekly/export", { maxRedirects: 0 });
    expect([307, 308, 401]).toContain(res.status());
  });

  test("a parent (no school role) lands on no-access and sees no school data", async ({ page }) => {
    await signInAs(page, PARENT);
    await page.goto("/school/learners");
    await expect(page).toHaveURL(/\/school\/no-access$/);
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
  });

  test("a parent cannot read school tables or the school functions through the API", async () => {
    const { supabase } = await apiSignIn(PARENT);
    for (const t of ["schools", "school_staff", "classes", "class_teachers", "class_learners"] as const) {
      const { data } = await supabase.from(t).select("*");
      expect(data ?? [], t).toEqual([]);
    }
    const { data: schoolRows } = await supabase.from("schools").select("id");
    expect(schoolRows).toEqual([]);
    // a parent still reads their own children
    const { data: kids } = await supabase.from("child_profiles").select("nickname");
    expect((kids ?? []).length).toBeGreaterThanOrEqual(4);
  });
});

test.describe("school admin", () => {
  test("sign in through the page, then see the full navigation and the overview", async ({ page }) => {
    await page.goto("/school/signin");
    await page.getByLabel("School email").fill(ADMIN);
    const since = Date.now() - 500;
    await page.getByRole("button", { name: "Send me a code" }).click();
    const { getMailCode } = await import("./helpers");
    await page.getByLabel("6-digit code").fill(await getMailCode(ADMIN, { since }));
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/school$/);
    const nav = page.getByRole("navigation", { name: "Sections" });
    for (const label of NAV) await expect(nav.getByRole("link", { name: label })).toBeVisible();
    await expect(page.getByText("Role: School admin")).toBeVisible();
    await expect(page.getByText("Learning snapshot")).toBeVisible();
    await expect(page.getByText("Classes needing attention")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your pathway" })).toBeVisible();
  });

  test("all school pages render with real data and no runtime errors", async ({ page }) => {
    await signInAs(page, ADMIN);
    for (const [url, heading] of PAGES) await noRuntimeErrors(page, url, heading);
  });

  test("overview shows both classes and the roster hides the learner awaiting consent", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/classes");
    await expect(page.getByRole("link", { name: "Class 4B" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 6A" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 3R" })).toHaveCount(0);
    await page.goto("/school/learners");
    await expect(page.getByRole("link", { name: "Esi", exact: true })).toBeVisible();
    await expect(page.getByText("Awaiting consent").first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "Yaw" })).toHaveCount(0); // nickname withheld until consent
    await expect(page.locator("#main")).not.toContainText(/@example\.com/); // no emails on learner pages
  });

  test("a class profile shows participation, completed missions and strand progress", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/classes");
    await page.getByRole("link", { name: "Class 4B" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Class 4B" })).toBeVisible();
    await expect(page.getByText("Participation this week")).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Financial planning" })).toBeVisible();
    await page.getByRole("link", { name: "Esi" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Esi" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent missions" })).toBeVisible();
  });

  test("settings shows staff and roles; admin sees the settings page", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/settings");
    await expect(page.getByRole("cell", { name: TEACHER })).toBeVisible();
    await expect(page.getByRole("cell", { name: OTHER_ADMIN })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Setup checklist" })).toBeVisible();
  });

  test("print report: print button and CSV download", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/reports/class-performance");
    await expect(page.getByRole("button", { name: "Print report" })).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { __printed: number }).__printed = 0;
      window.print = () => { (window as unknown as { __printed: number }).__printed++; };
    });
    await page.getByRole("button", { name: "Print report" }).click();
    expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("navigation", { name: "Sections" })).toBeHidden();
    await expect(page.getByRole("heading", { level: 1, name: "Class performance" })).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    const res = await page.request.get("/school/reports/learner-progress/export");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/csv");
    const body = await res.text();
    expect(body).toContain("Learner,Class,Age");
    expect(body).toContain("Esi");
    expect(body).not.toMatch(/@example\.com/);
  });

  test("unknown report and unknown class are the designed not-found page", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/reports/nope");
    await expect(page.getByRole("heading", { name: "We could not find that" })).toBeVisible();
    await page.goto("/school/classes/00000000-0000-4000-8000-000000000000");
    await expect(page.getByRole("heading", { name: "We could not find that" })).toBeVisible();
  });

  test("designed states open with ?state= (demo states on)", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/learners?state=error");
    // only when NEXT_PUBLIC_DEMO_STATES=1, which .env.example sets for local runs
    await expect(page.getByRole("heading", { name: "We could not load this" })).toBeVisible();
    await page.goto("/school/learners?state=empty");
    await expect(page.getByRole("heading", { name: "No learners yet" })).toBeVisible();
  });
});

test.describe("teacher", () => {
  test("sees only the assigned class, no settings, and cannot open another class", async ({ page }) => {
    await signInAs(page, TEACHER);
    await page.goto("/school");
    await expect(page.getByText("Role: Teacher")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Sections" });
    await expect(nav.getByRole("link", { name: "School Settings" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Reports" })).toBeVisible();

    await page.goto("/school/classes");
    await expect(page.getByRole("link", { name: "Class 4B" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 6A" })).toHaveCount(0);

    await page.goto("/school/learners");
    await expect(page.getByRole("link", { name: "Esi", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Zara", exact: true })).toHaveCount(0);

    await page.goto("/school/settings");
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();

    // direct URL to a class of the same school that is not assigned: indistinguishable from not found
    const supabase = await signInAs(page, ADMIN);
    const { data: c6a } = await supabase.from("classes").select("id").eq("name", "Class 6A").single();
    await signInAs(page, TEACHER);
    await page.goto(`/school/classes/${c6a!.id}`);
    await expect(page.getByRole("heading", { name: "We could not find that" })).toBeVisible();
  });

  test("the teacher's reports and CSV contain only their class", async ({ page }) => {
    await signInAs(page, TEACHER);
    await page.goto("/school/reports/learner-progress");
    await expect(page.getByRole("cell", { name: "Esi" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Zara" })).toHaveCount(0);
    const csv = await (await page.request.get("/school/reports/learner-progress/export")).text();
    expect(csv).toContain("Esi");
    expect(csv).not.toContain("Zara");
    expect(csv).not.toContain("Nia");
  });

  test("database: a teacher reads only their class and never the family tables", async () => {
    const { supabase } = await apiSignIn(TEACHER);
    const { data: classes } = await supabase.from("classes").select("name");
    expect((classes ?? []).map((c) => c.name)).toEqual(["Class 4B"]);
    for (const t of ["child_profiles", "mission_attempts", "wallet_events", "parents"] as const) {
      const { data } = await supabase.from(t).select("*");
      expect(data ?? [], t).toEqual([]);
    }
    const { data: staff } = await supabase.from("school_staff").select("email");
    expect((staff ?? []).map((s) => s.email)).toEqual([TEACHER]); // only their own row
    const { data: schools } = await supabase.from("schools").select("id");
    const { data: roster } = await supabase.rpc("school_learner_roster", { p_school: schools![0].id });
    const names = (roster as { nickname: string | null }[]).map((r) => r.nickname);
    expect(names).toEqual(expect.arrayContaining(["Esi", "Kwame", "Ama", "Kofi"]));
    expect(names).not.toContain("Zara");
    const w = await supabase.from("classes").insert({ school_id: schools![0].id, name: "Hack" });
    expect(w.error).not.toBeNull(); // clients cannot write
  });
});

test.describe("isolation between schools", () => {
  test("another school's admin sees only their own school, never Greenfield's learners", async ({ page }) => {
    const supabase = await signInAs(page, OTHER_ADMIN);
    await page.goto("/school/learners");
    await expect(page.getByRole("link", { name: "Nia", exact: true })).toBeVisible();
    for (const n of ["Esi", "Ama", "Zara", "Kofi"]) await expect(page.getByRole("link", { name: n, exact: true })).toHaveCount(0);
    await page.goto("/school/settings");
    await expect(page.getByRole("cell", { name: ADMIN })).toHaveCount(0);
    await expect(page.getByRole("cell", { name: OTHER_ADMIN })).toBeVisible();

    // asking the functions for the other school's id returns nothing, not an error leak
    const { data: green } = await (await apiSignIn(ADMIN)).supabase.from("schools").select("id").limit(1).single();
    const { data: leak, error } = await supabase.rpc("school_learner_roster", { p_school: green!.id });
    expect(error).toBeNull();
    expect(leak).toEqual([]);
    const { data: act } = await supabase.rpc("school_activity", { p_school: green!.id });
    expect(act).toEqual([]);
    const { data: schools } = await supabase.from("schools").select("name");
    expect(schools).toEqual([{ name: "Riverside Demo Academy" }]);
  });

  test("an anonymous client cannot call the school functions", async () => {
    const anon = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, { cookies: { getAll: () => [], setAll: () => {} } });
    const r = await anon.rpc("school_learner_roster", { p_school: "00000000-0000-4000-8000-000000000000" });
    expect(r.error).not.toBeNull();
  });
});
