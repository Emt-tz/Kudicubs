import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { requireSchoolStaff } from "@/lib/school/session";
import { REPORT_INFO, REPORT_KINDS } from "../../_lib/reports";
import { classParam, type SP } from "../../_lib/format";
import { loadSchoolData } from "../../_lib/data";
import { ErrorPanel, PageHead, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "Reports" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const head = <PageHead title="Reports" intro={session.role === "admin" ? "School-wide reports for review and parent conversations. Print them or download a CSV." : "Reports for your assigned classes. Print them or download a CSV."} />;
  const demo = demoView(getDemoState(sp), "/school/reports", "No reports yet");
  if (demo) return <>{head}{demo}</>;
  const data = await loadSchoolData(session);
  if (data.error) return <>{head}<ErrorPanel retryHref="/school/reports" /></>;
  const classId = classParam(sp.class);
  const suffix = classId ? `?class=${classId}` : "";

  return (
    <>
      {head}
      <form method="get" action="/school/reports" className="row" style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="class">Scope</label>
          <select id="class" name="class" defaultValue={classId ?? ""}>
            <option value="">{session.role === "admin" ? "Whole school" : "All my classes"}</option>
            {data.classes.map((c) => <option key={c.class_id} value={c.class_id}>{c.class_name}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-sm">Apply</button>
      </form>
      <section className="grid grid-2" aria-label="Available reports">
        {REPORT_KINDS.map((k) => (
          <article key={k} className="card-soft stack">
            <h2 style={{ fontSize: 22 }}>{REPORT_INFO[k].title}</h2>
            <p className="muted" style={{ margin: 0 }}>{REPORT_INFO[k].blurb}</p>
            <div className="row">
              <Link className="btn btn-sm btn-primary" href={`/school/reports/${k}${suffix}`}>Open report</Link>
              <a className="btn btn-sm" href={`/school/reports/${k}/export${suffix}`}>Download CSV</a>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
