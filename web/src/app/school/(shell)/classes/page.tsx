import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { pct } from "@/lib/school/metrics";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadSchoolData } from "../../_lib/data";
import { relativeDay, type SP } from "../../_lib/format";
import { createClass } from "@/lib/school/actions";
import { EmptyPanel, ErrorPanel, Flash, PageHead, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "Classes" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const head = <PageHead title="Classes" intro={session.role === "admin" ? "Every class in your school. Open one to see participation, completed missions and strand progress." : "Your assigned classes. Open one to see participation, completed missions and strand progress."} />;
  const demo = demoView(getDemoState(sp), "/school/classes", "No classes yet");
  if (demo) return <>{head}{demo}</>;
  const data = await loadSchoolData(session);
  if (data.error) return <>{head}<ErrorPanel retryHref="/school/classes" /></>;

  return (
    <>
      {head}
      <Flash sp={sp} />
      {data.classes.length === 0 ? (
        <EmptyPanel title="No classes yet">{session.role === "admin" ? "Add your first class below." : "Classes appear here once they are set up and assigned to you."}</EmptyPanel>
      ) : (
        <section className="card-soft">
          <div className="table-wrap">
            <table className="table">
              <caption className="sr-only">Classes</caption>
              <thead>
                <tr>
                  <th scope="col">Class</th><th scope="col">Year group</th><th scope="col">Teacher</th>
                  <th scope="col" className="num">Learners</th><th scope="col" className="num">Participation</th>
                  <th scope="col" className="num">Missions completed</th><th scope="col">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {data.classes.map((c) => (
                  <tr key={c.class_id}>
                    <td><Link href={`/school/classes/${c.class_id}`} style={{ fontWeight: 800 }}>{c.class_name}</Link></td>
                    <td>{c.year_group ?? "—"}</td>
                    <td>{c.teacher_names ?? <span className="muted">Not assigned</span>}</td>
                    <td className="num">{c.learners}{c.enrolled > c.learners ? <span className="muted"> (+{c.enrolled - c.learners})</span> : null}</td>
                    <td className="num">{pct(c.learners ? c.active_learners / c.learners : null)}</td>
                    <td className="num">{c.missions_completed}</td>
                    <td>{relativeDay(c.last_active)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>Participation is the share of learners who started a mission in the last {session.thresholds.activeDays} days.</p>
        </section>
      )}
      {session.role === "admin" ? (
        <section className="card-soft" aria-labelledby="newclass">
          <h2 id="newclass" style={{ fontSize: 22 }}>Add a class</h2>
          <form action={createClass} className="row" style={{ alignItems: "flex-end" }}>
            <input type="hidden" name="school" value={session.schoolId} />
            <div className="field" style={{ margin: 0, flex: "1 1 200px" }}>
              <label htmlFor="cname">Class name</label>
              <input id="cname" name="name" required maxLength={60} placeholder="For example Class 5A" />
            </div>
            <div className="field" style={{ margin: 0, flex: "1 1 160px" }}>
              <label htmlFor="cyear">Year group (optional)</label>
              <input id="cyear" name="year_group" maxLength={40} placeholder="For example Year 5" />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Add class</button>
          </form>
          <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>Give a teacher this class from School settings. Learners join when a parent enters the class code, shown on the class page.</p>
        </section>
      ) : null}
    </>
  );
}
