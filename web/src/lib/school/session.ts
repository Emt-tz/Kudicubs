import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SchoolRole } from "./paths";

export type SchoolSession = {
  userId: string;
  email: string;
  displayName: string | null;
  schoolId: string;
  schoolName: string;
  role: SchoolRole;
};

/**
 * The signed-in school staff member (a school_staff row), or null. If a person belongs to several schools
 * the earliest membership is used (switching schools is not built yet). Validated against Supabase.
 */
export const getSchoolSession = cache(async (): Promise<SchoolSession | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from("school_staff")
    .select("school_id,email,display_name,role,schools(name)")
    .eq("user_id", auth.user.id)
    .order("created_at")
    .limit(1);
  const row = data?.[0] as unknown as
    | { school_id: string; email: string; display_name: string | null; role: SchoolRole; schools: { name: string } | { name: string }[] | null }
    | undefined;
  if (!row) return null;
  const school = Array.isArray(row.schools) ? row.schools[0] : row.schools;
  return { userId: auth.user.id, email: row.email, displayName: row.display_name, schoolId: row.school_id, schoolName: school?.name ?? "Your school", role: row.role };
});

/** Signed-out -> school sign-in; signed in but not school staff -> no-access. */
export async function requireSchoolStaff(): Promise<SchoolSession> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/school/signin");
  const s = await getSchoolSession();
  if (!s) redirect("/school/no-access");
  return s;
}

/** For admin-only pages: teachers get the no-access state inside the shell instead (the page decides how to show it). */
export const isAdmin = (s: SchoolSession): boolean => s.role === "admin";
