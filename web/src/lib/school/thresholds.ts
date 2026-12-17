/*
 * Metric limits of the School portal. These are the KudiCubs DEFAULTS, proposed in the School Dashboard deck.
 * Jefferson confirmed them as a starting point but asked that KudiCubs admin can change them per school or community
 * centre (a weekly NGO centre behaves differently from a daily school). A group's overrides live in schools.settings
 * (validated in the database) and are merged over these defaults by resolveThresholds().
 */

export type Thresholds = {
  /** A learner is "active" if they started a mission within this many days. */
  activeDays: number;
  /** A learner with no activity for this many days is listed as inactive in the engagement report. */
  inactiveDays: number;
  /** A class needs attention when less than this share of its learners were active in activeDays... */
  attentionMinParticipation: number;
  /** ...or when its weakest strand progress is below this share (needs attentionMinAttempts of evidence)... */
  attentionMinStrandProgress: number;
  /** ...or when more than this share of its attempts are retries. */
  attentionMaxRetryRate: number;
  /** Fewest attempts a class needs before strand or retry signals are trusted. */
  attentionMinAttempts: number;
  /** A mission is a challenge point when at least this many attempts were made... */
  challengeMinAttempts: number;
  /** ...and at least this share of them ended in a retry or leaving early. */
  challengeMinStruggleRate: number;
};

export const DEFAULT_THRESHOLDS: Thresholds = {
  activeDays: 7,
  inactiveDays: 14,
  attentionMinParticipation: 0.5,
  attentionMinStrandProgress: 0.4,
  attentionMaxRetryRate: 0.4,
  attentionMinAttempts: 5,
  challengeMinAttempts: 3,
  challengeMinStruggleRate: 0.4,
};

/** Database key (schools.settings) for each threshold, with its allowed range and how it is edited. */
export const THRESHOLD_FIELDS: { key: string; prop: keyof Thresholds; label: string; hint: string; min: number; max: number; step: number; percent?: boolean }[] = [
  { key: "active_days", prop: "activeDays", label: "Active learner: started a mission within (days)", hint: "Weekly community centres may want 14.", min: 1, max: 60, step: 1 },
  { key: "inactive_days", prop: "inactiveDays", label: "Inactive learner: no mission for (days)", hint: "Must be longer than the active window.", min: 1, max: 365, step: 1 },
  { key: "attention_min_participation", prop: "attentionMinParticipation", label: "Class needs attention: active learners below (%)", hint: "Share of learners active in the window.", min: 0, max: 100, step: 1, percent: true },
  { key: "attention_min_strand_progress", prop: "attentionMinStrandProgress", label: "Class needs attention: weakest strand below (%)", hint: "Needs enough attempts to be trusted.", min: 0, max: 100, step: 1, percent: true },
  { key: "attention_max_retry_rate", prop: "attentionMaxRetryRate", label: "Class needs attention: retries above (%)", hint: "Share of attempts that were retried.", min: 0, max: 100, step: 1, percent: true },
  { key: "attention_min_attempts", prop: "attentionMinAttempts", label: "Attempts needed before strand and retry signals count", hint: "", min: 1, max: 100, step: 1 },
  { key: "challenge_min_attempts", prop: "challengeMinAttempts", label: "Challenge point: at least this many attempts", hint: "", min: 1, max: 100, step: 1 },
  { key: "challenge_min_struggle_rate", prop: "challengeMinStruggleRate", label: "Challenge point: retried or left early at least (%)", hint: "", min: 0, max: 100, step: 1, percent: true },
];

/** Defaults overlaid with a school's stored overrides. Unknown or out-of-range values are ignored. */
export function resolveThresholds(settings: unknown): Thresholds {
  const out: Thresholds = { ...DEFAULT_THRESHOLDS };
  if (!settings || typeof settings !== "object") return out;
  const s = settings as Record<string, unknown>;
  for (const f of THRESHOLD_FIELDS) {
    const v = s[f.key];
    const max = f.percent ? f.max / 100 : f.max;
    const min = f.percent ? f.min / 100 : f.min;
    if (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max) (out as Record<string, number>)[f.prop] = v;
  }
  return out;
}

/** Weeks shown in trends. */
export const WEEKS_SHOWN = 8;

/** Rows per page in the learner roster. */
export const ROSTER_PAGE_SIZE = 25;
