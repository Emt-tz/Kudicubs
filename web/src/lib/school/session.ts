import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SchoolRole } from "./paths";
import { resolveThresholds, type Thresholds } from "./thresholds";

export const SCHOOL_COOKIE = "kc_school";
export type GroupKind = "school" | "community_centre" | "ngo" | "other";
export const KIND_LABEL: Record<GroupKind, string> = { school: "School", community_centre: "Community centre", ngo: "NGO programme", other: "Other group" };

export type SchoolSession = {
  userId: string;
  email: string;
  displayName: string | null;
  /** "" only for KudiCubs admin when no school exists yet. */
  schoolId: string;
  schoolName: string;
  role: SchoolRole;
  /** KudiCubs admin: sees every school and can change its settings. */
  isPlatform: boolean;
  kind: GroupKind;
  /** show learners whose guardian has not yet answered (flagged "awaiting consent") */
  showUnconsented: boolean;
  /** KudiCubs defaults with this group's overrides applied */
  thresholds: Thresholds;
  /** the raw overrides, for the editor */
  overrides: Record<string, number>;
};

type SchoolRow = { id: string; name: string; kind: GroupKind; show_unconsented: boolean; settings: Record<string, number> | null };
const SCHOOL_COLS = "id,name,kind,show_unconsented,settings";

/**
 * The signed-in school staff member, or null. Invites for their e-mail are claimed first. A school member uses their
 * earliest membership. KudiCubs admin (a staff_users admin) has no membership: they work inside the school chosen with
 * the switcher (cookie), falling back to the oldest school. Validated against Supabase; row-level security decides what is visible.
 */
export const getSchoolSession = cache(async (): Promise<SchoolSession | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const userId = auth.user.id;
  const email = auth.user.email ?? "";

  await supabase.rpc("school_claim_invites");
  const { data: platform } = await supabase.rpc("is_platform_admin");

  const build = (school: SchoolRow | null, role: SchoolRole, displayName: string | null, isPlatform: boolean): SchoolSession => ({
    userId,
    email,
    displayName,
    schoolId: school?.id ?? "",
    schoolName: school?.name ?? "No school yet",
    role,
    isPlatform,
    kind: school?.kind ?? "school",
    showUnconsented: school?.show_unconsented ?? true,
    thresholds: resolveThresholds(school?.settings),
    overrides: school?.settings ?? {},
  });

  if (platform === true) {
    const { data: schools } = await supabase.from("schools").select(SCHOOL_COLS).order("created_at");
    const list = (schools ?? []) as SchoolRow[];
    const chosen = (await cookies()).get(SCHOOL_COOKIE)?.value;
    const school = list.find((s) => s.id === chosen) ?? list[0] ?? null;
    return build(school, "admin", "KudiCubs admin", true);
  }

  const { data } = await supabase
    .from("school_staff")
    .select("school_id,display_name,role,schools(id,name,kind,show_unconsented,settings)")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1);
  const row = data?.[0] as unknown as { display_name: string | null; role: SchoolRole; schools: SchoolRow | SchoolRow[] | null } | undefined;
  if (!row) return null;
  const school = Array.isArray(row.schools) ? row.schools[0] : row.schools;
  return build(school ?? null, row.role, row.display_name, false);
});

/**
 * Signed-out -> school sign-in; signed in but not school staff -> no-access. For the shared shell, which also wraps the
 * Schools page: it must not redirect there, or KudiCubs admin with no school yet would loop for ever.
 */
export async function requireSchoolMember(): Promise<SchoolSession> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/school/signin");
  const s = await getSchoolSession();
  if (!s) redirect("/school/no-access");
  return s;
}

/** For pages that show one school's data: KudiCubs admin with no school yet is sent to create one. */
export async function requireSchoolStaff(): Promise<SchoolSession> {
  const s = await requireSchoolMember();
  if (!s.schoolId) redirect("/school/schools");
  return s;
}

/** KudiCubs admin only (the Schools page and school creation). Others get the no-access page. */
export async function requirePlatformAdmin(): Promise<SchoolSession> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/school/signin");
  const s = await getSchoolSession();
  if (!s?.isPlatform) redirect("/school/no-access");
  return s;
}

/** For admin-only pages: teachers get the no-access state inside the shell instead (the page decides how to show it). */
export const isAdmin = (s: SchoolSession): boolean => s.role === "admin";
