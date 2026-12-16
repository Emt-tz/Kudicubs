import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { pct } from "@/lib/school/metrics";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadSchoolData } from "../../_lib/data";
import { relativeDay, type SP } from "../../_lib/format";
import { EmptyPanel, ErrorPanel, PageHead, demoView } from "../../_lib/ui";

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
      {data.classes.length === 0 ? (
        <EmptyPanel title="No classes yet">Classes appear here once they are set up and, for teachers, assigned to you.</EmptyPanel>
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
          <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>Participation is the share of learners who started a mission in the last week. A number in brackets is learners still awaiting guardian consent.</p>
        </section>
      )}
    </>
  );
}
