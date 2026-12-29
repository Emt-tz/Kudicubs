export type StageState = "done" | "next" | "todo" | "ongoing";
export type Stage = { id: string; step: number; title: string; text: string; state: StageState; detail: string; href: string };

export type SetupFacts = {
  detailsConfirmed: boolean;
  classes: number;
  teacherAssignments: number;
  consentedLearners: number;
  awaitingConsent: number;
  learnersStarted: number;
  activeLearners: number;
  needAttention: number;
};

/**
 * The six pathway stages from the deck (register, set up, onboard, launch, monitor, respond), derived from real data.
 * Stages 1-5 complete when their evidence exists; the first incomplete one is "next". Respond is ongoing, never "done".
 */
export function buildChecklist(f: SetupFacts): Stage[] {
  const base: Omit<Stage, "state">[] = [
    { id: "register", step: 1, title: "Register", text: "School creates its KudiCubs account and confirms its school details.", detail: f.detailsConfirmed ? "School details confirmed" : "School details not yet confirmed", href: "/school/settings" },
    { id: "setup", step: 2, title: "Set up", text: "Add year groups, classes, teachers and school learning preferences.", detail: `${f.classes} class${f.classes === 1 ? "" : "es"}, ${f.teacherAssignments} teacher assignment${f.teacherAssignments === 1 ? "" : "s"}`, href: "/school/classes" },
    { id: "onboard", step: 3, title: "Onboard", text: "Invite teachers, enrol learners and connect parent/guardian accounts where applicable.", detail: `${f.consentedLearners} learner${f.consentedLearners === 1 ? "" : "s"} enrolled with consent${f.awaitingConsent ? `, ${f.awaitingConsent} awaiting consent` : ""}`, href: "/school/learners" },
    { id: "launch", step: 4, title: "Launch", text: "Introduce KudiCubs to learners and begin age-appropriate learning missions.", detail: `${f.learnersStarted} learner${f.learnersStarted === 1 ? "" : "s"} have started a mission`, href: "/school/activities" },
    { id: "monitor", step: 5, title: "Monitor", text: "Track participation, mission activity and progress across financial literacy strands.", detail: `${f.activeLearners} learner${f.activeLearners === 1 ? "" : "s"} active this week`, href: "/school/progress" },
    { id: "respond", step: 6, title: "Respond", text: "Use reports to identify gaps, plan support and celebrate learner progress.", detail: f.needAttention ? `${f.needAttention} class${f.needAttention === 1 ? "" : "es"} may need support` : "No class needs attention right now", href: "/school/reports" },
  ];
  const done = [f.detailsConfirmed, f.classes > 0 && f.teacherAssignments > 0, f.consentedLearners > 0, f.learnersStarted > 0, f.activeLearners > 0];
  let nextSet = false;
  return base.map((s, i) => {
    if (i === 5) return { ...s, state: "ongoing" as const };
    if (done[i]) return { ...s, state: "done" as const };
    if (!nextSet) {
      nextSet = true;
      return { ...s, state: "next" as const };
    }
    return { ...s, state: "todo" as const };
  });
}
