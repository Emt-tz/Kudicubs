import "server-only";
import type { SchoolSession } from "@/lib/school/session";
import { INACTIVE_DAYS } from "@/lib/school/thresholds";
import { daysSince, pct, strandProgress } from "@/lib/school/metrics";
import { STRANDS } from "@/lib/school/strands";
import { loadSchoolData, loadWeekly } from "./data";
import { BAND_LABEL, relativeDay, shortDate } from "./format";

export const REPORT_KINDS = ["weekly", "class-performance", "learner-progress", "engagement"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];
export const isReportKind = (v: string): v is ReportKind => (REPORT_KINDS as readonly string[]).includes(v);

export const REPORT_INFO: Record<ReportKind, { title: string; blurb: string }> = {
  weekly: { title: "Weekly school summary", blurb: "Participation, missions completed and notable progress." },
  "class-performance": { title: "Class performance", blurb: "Compare learning strands across classes or year groups." },
  "learner-progress": { title: "Learner progress", blurb: "Review each learner's development." },
  engagement: { title: "Engagement report", blurb: "Spot low participation, inactivity and usage patterns." },
};

export type ReportSection = { heading: string; header: string[]; rows: (string | number | null)[][]; empty: string };
export type Report = { kind: ReportKind; title: string; intro: string; sections: ReportSection[]; error: boolean };

/** One report model, used for both the on-screen page and the CSV export so they never disagree. */
export async function buildReport(kind: ReportKind, session: SchoolSession, classId: string | null): Promise<Report> {
  const info = REPORT_INFO[kind];
  const scope = classId ? "One class" : session.role === "admin" ? "Whole school" : "Your classes";
  const [data, weekly] = await Promise.all([loadSchoolData(session, classId), loadWeekly(session, classId)]);
  const base = { kind, title: info.title, intro: `${info.blurb} Scope: ${scope}.` };
  if (data.error || weekly.error) return { ...base, sections: [], error: true };

  const learners = data.roster.filter((r) => r.consented);
  const sections: ReportSection[] = [];

  if (kind === "weekly") {
    const [thisWeek, lastWeek] = [weekly.rows.at(-1), weekly.rows.at(-2)];
    sections.push({
      heading: "This week compared with last week",
      header: ["Measure", "This week", "Last week"],
      rows: [
        ["Active learners", thisWeek?.active_learners ?? 0, lastWeek?.active_learners ?? 0],
        ["Mission attempts", thisWeek?.attempts ?? 0, lastWeek?.attempts ?? 0],
        ["Missions completed", thisWeek?.completions ?? 0, lastWeek?.completions ?? 0],
        ["Retries", thisWeek?.retries ?? 0, lastWeek?.retries ?? 0],
      ],
      empty: "",
    });
    sections.push({
      heading: "Classes",
      header: ["Class", "Learners", "Active this week", "Missions completed"],
      rows: data.classes.map((c) => [c.class_name, c.learners, c.active_learners, c.missions_completed]),
      empty: "No classes to report on yet.",
    });
    const notable = [...learners].sort((a, b) => b.missions_completed - a.missions_completed).filter((r) => r.missions_completed > 0).slice(0, 5);
    sections.push({
      heading: "Notable progress (most missions completed)",
      header: ["Learner", "Class", "Missions completed"],
      rows: notable.map((r) => [r.nickname, r.class_name, r.missions_completed]),
      empty: "No missions have been completed yet.",
    });
  }

  if (kind === "class-performance") {
    const names = STRANDS.map((s) => s.title);
    sections.push({
      heading: "Strand progress by class",
      header: ["Class", "Year group", "Learners", "Participation", ...names],
      rows: data.classes.map((c) => {
        const sp = strandProgress(data.missions, data.activity, data.roster, c.class_id);
        return [c.class_name, c.year_group, c.learners, pct(c.learners ? c.active_learners / c.learners : null), ...sp.map((s) => pct(s.progress))];
      }),
      empty: "No classes to report on yet.",
    });
  }

  if (kind === "learner-progress") {
    sections.push({
      heading: "Learners",
      header: ["Learner", "Class", "Age", "Missions started", "Missions completed", "Retries", "Last activity"],
      rows: [...learners]
        .sort((a, b) => a.class_name.localeCompare(b.class_name) || (a.nickname ?? "").localeCompare(b.nickname ?? ""))
        .map((r) => [r.nickname, r.class_name, r.age_band ? BAND_LABEL[r.age_band] : null, r.missions_started, r.missions_completed, r.retries, relativeDay(r.last_active)]),
      empty: "No learners to report on yet.",
    });
  }

  if (kind === "engagement") {
    sections.push({
      heading: "Participation by class",
      header: ["Class", "Learners", "Active this week", "Participation", "Last activity"],
      rows: data.classes.map((c) => [c.class_name, c.learners, c.active_learners, pct(c.learners ? c.active_learners / c.learners : null), relativeDay(c.last_active)]),
      empty: "No classes to report on yet.",
    });
    sections.push({
      heading: "Weekly usage",
      header: ["Week of", "Active learners", "Attempts", "Completed", "Retries"],
      rows: [...weekly.rows].reverse().map((w) => [shortDate(w.week_start), w.active_learners, w.attempts, w.completions, w.retries]),
      empty: "No activity yet.",
    });
    const quiet = learners.filter((r) => !r.active).sort((a, b) => (a.last_active ?? "").localeCompare(b.last_active ?? ""));
    sections.push({
      heading: "Learners not active this week",
      header: ["Learner", "Class", "Last activity", "Note"],
      rows: quiet.map((r) => {
        const d = daysSince(r.last_active);
        return [r.nickname, r.class_name, relativeDay(r.last_active), d === null ? "Has not started yet" : d >= INACTIVE_DAYS ? `Inactive ${INACTIVE_DAYS}+ days` : "Quiet this week"];
      }),
      empty: "Every learner was active this week.",
    });
  }

  return { ...base, sections, error: false };
}
