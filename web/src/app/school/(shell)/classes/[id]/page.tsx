import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDemoState } from "@/lib/demo-state";
import { MISSION_STRAND, strandTitle } from "@/lib/school/strands";
import { pct, strandProgress } from "@/lib/school/metrics";
import { requireSchoolStaff } from "@/lib/school/session";
import { createClient } from "@/lib/supabase/server";
import { loadSchoolData } from "../../../_lib/data";
import { BAND_LABEL, UUID_RE, maskedName, relativeDay, type SP } from "../../../_lib/format";
import { PrintButton } from "../../../_lib/PrintButton";
import { ConsentButton } from "../../../_lib/ConsentButton";
import { BackLink, EmptyPanel, ErrorPanel, Flash, Meter, PageHead, Stat, StatusChip, demoView } from "../../../_lib/ui";

export const metadata: Metadata = { title: "Class profile" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const session = await requireSchoolStaff();
  const demo = demoView(getDemoState(sp), `/school/classes/${id}`);
  if (demo) return <><PageHead title="Class profile" />{demo}</>;

  const data = await loadSchoolData(session, id);
  if (data.error) return <><PageHead title="Class profile" /><ErrorPanel retryHref={`/school/classes/${id}`} /></>;
  const cls = data.classes[0];
  // A class the user cannot see (teacher not assigned, other school) is indistinguishable from one that does not exist.
  if (!cls) notFound();
  // row-level security: only staff who can see this class can read its code
  const supabase = await createClient();
  const { data: codeRow } = await supabase.from("classes").select("join_code").eq("id", id).maybeSingle();
  const joinCode = (codeRow as { join_code: string } | null)?.join_code;

  const strands = strandProgress(data.missions, data.activity, data.roster, id);
  const title = (mid: string) => data.missions.find((m) => m.id === mid)?.title ?? mid;
  const recent = [...data.activity].sort((a, b) => (b.last_started ?? "").localeCompare(a.last_started ?? "")).slice(0, 8);
  const roster = [...data.roster].sort((a, b) => (a.nickname ?? "~").localeCompare(b.nickname ?? "~"));

  return (
    <>
      <BackLink href="/school/classes">All classes</BackLink>
      <PageHead title={cls.class_name} intro={`${cls.year_group ?? "No year group"} · ${cls.teacher_names ? `Teacher: ${cls.teacher_names}` : "No teacher assigned"}`} actions={<PrintButton>Print</PrintButton>} />
      <Flash sp={sp} />
      {joinCode ? (
        <section className="card-soft" aria-labelledby="jc">
          <h2 id="jc" style={{ fontSize: 22 }}>Class code</h2>
          <p style={{ fontSize: 28, fontWeight: 800, letterSpacing: 3, margin: "4px 0" }} data-testid="join-code">{joinCode}</p>
          <p className="muted" style={{ margin: 0 }}>Give this to parents. In the Parent Dashboard they open School, enter the code and give consent, and their child joins this class.</p>
        </section>
      ) : null}
      <section className="grid" aria-label="Class totals">
        <Stat n={cls.learners} label="Learners" note={roster.some((r) => !r.has_consent) ? `${roster.filter((r) => !r.has_consent).length} awaiting guardian consent` : undefined} />
        <Stat n={pct(cls.learners ? cls.active_learners / cls.learners : null)} label="Participation this week" note={`${cls.active_learners} of ${cls.learners} active`} />
        <Stat n={cls.missions_completed} label="Missions completed" />
        <Stat n={cls.retries} label="Retries" />
      </section>
      <div className="grid grid-2">
        <section className="card-soft stack" aria-labelledby="st">
          <h2 id="st" style={{ fontSize: 22 }}>Progress by strand</h2>
          {strands.map((s) => <Meter key={s.id} label={s.title} value={s.progress} />)}
        </section>
        <section className="card-soft" aria-labelledby="ra">
          <h2 id="ra" style={{ fontSize: 22 }}>Recent mission activity</h2>
          {recent.length === 0 ? <p className="muted">No missions have been played yet.</p> : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }} className="stack">
              {recent.map((a) => (
                <li key={a.mission_id}>
                  <strong>{title(a.mission_id)}</strong>{MISSION_STRAND[a.mission_id] ? <span className="muted"> · {strandTitle(MISSION_STRAND[a.mission_id])}</span> : null}
                  <div className="muted" style={{ fontSize: 14 }}>{a.learners_completed} of {a.learners_started} learners finished · {a.retries} retries · {relativeDay(a.last_started)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <section className="card-soft" aria-labelledby="ln">
        <h2 id="ln" style={{ fontSize: 22 }}>Learners</h2>
        {roster.length === 0 ? <EmptyPanel title="No learners in this class yet" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Learner</th><th scope="col">Age</th><th scope="col">Status</th><th scope="col">Last activity</th><th scope="col" className="num">Missions completed</th></tr></thead>
              <tbody>
                {roster.map((r) => (
                  <tr key={r.child_id}>
                    <td>{r.consented ? <Link href={`/school/learners/${r.child_id}`} style={{ fontWeight: 800 }}>{r.nickname}</Link> : <span className="muted">{maskedName(r.child_id)}</span>}</td>
                    <td>{r.age_band ? BAND_LABEL[r.age_band] : "—"}</td>
                    <td>{r.has_consent ? <StatusChip tone={r.active ? "ok" : "quiet"}>{r.active ? "Active" : "Not active this week"}</StatusChip> : <><StatusChip tone="off">Awaiting consent</StatusChip>{session.role === "admin" ? <ConsentButton schoolId={session.schoolId} childId={r.child_id} back={`/school/classes/${id}`} /> : null}</>}</td>
                    <td>{r.consented ? relativeDay(r.last_active) : "—"}</td>
                    <td className="num">{r.consented ? r.missions_completed : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
