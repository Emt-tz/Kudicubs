import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { SchoolSession } from "@/lib/school/session";
import { WEEKS_SHOWN } from "@/lib/school/thresholds";
import { buildChecklist, type SetupFacts, type Stage } from "@/lib/school/checklist";
import { classesNeedingAttention, type ActivityRow, type AttemptRow, type Attention, type ClassSummary, type MissionInfo, type RosterRow } from "@/lib/school/metrics";

/*
 * Everything the School portal reads. It runs as the signed-in user (anon key + their cookie), so row-level
 * security and the school_* functions decide what is returned: an admin gets the school, a teacher only their classes.
 */

export type Weekly = { week_start: string; active_learners: number; attempts: number; completions: number; retries: number };

export type SchoolData = {
  error: boolean;
  roster: RosterRow[];
  classes: ClassSummary[];
  activity: ActivityRow[];
  missions: MissionInfo[];
  attention: Attention[];
};

/** Roster, class summaries, activity and missions in one go. classId narrows to one class (it must be visible to the user). */
export async function loadSchoolData(s: SchoolSession, classId: string | null = null): Promise<SchoolData> {
  const supabase = await createClient();
  const [roster, classes, activity, missions] = await Promise.all([
    supabase.rpc("school_learner_roster", { p_school: s.schoolId, p_class: classId, p_active_days: s.thresholds.activeDays }),
    supabase.rpc("school_class_summary", { p_school: s.schoolId, p_active_days: s.thresholds.activeDays }),
    supabase.rpc("school_activity", { p_school: s.schoolId, p_class: classId }),
    supabase.from("missions").select("id,age_band,title,world,position").order("age_band").order("position"),
  ]);
  const error = !!(roster.error || classes.error || activity.error || missions.error);
  const r = (roster.data ?? []) as RosterRow[];
  const allClasses = (classes.data ?? []) as ClassSummary[];
  const c = classId ? allClasses.filter((x) => x.class_id === classId) : allClasses;
  const a = (activity.data ?? []) as ActivityRow[];
  const m = (missions.data ?? []) as MissionInfo[];
  // Attention is judged on the whole visible scope, so it needs the unfiltered rows when a class is selected.
  return { error, roster: r, classes: c, activity: a, missions: m, attention: classId ? [] : classesNeedingAttention(c, m, a, r, s.thresholds) };
}

export async function loadWeekly(s: SchoolSession, classId: string | null = null): Promise<{ error: boolean; rows: Weekly[] }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("school_weekly", { p_school: s.schoolId, p_class: classId, p_weeks: WEEKS_SHOWN });
  return { error: !!error, rows: (data ?? []) as Weekly[] };
}

/** One learner's attempts. Empty when the learner is not visible to this user or has no consent recorded. */
export async function loadLearnerAttempts(s: SchoolSession, childId: string): Promise<{ error: boolean; rows: AttemptRow[] }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("school_learner_attempts", { p_school: s.schoolId, p_child: childId });
  return { error: !!error, rows: (data ?? []) as AttemptRow[] };
}

export type StaffRow = { user_id: string; email: string; display_name: string | null; role: "admin" | "teacher"; classes: string[]; classIds: string[] };
export type InviteRow = { email: string; display_name: string | null; role: "admin" | "teacher"; classes: string[] };

export type SchoolSettings = {
  error: boolean;
  school: { name: string; region: string; details_confirmed_at: string | null; created_at: string } | null;
  staff: StaffRow[];
  invites: InviteRow[];
  /** every class of the school (an admin sees them all), for assignment forms */
  classOptions: { id: string; name: string }[];
  assignments: number;
};

export async function loadSettings(s: SchoolSession): Promise<SchoolSettings> {
  const supabase = await createClient();
  const [school, staff, teachers, classes, invites] = await Promise.all([
    supabase.from("schools").select("name,region,details_confirmed_at,created_at").eq("id", s.schoolId).maybeSingle(),
    supabase.from("school_staff").select("user_id,email,display_name,role").eq("school_id", s.schoolId).order("created_at"),
    supabase.from("class_teachers").select("class_id,user_id").eq("school_id", s.schoolId),
    supabase.from("classes").select("id,name").eq("school_id", s.schoolId).order("name"),
    supabase.from("school_invites").select("email,display_name,role,class_ids").eq("school_id", s.schoolId).order("created_at"),
  ]);
  const classRows = (classes.data ?? []) as { id: string; name: string }[];
  const names = new Map(classRows.map((c) => [c.id, c.name]));
  const assigned = (teachers.data ?? []) as { class_id: string; user_id: string }[];
  const rows = ((staff.data ?? []) as Omit<StaffRow, "classes" | "classIds">[]).map((m) => {
    const mine = assigned.filter((a) => a.user_id === m.user_id);
    return { ...m, classIds: mine.map((a) => a.class_id), classes: mine.map((a) => names.get(a.class_id) ?? "").filter(Boolean).sort() };
  });
  const inv = ((invites.data ?? []) as { email: string; display_name: string | null; role: "admin" | "teacher"; class_ids: string[] }[]).map((i) => ({
    email: i.email, display_name: i.display_name, role: i.role, classes: i.class_ids.map((id) => names.get(id) ?? "").filter(Boolean).sort(),
  }));
  return {
    error: !!(school.error || staff.error || teachers.error || classes.error || invites.error),
    school: (school.data as SchoolSettings["school"]) ?? null,
    staff: rows,
    invites: inv,
    classOptions: classRows,
    assignments: assigned.length,
  };
}

/** The six-stage pathway for the school, computed from real counts. */
export async function loadChecklist(s: SchoolSession, data: SchoolData): Promise<{ stages: Stage[]; facts: SetupFacts }> {
  const settings = await loadSettings(s);
  const learners = data.roster.filter((r) => r.consented);
  const facts: SetupFacts = {
    detailsConfirmed: !!settings.school?.details_confirmed_at,
    classes: data.classes.length,
    teacherAssignments: settings.assignments,
    consentedLearners: data.roster.filter((r) => r.has_consent).length,
    awaitingConsent: data.roster.filter((r) => !r.has_consent).length,
    learnersStarted: learners.filter((r) => r.attempts > 0).length,
    activeLearners: learners.filter((r) => r.active).length,
    needAttention: data.attention.length,
  };
  return { stages: buildChecklist(facts), facts };
}
