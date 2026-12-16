import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { INACTIVE_DAYS } from "@/lib/school/thresholds";
import { challengePoints, daysSince, pct, strandProgress } from "@/lib/school/metrics";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadSchoolData, loadWeekly } from "../../_lib/data";
import { maskedName, relativeDay, shortDate, type SP } from "../../_lib/format";
import { EmptyPanel, ErrorPanel, PageHead, Stat, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "Game activities" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const head = <PageHead title="Game activities" intro="How learners are using KudiCubs, not just whether they have logged in." />;
  const demo = demoView(getDemoState(sp), "/school/activities", "No game activity yet");
  if (demo) return <>{head}{demo}</>;
  const [data, weekly] = await Promise.all([loadSchoolData(session), loadWeekly(session)]);
  if (data.error || weekly.error) return <>{head}<ErrorPanel retryHref="/school/activities" /></>;
  if (data.classes.length === 0) return <>{head}<EmptyPanel title="No classes yet">Game activity appears here once learners are enrolled.</EmptyPanel></>;

  const a = data.activity;
  const started = a.reduce((n, r) => n + r.learners_started, 0);
  const completed = a.reduce((n, r) => n + r.learners_completed, 0);
  const retries = a.reduce((n, r) => n + r.retries, 0);
  const left = a.reduce((n, r) => n + r.left_early, 0);
  const challenges = challengePoints(data.missions, a);
  const collab = strandProgress(data.missions, a, data.roster).find((s) => s.id === "collaboration");
  const inactive = data.roster.filter((r) => r.consented && !r.active);
  const maxAttempts = Math.max(1, ...weekly.rows.map((w) => w.attempts));

  return (
    <>
      {head}
      <section className="grid" aria-label="Activity totals">
        <Stat n={started} label="Missions started" note="by learner and mission" />
        <Stat n={completed} label="Missions completed" />
        <Stat n={retries} label="Retries" />
        <Stat n={left} label="Left early" />
      </section>

      <section className="card-soft" aria-labelledby="ch">
        <h2 id="ch" style={{ fontSize: 22 }}>Common challenge points</h2>
        {challenges.length === 0 ? <p className="muted">No mission has many retries or early exits right now.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Mission</th><th scope="col">Strand</th><th scope="col" className="num">Attempts</th><th scope="col" className="num">Retries</th><th scope="col" className="num">Left early</th></tr></thead>
              <tbody>{challenges.map((c) => <tr key={c.missionId}><td>{c.title}</td><td>{c.strand}</td><td className="num">{c.attempts}</td><td className="num">{c.retries}</td><td className="num">{c.leftEarly}</td></tr>)}</tbody>
            </table>
          </div>
        )}
        <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>Retries are a chance to revisit the idea in class, not a failure.</p>
      </section>

      <div className="grid grid-2">
        <section className="card-soft" aria-labelledby="wk">
          <h2 id="wk" style={{ fontSize: 22 }}>Frequency by week</h2>
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th scope="col">Week of</th><th scope="col" className="num">Active learners</th><th scope="col" className="num">Attempts</th><th scope="col">&nbsp;</th></tr></thead>
              <tbody>
                {[...weekly.rows].reverse().map((w) => (
                  <tr key={w.week_start}>
                    <td>{shortDate(w.week_start)}</td><td className="num">{w.active_learners}</td><td className="num">{w.attempts}</td>
                    <td style={{ width: "30%" }}><div className="bar" aria-hidden="true"><span style={{ width: `${Math.round((w.attempts / maxAttempts) * 100)}%` }} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>Frequency only. Time spent per learner is deliberately not tracked.</p>
        </section>
        <section className="card-soft stack" aria-labelledby="pc">
          <h2 id="pc" style={{ fontSize: 22 }}>Participation by class</h2>
          {data.classes.map((c) => (
            <div key={c.class_id} className="spread">
              <Link href={`/school/classes/${c.class_id}`} style={{ fontWeight: 800 }}>{c.class_name}</Link>
              <span>{c.active_learners} of {c.learners} active · {pct(c.learners ? c.active_learners / c.learners : null)}</span>
            </div>
          ))}
          <h3 style={{ fontSize: 17, marginTop: 8 }}>Team activities and collaboration</h3>
          <p className="muted" style={{ margin: 0 }}>Collaboration &amp; leadership missions completed: {pct(collab?.progress ?? null)}</p>
        </section>
      </div>

      <section className="card-soft" aria-labelledby="enc">
        <h2 id="enc" style={{ fontSize: 22 }}>Learners to encourage</h2>
        {inactive.length === 0 ? <p className="muted">Every learner has been active this week.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Learner</th><th scope="col">Class</th><th scope="col">Last activity</th><th scope="col">Note</th></tr></thead>
              <tbody>
                {inactive.sort((x, y) => (x.last_active ?? "").localeCompare(y.last_active ?? "")).map((r) => {
                  const d = daysSince(r.last_active);
                  return (
                    <tr key={r.child_id}>
                      <td><Link href={`/school/learners/${r.child_id}`} style={{ fontWeight: 800 }}>{r.nickname ?? maskedName(r.child_id)}</Link></td>
                      <td>{r.class_name}</td><td>{relativeDay(r.last_active)}</td>
                      <td>{d === null ? "Has not started yet" : d >= INACTIVE_DAYS ? `Inactive for ${INACTIVE_DAYS}+ days` : "Quiet this week"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card-soft" aria-labelledby="ta">
        <h2 id="ta" style={{ fontSize: 22 }}>What teachers can do with this</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>Recommend a mission that matches the lowest strand for the class.</li>
          <li>Encourage learners who have been less active.</li>
          <li>Revisit concepts with many retries, using the <Link href="/school/resources">teacher resources</Link>.</li>
          <li>Celebrate milestones and steady learning habits.</li>
        </ul>
      </section>
    </>
  );
}
