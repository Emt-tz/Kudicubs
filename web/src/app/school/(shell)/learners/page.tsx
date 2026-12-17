import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { requireSchoolStaff } from "@/lib/school/session";
import { ROSTER_PAGE_SIZE } from "@/lib/school/thresholds";
import { loadSchoolData } from "../../_lib/data";
import { BAND_LABEL, classParam, first, maskedName, plural, relativeDay, type SP } from "../../_lib/format";
import { ConsentButton } from "../../_lib/ConsentButton";
import { EmptyPanel, ErrorPanel, Flash, Notice, PageHead, StatusChip, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "Learners" };

const safeQ = (q: string) => q.replace(/[^\p{L}\p{N}' -]/gu, "").trim().slice(0, 40);

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const head = <PageHead title="Learners" intro="Nicknames and IDs only, with class, access status and recent activity. No emails or family details are shown." />;
  const demo = demoView(getDemoState(sp), "/school/learners", "No learners yet");
  if (demo) return <>{head}{demo}</>;

  const classId = classParam(sp.class);
  const q = safeQ(first(sp.q));
  const page = Math.max(1, Math.min(10_000, parseInt(first(sp.page), 10) || 1));
  const data = await loadSchoolData(session, classId);
  if (data.error) return <>{head}<ErrorPanel retryHref="/school/learners" /></>;

  const classOptions = classId ? (await loadSchoolData(session)).classes : data.classes;
  const awaiting = data.roster.filter((r) => !r.has_consent).length;
  const admin = session.role === "admin";
  const filtered = data.roster
    .filter((r) => !q || (r.nickname ?? "").toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.class_name.localeCompare(b.class_name) || (a.nickname ?? "~").localeCompare(b.nickname ?? "~"));
  const rows = filtered.slice((page - 1) * ROSTER_PAGE_SIZE, page * ROSTER_PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(filtered.length / ROSTER_PAGE_SIZE));
  const qs = (p: number) => `/school/learners?${new URLSearchParams({ ...(q ? { q } : {}), ...(classId ? { class: classId } : {}), page: String(p) })}`;

  return (
    <>
      {head}
      <Flash sp={sp} />
      {awaiting ? <Notice title="Guardian consent.">{plural(awaiting, "learner is", "learners are")} enrolled but still waiting for guardian consent.{" "}{session.showUnconsented ? "They are shown and counted in reports, marked as awaiting consent, so a slow reply does not hide a child." : "Their names and activity stay hidden and are left out of every report until consent is recorded."}</Notice> : null}
      <section className="card-soft">
        <form method="get" action="/school/learners" role="search" className="row" style={{ alignItems: "flex-end", marginBottom: 16 }}>
          <div className="field" style={{ margin: 0, flex: "1 1 220px" }}>
            <label htmlFor="q">Nickname</label>
            <input id="q" name="q" defaultValue={q} placeholder="Search by nickname" />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="class">Class</label>
            <select id="class" name="class" defaultValue={classId ?? ""}>
              <option value="">All classes</option>
              {classOptions.map((c) => (
                <option key={c.class_id} value={c.class_id}>{c.class_name}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-sm btn-primary" type="submit">Filter</button>
        </form>
        {rows.length === 0 ? (
          <EmptyPanel title={q || classId ? "No learners match these filters" : "No learners yet"} action={q || classId ? <Link className="btn btn-primary" href="/school/learners">Clear filters</Link> : undefined}>
            {q || classId ? "Check the spelling or choose another class." : "Learners appear here once their class is set up and they are enrolled."}
          </EmptyPanel>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <caption className="sr-only">Learner roster</caption>
                <thead>
                  <tr>
                    <th scope="col">Learner</th>
                    <th scope="col">Class</th>
                    <th scope="col">Age</th>
                    <th scope="col">Access</th>
                    <th scope="col">Last activity</th>
                    <th scope="col" className="num">Missions completed</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.child_id}>
                      <td>{r.consented ? <Link href={`/school/learners/${r.child_id}`} style={{ fontWeight: 800 }}>{r.nickname}</Link> : <span className="muted">{maskedName(r.child_id)}</span>}</td>
                      <td>{r.class_name}</td>
                      <td>{r.age_band ? BAND_LABEL[r.age_band] : "—"}</td>
                      <td>{r.has_consent ? <StatusChip tone={r.active ? "ok" : "quiet"}>{r.active ? "Active" : "Enrolled"}</StatusChip> : <><StatusChip tone="off">Awaiting consent</StatusChip>{admin ? <ConsentButton schoolId={session.schoolId} childId={r.child_id} back="/school/learners" /> : null}</>}</td>
                      <td>{r.consented ? relativeDay(r.last_active) : "—"}</td>
                      <td className="num">{r.consented ? r.missions_completed : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="spread" aria-label="Pages" style={{ marginTop: 12 }}>
              <span className="muted">{plural(filtered.length, "learner")} · page {page} of {pages}</span>
              <span className="row">
                {page > 1 ? <Link className="btn btn-sm" href={qs(page - 1)}>Previous</Link> : null}
                {page < pages ? <Link className="btn btn-sm" href={qs(page + 1)}>Next</Link> : null}
              </span>
            </nav>
          </>
        )}
      </section>
    </>
  );
}
