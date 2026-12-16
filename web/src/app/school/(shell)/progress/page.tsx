import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { ATTENTION_MIN_STRAND_PROGRESS } from "@/lib/school/thresholds";
import { pct, strandProgress } from "@/lib/school/metrics";
import { MISSION_STRAND, STRANDS } from "@/lib/school/strands";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadSchoolData } from "../../_lib/data";
import { BAND_LABEL, type SP } from "../../_lib/format";
import { EmptyPanel, ErrorPanel, Meter, Notice, PageHead, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "Learning progress" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const head = <PageHead title="Learning progress" intro="The six financial literacy strands, and where additional teaching support may help." />;
  const demo = demoView(getDemoState(sp), "/school/progress", "No learning data yet");
  if (demo) return <>{head}{demo}</>;
  const data = await loadSchoolData(session);
  if (data.error) return <>{head}<ErrorPanel retryHref="/school/progress" /></>;
  if (data.classes.length === 0) return <>{head}<EmptyPanel title="No classes yet">Progress appears here once learners are enrolled in a class.</EmptyPanel></>;

  const overall = strandProgress(data.missions, data.activity, data.roster);
  const perClass = data.classes.map((c) => ({ c, strands: strandProgress(data.missions, data.activity, data.roster, c.class_id) }));
  const support = overall.filter((s) => s.progress !== null && s.progress < ATTENTION_MIN_STRAND_PROGRESS);

  return (
    <>
      {head}
      <Notice title="How this is measured.">Progress is the share of age-appropriate missions completed by learners. Missions are mapped to strands as proposed; the mapping and the limits are still to be agreed.</Notice>
      <section className="grid grid-2" aria-label="Strands">
        {STRANDS.map((s) => {
          const sp2 = overall.find((o) => o.id === s.id)!;
          const ms = data.missions.filter((m) => MISSION_STRAND[m.id] === s.id);
          return (
            <article key={s.id} className="card-soft stack" data-strand={s.id}>
              <h2 style={{ fontSize: 20 }}>{s.title}</h2>
              <p className="muted" style={{ margin: 0 }}>{s.blurb}</p>
              <Meter label="Completed" value={sp2.progress} />
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                {ms.length ? `Missions: ${ms.map((m) => `${m.title} (${BAND_LABEL[m.age_band]})`).join(", ")}` : "No missions are mapped to this strand yet."}
              </p>
            </article>
          );
        })}
      </section>
      <section className="card-soft" aria-labelledby="cmp">
        <h2 id="cmp" style={{ fontSize: 22 }}>Compare strands across classes</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th scope="col">Class</th>{STRANDS.map((s) => <th key={s.id} scope="col" className="num">{s.title}</th>)}</tr>
            </thead>
            <tbody>
              {perClass.map(({ c, strands }) => (
                <tr key={c.class_id}>
                  <td><Link href={`/school/classes/${c.class_id}`} style={{ fontWeight: 800 }}>{c.class_name}</Link></td>
                  {strands.map((s) => <td key={s.id} className="num">{pct(s.progress)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card-soft stack" aria-labelledby="sup">
        <h2 id="sup" style={{ fontSize: 22 }}>Where support may help</h2>
        {support.length === 0 ? <p className="muted" style={{ margin: 0 }}>No strand is below the support limit right now.</p> : (
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {support.map((s) => <li key={s.id}>{s.title}: {pct(s.progress)} complete. See <Link href="/school/resources">discussion prompts and offline activities</Link>.</li>)}
          </ul>
        )}
      </section>
    </>
  );
}
