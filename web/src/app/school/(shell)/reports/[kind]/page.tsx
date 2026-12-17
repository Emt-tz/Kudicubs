import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDemoState } from "@/lib/demo-state";
import { requireSchoolStaff } from "@/lib/school/session";
import { REPORT_INFO, buildReport, isReportKind } from "../../../_lib/reports";
import { classParam, type SP } from "../../../_lib/format";
import { PrintButton } from "../../../_lib/PrintButton";
import { BackLink, EmptyPanel, ErrorPanel, PageHead, demoView } from "../../../_lib/ui";

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }): Promise<Metadata> {
  const { kind } = await params;
  return { title: isReportKind(kind) ? REPORT_INFO[kind].title : "Report" };
}

export default async function Page({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<SP> }) {
  const { kind } = await params;
  const sp = await searchParams;
  if (!isReportKind(kind)) notFound();
  const session = await requireSchoolStaff();
  const classId = classParam(sp.class);
  const suffix = classId ? `?class=${classId}` : "";
  const here = `/school/reports/${kind}${suffix}`;
  const demo = demoView(getDemoState(sp), here, "No report data yet");
  if (demo) return <><BackLink href="/school/reports">All reports</BackLink><PageHead title={REPORT_INFO[kind].title} />{demo}</>;

  const report = await buildReport(kind, session, classId);
  return (
    <>
      <BackLink href="/school/reports">All reports</BackLink>
      <PageHead
        title={report.title}
        intro={report.intro}
        actions={
          <>
            <PrintButton>Print report</PrintButton>
            <a className="btn btn-sm" href={`/school/reports/${kind}/export${suffix}`}>Download CSV</a>
          </>
        }
      />
      {report.error ? <ErrorPanel retryHref={here} /> : report.sections.map((s) => (
        <section key={s.heading} className="card-soft" aria-labelledby={`h-${s.heading.replace(/\W+/g, "-")}`}>
          <h2 id={`h-${s.heading.replace(/\W+/g, "-")}`} style={{ fontSize: 22 }}>{s.heading}</h2>
          {s.rows.length === 0 ? <EmptyPanel title={s.empty} /> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr>{s.header.map((h, i) => <th key={h} scope="col" className={i > 0 && typeof s.rows[0][i] === "number" ? "num" : undefined}>{h}</th>)}</tr></thead>
                <tbody>{s.rows.map((r, ri) => <tr key={ri}>{r.map((c, i) => <td key={i} className={typeof c === "number" ? "num" : undefined}>{c ?? "—"}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      <p className="muted print-note" style={{ fontSize: 13 }}>Shared for school planning and parent conversations. Contains learner nicknames only; keep it within your school.</p>
    </>
  );
}
