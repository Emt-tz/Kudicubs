import { expect, test, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, apiSignIn, signInAs } from "./helpers";

// Needs the local stack, `node scripts/seed.mjs` and `node scripts/seed-school.mjs`.
// One sign-in at a time: the local mail service sends one code per second per address.
test.describe.configure({ mode: "serial" });

const ADMIN = "school-admin@example.com";
const TEACHER = "teacher@example.com";
const OTHER_ADMIN = "other-school-admin@example.com";
const KUDICUBS_ADMIN = "staff@example.com"; // a staff_users admin: the KudiCubs super admin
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

  test("overview shows both classes and the roster shows the learner awaiting consent, flagged", async ({ page }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/classes");
    await expect(page.getByRole("link", { name: "Class 4B" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 6A" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 3R" })).toHaveCount(0);
    await page.goto("/school/learners");
    await expect(page.getByRole("link", { name: "Esi", exact: true })).toBeVisible();
    await expect(page.getByText("Awaiting consent").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Yaw", exact: true })).toBeVisible(); // shown, not hidden, while consent is pending
    await expect(page.getByRole("button", { name: "Record consent" })).toBeVisible(); // admin can record it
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
    await expect(page.getByText(TEACHER, { exact: true })).toBeVisible();
    await expect(page.getByText(OTHER_ADMIN)).toHaveCount(0);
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
    await expect(page.getByText(ADMIN, { exact: true })).toHaveCount(0);
    await expect(page.getByText(OTHER_ADMIN, { exact: true })).toBeVisible();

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

// Jefferson's rules (2026-12-16): KudiCubs admin sets schools up and tunes them, the school admin runs classes and
// teachers, a teacher can be given extra classes, and a group's limits are adjustable.
test.describe("setup rules", () => {
  const stamp = Date.now().toString().slice(-6);

  test("KudiCubs admin sees every school, can open one and create a new group", async ({ page }) => {
    await signInAs(page, KUDICUBS_ADMIN);
    await page.goto("/school/schools");
    await expect(page.getByRole("heading", { level: 1, name: "Schools and groups" })).toBeVisible();
    await expect(page.getByRole("strong").filter({ hasText: "Greenfield Demo School" })).toBeVisible();
    await expect(page.getByRole("strong").filter({ hasText: "Riverside Demo Academy" })).toBeVisible();
    await page.getByLabel("Name").fill(`Test Centre ${stamp}`);
    await page.getByLabel("Type").selectOption("community_centre");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page).toHaveURL(/\/school\/settings\?msg=/);
    await expect(page.getByText(`Test Centre ${stamp} created`)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "School settings" })).toBeVisible();
    await expect(page.getByText("Community centre").first()).toBeVisible();
  });

  test("school admin adds a class and gives it to a teacher; the teacher then sees it; it is taken back", async ({ page, browser }) => {
    const cls = `Class Z${stamp}`;
    await signInAs(page, ADMIN);
    await page.goto("/school/classes");
    await page.getByLabel("Class name").fill(cls);
    await page.getByRole("button", { name: "Add class" }).click();
    await expect(page.getByRole("link", { name: cls })).toBeVisible();

    await page.goto("/school/settings");
    const card = page.locator("div.card-soft", { hasText: TEACHER }).filter({ has: page.getByRole("button", { name: "Save classes" }) });
    await card.getByLabel(cls).check();
    await card.getByRole("button", { name: "Save classes" }).click();
    await expect(page.getByText("Classes updated.")).toBeVisible();

    const tctx = await browser.newContext();
    try {
      const tpage = await tctx.newPage();
      await signInAs(tpage, TEACHER);
      await tpage.goto("/school/classes");
      await expect(tpage.getByRole("link", { name: cls })).toBeVisible(); // the extra class
      await expect(tpage.getByRole("link", { name: "Class 4B" })).toBeVisible(); // and their own
    } finally {
      await tctx.close();
      await page.goto("/school/settings");
      const again = page.locator("div.card-soft", { hasText: TEACHER }).filter({ has: page.getByRole("button", { name: "Save classes" }) });
      await again.getByLabel(cls).uncheck();
      await again.getByRole("button", { name: "Save classes" }).click();
      await expect(page.getByText("Classes updated.")).toBeVisible();
    }
  });

  test("KudiCubs admin changes a group's limits; the school admin sees them; defaults are restored", async ({ page, browser }) => {
    await signInAs(page, KUDICUBS_ADMIN);
    await page.goto("/school/schools");
    await page.getByRole("button", { name: "Open Greenfield Demo School" }).click();
    await expect(page).toHaveURL(/\/school$/); // the switch (a cookie) is set before the redirect
    await page.goto("/school/settings");
    await expect(page.locator(".nav-heading")).toHaveText(/Greenfield Demo School/i);
    await page.getByLabel(/Active learner: started a mission within/).fill("14");
    await page.getByLabel(/Inactive learner: no mission for/).fill("30");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();

    const actx = await browser.newContext();
    try {
      const apage = await actx.newPage();
      await signInAs(apage, ADMIN);
      await apage.goto("/school/settings");
      await expect(apage.getByText("Started a mission in the last 14 days")).toBeVisible();
      await expect(apage.getByText("No mission for 30 days or more")).toBeVisible();
      await expect(apage.getByRole("button", { name: "Save settings" })).toHaveCount(0); // school admin cannot edit limits
    } finally {
      await actx.close();
      await page.goto("/school/settings");
      await page.getByLabel(/Active learner: started a mission within/).fill("");
      await page.getByLabel(/Inactive learner: no mission for/).fill("");
      await page.getByRole("button", { name: "Save settings" }).click();
      await expect(page.getByText("Settings saved.")).toBeVisible();
    }
  });

  test("an inactive window shorter than the active one is refused", async ({ page }) => {
    await signInAs(page, KUDICUBS_ADMIN);
    await page.goto("/school/settings");
    await page.getByLabel(/Active learner: started a mission within/).fill("20");
    await page.getByLabel(/Inactive learner: no mission for/).fill("10");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Inactive days must be more than active days.")).toBeVisible();
  });

  test("database: only the right role can use each setup function", async () => {
    const teacher = (await apiSignIn(TEACHER)).supabase;
    const admin = (await apiSignIn(ADMIN)).supabase;
    const other = (await apiSignIn(OTHER_ADMIN)).supabase;
    const { data: schools } = await admin.from("schools").select("id,name");
    const sid = schools![0].id as string;

    // a teacher cannot create classes, invite staff or record consent
    expect((await teacher.rpc("school_create_class", { p_school: sid, p_name: "Nope" })).error).not.toBeNull();
    expect((await teacher.rpc("school_invite_staff", { p_school: sid, p_email: "x@example.com", p_name: "X", p_role: "teacher" })).error).not.toBeNull();
    // a school admin cannot create schools or change limits (KudiCubs admin only)
    expect((await admin.rpc("admin_create_school", { p_name: "Nope School" })).error).not.toBeNull();
    expect((await admin.rpc("admin_update_school", { p_school: sid, p_name: "x", p_kind: "school", p_show_unconsented: true, p_settings: {} })).error).not.toBeNull();
    // another school's admin cannot touch this school
    expect((await other.rpc("school_create_class", { p_school: sid, p_name: "Nope" })).error).not.toBeNull();
    // out-of-range limits are refused by the database even for KudiCubs admin
    const root = (await apiSignIn(KUDICUBS_ADMIN)).supabase;
    const bad = await root.rpc("admin_update_school", { p_school: sid, p_name: "Greenfield Demo School", p_kind: "school", p_show_unconsented: true, p_settings: { active_days: 9999 } });
    expect(bad.error).not.toBeNull();
    // KudiCubs admin sees every school
    const { data: all } = await root.from("schools").select("name");
    expect((all ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

test.describe("enrolment by class code", () => {
  test("a parent joins a child to a class with its code, and the school then sees the child", async ({ page, browser }) => {
    await signInAs(page, ADMIN);
    await page.goto("/school/classes");
    await page.getByRole("link", { name: "Class 6A" }).click();
    const code = (await page.getByTestId("join-code").innerText()).trim();
    expect(code).toMatch(/^[0-9A-F]{8}$/);

    const pctx = await browser.newContext();
    const { supabase: parent } = await apiSignIn("parent2@example.com");
    const { data: me } = await parent.auth.getUser();
    const kid = `Joiner${Date.now().toString().slice(-6)}`;
    const made = await parent.from("child_profiles").insert({ parent_id: me.user!.id, nickname: kid, age_band: "b10_12", region: "gh" }).select("id").single();
    expect(made.error).toBeNull();
    const childId = made.data!.id as string;
    try {
      const ppage = await pctx.newPage();
      await signInAs(ppage, "parent2@example.com");
      await ppage.goto(`/dashboard/children/${childId}/school`);
      await ppage.getByLabel("Class code").fill("ZZZZZZZZ");
      await ppage.getByRole("button", { name: "Find class" }).click();
      await expect(ppage.getByText("That class code is not recognised.")).toBeVisible();
      await ppage.getByLabel("Class code").fill(code.toLowerCase());
      await ppage.getByRole("button", { name: "Find class" }).click();
      await expect(ppage.getByText("Greenfield Demo School").first()).toBeVisible();
      await ppage.getByRole("checkbox").check();
      await ppage.getByRole("button", { name: "Agree and join" }).click();
      await expect(ppage.getByRole("status")).toContainText(`${kid} is now linked to Class 6A`);
      await page.reload();
      await expect(page.getByRole("link", { name: kid, exact: true })).toBeVisible();
    } finally {
      await pctx.close();
      // soft delete, so later runs and other tests see the seeded roster only
      await parent.from("child_profiles").update({ deleted_at: new Date().toISOString() }).eq("id", childId);
    }
  });

  test("database: a parent cannot enrol someone else's child, and a teacher cannot enrol at all", async () => {
    const { supabase: parent } = await apiSignIn(PARENT);
    const { supabase: other } = await apiSignIn("parent2@example.com");
    const teacher = (await apiSignIn(TEACHER)).supabase;
    const { data: cls } = await teacher.from("classes").select("join_code").limit(1).single();
    const { data: theirs } = await other.from("child_profiles").select("id").limit(1).single();
    for (const who of [parent, teacher]) {
      const res = await who.rpc("parent_join_class", { p_child: theirs!.id, p_code: cls!.join_code });
      expect(res.error).not.toBeNull();
    }
    expect(((await parent.rpc("parent_child_school", { p_child: theirs!.id })).data as unknown[]).length).toBe(0);
  });
});
