import { DEFAULT_THRESHOLDS, type Thresholds } from "./thresholds";
import { MISSION_STRAND, STRANDS, strandTitle, type StrandId } from "./strands";

// Pure functions over the rows the school_* database functions return. No I/O, easy to test.

export type RosterRow = {
  child_id: string;
  nickname: string | null;
  age_band: string | null;
  class_id: string;
  class_name: string;
  enrolled_at: string;
  /** counted in lists and figures: consent on record, or the group shows learners still awaiting consent */
  consented: boolean;
  /** the guardian's consent is actually on record */
  has_consent: boolean;
  last_active: string | null;
  attempts: number;
  missions_started: number;
  missions_completed: number;
  retries: number;
  active: boolean;
};

export type ClassSummary = {
  class_id: string;
  class_name: string;
  year_group: string | null;
  enrolled: number;
  learners: number;
  active_learners: number;
  missions_completed: number;
  attempts: number;
  retries: number;
  last_active: string | null;
  teacher_names: string | null;
};

export type ActivityRow = {
  class_id: string;
  mission_id: string;
  learners_started: number;
  learners_completed: number;
  attempts: number;
  completions: number;
  retries: number;
  left_early: number;
  last_started: string | null;
};

export type MissionInfo = { id: string; age_band: string; title: string; world: string; position: number };

export type StrandProgress = {
  id: StrandId;
  title: string;
  /** 0..1, or null when no learner in scope has a mission in this strand for their age band. */
  progress: number | null;
  expected: number;
  completed: number;
  attempts: number;
  retries: number;
};

/**
 * Strand progress for one class (or the whole scope when classId is null).
 * progress = (learner, mission) pairs completed / pairs possible, where a learner can play the missions of their own age band.
 */
export function strandProgress(missions: MissionInfo[], activity: ActivityRow[], roster: RosterRow[], classId: string | null = null): StrandProgress[] {
  const learners = roster.filter((r) => r.consented && r.age_band && (!classId || r.class_id === classId));
  const act = activity.filter((a) => !classId || a.class_id === classId);
  return STRANDS.map((s) => {
    const ms = missions.filter((m) => MISSION_STRAND[m.id] === s.id);
    const expected = ms.reduce((n, m) => n + learners.filter((l) => l.age_band === m.age_band).length, 0);
    const ids = new Set(ms.map((m) => m.id));
    const mine = act.filter((a) => ids.has(a.mission_id));
    const completed = mine.reduce((n, a) => n + a.learners_completed, 0);
    return {
      id: s.id,
      title: s.title,
      progress: expected > 0 ? Math.min(1, completed / expected) : null,
      expected,
      completed,
      attempts: mine.reduce((n, a) => n + a.attempts, 0),
      retries: mine.reduce((n, a) => n + a.retries, 0),
    };
  });
}

export type Attention = { classId: string; className: string; reasons: string[] };

/** Classes with low participation, a weak strand or many retries (limits come from the school's thresholds). */
export function classesNeedingAttention(classes: ClassSummary[], missions: MissionInfo[], activity: ActivityRow[], roster: RosterRow[], t: Thresholds = DEFAULT_THRESHOLDS): Attention[] {
  const out: Attention[] = [];
  for (const c of classes) {
    if (c.learners === 0) continue;
    const reasons: string[] = [];
    if (c.active_learners / c.learners < t.attentionMinParticipation) reasons.push("Mission participation");
    if (c.attempts >= t.attentionMinAttempts) {
      const weakest = strandProgress(missions, activity, roster, c.class_id)
        .filter((s) => s.progress !== null && s.attempts > 0)
        .sort((a, b) => (a.progress as number) - (b.progress as number))[0];
      if (weakest && (weakest.progress as number) < t.attentionMinStrandProgress) reasons.push(weakest.title);
      if (c.retries / c.attempts > t.attentionMaxRetryRate) reasons.push("Many retries");
    }
    if (reasons.length) out.push({ classId: c.class_id, className: c.class_name, reasons });
  }
  return out;
}

export type ChallengePoint = {
  missionId: string;
  title: string;
  strand: string;
  attempts: number;
  retries: number;
  leftEarly: number;
  struggleRate: number;
};

/** Missions where many attempts ended in a retry or an early exit. */
export function challengePoints(missions: MissionInfo[], activity: ActivityRow[], t: Thresholds = DEFAULT_THRESHOLDS): ChallengePoint[] {
  const byMission = new Map<string, { attempts: number; retries: number; left: number }>();
  for (const a of activity) {
    const m = byMission.get(a.mission_id) ?? { attempts: 0, retries: 0, left: 0 };
    m.attempts += a.attempts;
    m.retries += a.retries;
    m.left += a.left_early;
    byMission.set(a.mission_id, m);
  }
  const out: ChallengePoint[] = [];
  for (const [id, m] of byMission) {
    if (m.attempts < t.challengeMinAttempts) continue;
    const rate = (m.retries + m.left) / m.attempts;
    if (rate < t.challengeMinStruggleRate) continue;
    const info = missions.find((x) => x.id === id);
    const strand = MISSION_STRAND[id];
    out.push({ missionId: id, title: info?.title ?? id, strand: strand ? strandTitle(strand) : "Not mapped", attempts: m.attempts, retries: m.retries, leftEarly: m.left, struggleRate: rate });
  }
  return out.sort((a, b) => b.struggleRate - a.struggleRate || b.attempts - a.attempts);
}

export const pct = (v: number | null): string => (v === null ? "n/a" : `${Math.round(v * 100)}%`);

/** Whole days between an ISO timestamp and now, or null. */
export function daysSince(iso: string | null, now = Date.now()): number | null {
  return iso ? Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000)) : null;
}

/** One CSV cell. Cells that start with = + - @ are prefixed with ' so a spreadsheet never runs them as a formula. */
export function csvCell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const toCsv = (header: string[], rows: (string | number | null)[][]): string =>
  [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";

export type AttemptRow = { mission_id: string; outcome: string; started_at: string; finished_at: string | null };

export const OUTCOME_LABEL: Record<string, string> = { success: "Completed", gentle: "Completed", retry: "Retry", left: "Left early" };
export const isCompleted = (outcome: string): boolean => outcome === "success" || outcome === "gentle";

/** One learner's strand progress from their own attempts: distinct missions completed / missions in their age band. */
export function learnerStrands(missions: MissionInfo[], attempts: AttemptRow[], band: string | null): StrandProgress[] {
  return STRANDS.map((s) => {
    const ms = missions.filter((m) => MISSION_STRAND[m.id] === s.id && m.age_band === band);
    const ids = new Set(ms.map((m) => m.id));
    const mine = attempts.filter((a) => ids.has(a.mission_id));
    const completedIds = new Set(mine.filter((a) => isCompleted(a.outcome)).map((a) => a.mission_id));
    return {
      id: s.id,
      title: s.title,
      progress: ms.length ? completedIds.size / ms.length : null,
      expected: ms.length,
      completed: completedIds.size,
      attempts: mine.length,
      retries: mine.filter((a) => a.outcome === "retry").length,
    };
  });
}
