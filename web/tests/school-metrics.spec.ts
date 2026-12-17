import { expect, test } from "@playwright/test";
import { buildChecklist } from "../src/lib/school/checklist";
import { challengePoints, classesNeedingAttention, csvCell, strandProgress, toCsv, type ActivityRow, type ClassSummary, type MissionInfo, type RosterRow } from "../src/lib/school/metrics";
import { MISSION_STRAND, STRANDS } from "../src/lib/school/strands";

// Pure unit tests (no browser, no database) for the School portal's metric rules.
const missions: MissionInfo[] = [
  { id: "m_7_9_birthday_party", age_band: "b7_9", title: "Birthday Party Budget", world: "w", position: 1 },
  { id: "m_7_9_lemonade", age_band: "b7_9", title: "The Lemonade Challenge", world: "w", position: 2 },
];
const learner = (id: string, cls: string, extra: Partial<RosterRow> = {}): RosterRow => ({ child_id: id, nickname: id, age_band: "b7_9", class_id: cls, class_name: cls, enrolled_at: "", consented: true, has_consent: true, last_active: null, attempts: 0, missions_started: 0, missions_completed: 0, retries: 0, active: false, ...extra });
const act = (cls: string, mission: string, p: Partial<ActivityRow> = {}): ActivityRow => ({ class_id: cls, mission_id: mission, learners_started: 0, learners_completed: 0, attempts: 0, completions: 0, retries: 0, left_early: 0, last_started: null, ...p });
const cls = (id: string, p: Partial<ClassSummary> = {}): ClassSummary => ({ class_id: id, class_name: id, year_group: null, enrolled: 2, learners: 2, active_learners: 2, missions_completed: 0, attempts: 0, retries: 0, last_active: null, teacher_names: null, ...p });

test("every mapped mission maps to a real strand, and the deck lists six strands", () => {
  expect(STRANDS).toHaveLength(6);
  for (const s of Object.values(MISSION_STRAND)) expect(STRANDS.some((x) => x.id === s)).toBe(true);
});

test("strand progress counts only consented learners of the matching age band", () => {
  const roster = [learner("a", "c1"), learner("b", "c1"), learner("hidden", "c1", { consented: false, has_consent: false, nickname: null, age_band: null })];
  const sp = strandProgress(missions, [act("c1", "m_7_9_lemonade", { learners_completed: 1 })], roster, "c1").find((s) => s.id === "entrepreneurship")!;
  expect(sp.expected).toBe(2);
  expect(sp.progress).toBe(0.5);
  expect(strandProgress(missions, [], roster, "c1").find((s) => s.id === "investing")!.progress).toBeNull();
});

test("a class is flagged for low participation, a weak strand or many retries", () => {
  const roster = [learner("a", "c1"), learner("b", "c1"), learner("c", "c2"), learner("d", "c2")];
  const activity = [act("c1", "m_7_9_lemonade", { attempts: 6, retries: 4, learners_started: 2 })];
  const flagged = classesNeedingAttention([cls("c1", { attempts: 6, retries: 4 }), cls("c2", { active_learners: 0 })], missions, activity, roster);
  expect(flagged.find((f) => f.classId === "c1")!.reasons).toEqual(expect.arrayContaining(["Entrepreneurship", "Many retries"]));
  expect(flagged.find((f) => f.classId === "c2")!.reasons).toEqual(["Mission participation"]);
  expect(classesNeedingAttention([cls("c3", { learners: 0, enrolled: 0 })], missions, [], [])).toEqual([]);
});

test("challenge points need enough attempts and a high retry or early-exit rate", () => {
  const out = challengePoints(missions, [act("c1", "m_7_9_birthday_party", { attempts: 5, retries: 2, left_early: 1 }), act("c1", "m_7_9_lemonade", { attempts: 2, retries: 2 }), act("c2", "m_7_9_lemonade", { attempts: 10, retries: 0 })]);
  expect(out.map((c) => c.missionId)).toEqual(["m_7_9_birthday_party"]);
});

test("CSV cells are quoted and cannot start a spreadsheet formula", () => {
  expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
  expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
  expect(csvCell("+1")).toBe("'+1");
  expect(csvCell(-3)).toBe("-3");
  expect(toCsv(["a", "b"], [["x", null]])).toBe("a,b\r\nx,\r\n");
});

test("the checklist marks the first unfinished stage as next and keeps respond ongoing", () => {
  const stages = buildChecklist({ detailsConfirmed: true, classes: 2, teacherAssignments: 0, consentedLearners: 0, awaitingConsent: 0, learnersStarted: 0, activeLearners: 0, needAttention: 0 });
  expect(stages.map((s) => s.state)).toEqual(["done", "next", "todo", "todo", "todo", "ongoing"]);
});
