import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDemoState } from "@/lib/demo-state";
import { OUTCOME_LABEL, daysSince, learnerStrands } from "@/lib/school/metrics";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadLearnerAttempts, loadSchoolData } from "../../../_lib/data";
import { BAND_LABEL, UUID_RE, relativeDay, shortDate, type SP } from "../../../_lib/format";
import { PrintButton } from "../../../_lib/PrintButton";
import { BackLink, EmptyPanel, ErrorPanel, Meter, PageHead, Stat, demoView } from "../../../_lib/ui";

export const metadata: Metadata = { title: "Learner progress" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const session = await requireSchoolStaff();
  const demo = demoView(getDemoState(sp), `/school/learners/${id}`);
  if (demo) return <><PageHead title="Learner progress" />{demo}</>;

  const [data, att] = await Promise.all([loadSchoolData(session), loadLearnerAttempts(session, id)]);
  if (data.error || att.error) return <><PageHead title="Learner progress" /><ErrorPanel retryHref={`/school/learners/${id}`} /></>;
  const learner = data.roster.find((r) => r.child_id === id);
  // Not visible (other class / other school / no consent) looks exactly like not existing.
  if (!learner || !learner.consented) notFound();

  const strands = learnerStrands(data.missions, att.rows, learner.age_band);
  const title = (mid: string) => data.missions.find((m) => m.id === mid)?.title ?? mid;
  const idle = daysSince(learner.last_active);

  return (
    <>
      <BackLink href="/school/learners">All learners</BackLink>
      <PageHead title={learner.nickname ?? "Learner"} intro={`${learner.class_name} · age ${learner.age_band ? BAND_LABEL[learner.age_band] : "n/a"} · last active ${relativeDay(learner.last_active).toLowerCase()}`} actions={<PrintButton>Print</PrintButton>} />
      <section className="grid" aria-label="Learner totals">
        <Stat n={learner.missions_started} label="Missions started" />
        <Stat n={learner.missions_completed} label="Missions completed" />
        <Stat n={learner.retries} label="Retries" />
        <Stat n={idle === null ? "—" : idle} label="Days since last mission" />
      </section>
      <section className="card-soft stack" aria-labelledby="st">
        <h2 id="st" style={{ fontSize: 22 }}>Progress by strand</h2>
        {strands.map((s) => <Meter key={s.id} label={s.title} value={s.progress} />)}
      </section>
      <section className="card-soft" aria-labelledby="recent">
        <h2 id="recent" style={{ fontSize: 22 }}>Recent missions</h2>
        {att.rows.length === 0 ? (
          <EmptyPanel title="No missions played yet">Activity appears here after the learner starts a mission.</EmptyPanel>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Mission</th><th scope="col">Result</th><th scope="col">Date</th></tr></thead>
              <tbody>
                {att.rows.slice(0, 20).map((a, i) => (
                  <tr key={i}><td>{title(a.mission_id)}</td><td>{OUTCOME_LABEL[a.outcome] ?? a.outcome}</td><td>{shortDate(a.started_at)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
