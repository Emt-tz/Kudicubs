import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { strandProgress } from "@/lib/school/metrics";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadChecklist, loadSchoolData } from "../_lib/data";
import { plural, type SP } from "../_lib/format";
import { Checklist } from "../_lib/Checklist";
import { EmptyPanel, ErrorPanel, Meter, Notice, PageHead, Stat, demoView } from "../_lib/ui";

export const metadata: Metadata = { title: "School overview" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const admin = session.role === "admin";
  const head = <PageHead title="School overview" intro={admin ? `A quick snapshot of ${session.schoolName}.` : `A quick snapshot of your classes at ${session.schoolName}.`} />;

  const demo = demoView(getDemoState(sp), "/school", "No classes yet");
  if (demo) return <>{head}{demo}</>;

  const data = await loadSchoolData(session);
  if (data.error) return <>{head}<ErrorPanel retryHref="/school" /></>;
  if (data.classes.length === 0) {
    return (
      <>
        {head}
        <EmptyPanel title="No classes yet">
          {admin ? "Classes appear here once KudiCubs has set them up for your school." : "You have not been assigned to a class yet. Ask your school admin."}
        </EmptyPanel>
      </>
    );
  }

  const learners = data.roster.filter((r) => r.consented);
  const awaiting = data.roster.filter((r) => !r.has_consent).length;
  const active = learners.filter((r) => r.active).length;
  const completed = learners.reduce((n, r) => n + r.missions_completed, 0);
  const strands = strandProgress(data.missions, data.activity, data.roster);
  const checklist = admin ? await loadChecklist(session, data) : null;

  return (
    <>
      {head}
      <section className="grid" aria-label="School totals">
        <Stat n={learners.length.toLocaleString("en-GB")} label="Learners" note={awaiting ? `${plural(awaiting, "more learner")} awaiting guardian consent` : undefined} />
        <Stat n={data.classes.length.toLocaleString("en-GB")} label="Classes" />
        <Stat n={active.toLocaleString("en-GB")} label="Active this week" />
        <Stat n={completed.toLocaleString("en-GB")} label="Missions completed" />
      </section>

      <div className="grid grid-2">
        <section className="card-soft stack" aria-labelledby="snap">
          <h2 id="snap" style={{ fontSize: 22 }}>Learning snapshot</h2>
          {strands.map((s) => (
            <Meter key={s.id} label={s.title} value={s.progress} />
          ))}
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
            Progress is the share of age-appropriate missions completed by your learners. <Link href="/school/progress">See learning progress</Link>
          </p>
        </section>

        <section className="card-soft stack" aria-labelledby="attn">
          <h2 id="attn" style={{ fontSize: 22 }}>Classes needing attention</h2>
          {data.attention.length === 0 ? (
            <p className="muted">No class needs attention right now. That means participation, progress and retries are all within the agreed limits.</p>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }} className="stack">
              {data.attention.map((a) => (
                <li key={a.classId}>
                  <Link href={`/school/classes/${a.classId}`} style={{ fontWeight: 800 }}>{a.className}</Link> · {a.reasons.join(", ")}
                </li>
              ))}
            </ul>
          )}
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Limits are proposed defaults and still to be agreed.</p>
        </section>
      </div>

      {checklist ? (
        <section className="card-soft stack" aria-labelledby="path">
          <h2 id="path" style={{ fontSize: 22 }}>Your pathway</h2>
          <Checklist stages={checklist.stages} />
        </section>
      ) : null}
      {admin ? null : <Notice title="Your view.">You see the classes you are assigned to. School-wide figures are for school admins.</Notice>}
    </>
  );
}

