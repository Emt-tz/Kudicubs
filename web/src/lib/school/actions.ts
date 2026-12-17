"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SCHOOL_COOKIE } from "./session";
import { THRESHOLD_FIELDS } from "./thresholds";

/** Sign out and land on the School portal's signed-out page. (Sign-in reuses sendCode/verifyCode from lib/auth.) */
export async function signOutSchool(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/school/signed-out");
}

/*
 * Setup actions. None of them decides who may act: each calls a database function that re-checks the signed-in user
 * (KudiCubs admin for school creation and settings; school admin or KudiCubs admin for classes, staff and consent).
 * The page just shows the outcome, carried back in ?msg= (done) or ?err= (refused or invalid).
 */

const str = (f: FormData, k: string): string => String(f.get(k) ?? "").trim();
const uuid = (v: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const ids = (f: FormData, k: string): string[] => f.getAll(k).map(String).filter(uuid);
const KINDS = ["school", "community_centre", "ngo", "other"];
const REGIONS = ["gh", "ng", "uk"];

function back(path: string, kind: "msg" | "err", text: string): never {
  revalidatePath("/school", "layout");
  redirect(`${path}?${kind}=${encodeURIComponent(text)}`);
}

/** The database's own error text is safe to show (it is written for people); anything else becomes a generic line. */
function failure(path: string, error: { message: string; code?: string } | null): never {
  const friendly = error && ["42501", "22023", "P0002", "23505"].includes(error.code ?? "");
  const text = !error ? "Something went wrong." : error.code === "23505" ? "That already exists." : friendly ? error.message : "Something went wrong. Please try again.";
  return back(path, "err", text);
}

export async function switchSchool(formData: FormData): Promise<void> {
  const id = str(formData, "school");
  if (uuid(id)) (await cookies()).set(SCHOOL_COOKIE, id, { path: "/school", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  redirect("/school");
}

export async function createSchool(formData: FormData): Promise<void> {
  const name = str(formData, "name");
  const region = REGIONS.includes(str(formData, "region")) ? str(formData, "region") : "gh";
  const kind = KINDS.includes(str(formData, "kind")) ? str(formData, "kind") : "school";
  if (name.length < 2 || name.length > 120) back("/school/schools", "err", "Enter a name of 2 to 120 characters.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_create_school", { p_name: name, p_region: region, p_kind: kind });
  if (error || typeof data !== "string") failure("/school/schools", error);
  (await cookies()).set(SCHOOL_COOKIE, data as string, { path: "/school", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  back("/school/settings", "msg", `${name} created. Add its classes and staff below.`);
}

/** KudiCubs admin: name, kind, consent rule and metric limits. An empty limit field means "use the KudiCubs default". */
export async function updateSchool(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  const name = str(formData, "name");
  const kind = str(formData, "kind");
  if (!uuid(school) || name.length < 2 || !KINDS.includes(kind)) back("/school/settings", "err", "Check the name and group type.");
  const settings: Record<string, number> = {};
  for (const f of THRESHOLD_FIELDS) {
    const raw = str(formData, f.key);
    if (raw === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < f.min || n > f.max) back("/school/settings", "err", `${f.label}: enter a number from ${f.min} to ${f.max}.`);
    settings[f.key] = f.percent ? n / 100 : n;
  }
  const active = settings.active_days ?? 7;
  const inactive = settings.inactive_days ?? 14;
  if (inactive <= active) back("/school/settings", "err", "Inactive days must be more than active days.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_school", {
    p_school: school,
    p_name: name,
    p_kind: kind,
    p_show_unconsented: formData.get("show_unconsented") === "on",
    p_settings: settings,
    p_confirmed: formData.get("confirmed") === "on",
  });
  if (error) failure("/school/settings", error);
  back("/school/settings", "msg", "Settings saved.");
}

export async function createClass(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  const name = str(formData, "name");
  if (!uuid(school) || name.length < 1 || name.length > 60) back("/school/classes", "err", "Enter a class name of up to 60 characters.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("school_create_class", { p_school: school, p_name: name, p_year_group: str(formData, "year_group") || null });
  if (error) failure("/school/classes", error);
  back("/school/classes", "msg", `${name} added.`);
}

export async function inviteStaff(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  const role = str(formData, "role") === "admin" ? "admin" : "teacher";
  if (!uuid(school)) back("/school/settings", "err", "Something went wrong.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("school_invite_staff", {
    p_school: school,
    p_email: str(formData, "email"),
    p_name: str(formData, "name") || null,
    p_role: role,
    p_class_ids: role === "teacher" ? ids(formData, "class") : [],
  });
  if (error) failure("/school/settings", error);
  back("/school/settings", "msg", data === "added" ? "Added. They already have a KudiCubs sign-in." : "Invited. They get access the first time they sign in with that email.");
}

/** Replaces the set of classes one teacher can see (give a colleague's class to a teacher, or take it back). */
export async function setTeacherClasses(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  const user = str(formData, "user");
  if (!uuid(school) || !uuid(user)) back("/school/settings", "err", "Something went wrong.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("school_set_teacher_classes", { p_school: school, p_user: user, p_class_ids: ids(formData, "class") });
  if (error) failure("/school/settings", error);
  back("/school/settings", "msg", "Classes updated.");
}

export async function removeStaff(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  const user = str(formData, "user");
  if (!uuid(school) || !uuid(user)) back("/school/settings", "err", "Something went wrong.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("school_remove_staff", { p_school: school, p_user: user });
  if (error) failure("/school/settings", error);
  back("/school/settings", "msg", "Access removed. No learner data was deleted.");
}

export async function cancelInvite(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  if (!uuid(school)) back("/school/settings", "err", "Something went wrong.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("school_cancel_invite", { p_school: school, p_email: str(formData, "email") });
  if (error) failure("/school/settings", error);
  back("/school/settings", "msg", "Invite cancelled.");
}

export async function recordConsent(formData: FormData): Promise<void> {
  const school = str(formData, "school");
  const child = str(formData, "child");
  const asked = str(formData, "back");
  const path = /^\/school\/(learners|classes(\/[0-9a-f-]{36})?)$/i.test(asked) ? asked : "/school/classes";
  if (!uuid(school) || !uuid(child)) back(path, "err", "Something went wrong.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("school_record_consent", { p_school: school, p_child: child });
  if (error) failure(path, error);
  back(path, "msg", "Guardian consent recorded.");
}
