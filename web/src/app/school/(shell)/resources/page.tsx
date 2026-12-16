import type { Metadata } from "next";
import Link from "next/link";
import { getDemoState } from "@/lib/demo-state";
import { RESOURCES } from "@/lib/school/resources";
import { strandProgress } from "@/lib/school/metrics";
import { STRANDS } from "@/lib/school/strands";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadSchoolData } from "../../_lib/data";
import { type SP } from "../../_lib/format";
import { ErrorPanel, Notice, PageHead, demoView } from "../../_lib/ui";
import { pct } from "@/lib/school/metrics";

export const metadata: Metadata = { title: "Teacher resources" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  const head = <PageHead title="Teacher resources" intro="Discussion prompts and offline activities linked to the game concepts. Use them to connect game-based learning to classroom teaching." />;
  const demo = demoView(getDemoState(sp), "/school/resources", "No resources yet");
  if (demo) return <>{head}{demo}</>;
  const data = await loadSchoolData(session);
  if (data.error) return <>{head}<ErrorPanel retryHref="/school/resources" /></>;

  // Strands with the lowest progress first, so the most useful ideas are at the top; strands with no data keep the deck order.
  const progress = new Map(strandProgress(data.missions, data.activity, data.roster).map((s) => [s.id, s.progress]));
  const ordered = [...RESOURCES].sort((a, b) => (progress.get(a.strand) ?? 2) - (progress.get(b.strand) ?? 2) || STRANDS.findIndex((s) => s.id === a.strand) - STRANDS.findIndex((s) => s.id === b.strand));

  return (
    <>
      {head}
      <Notice title="Draft content.">These prompts and activities are a first draft for review. All money in activities is pretend.</Notice>
      <section className="stack" aria-label="Resources by strand">
        {ordered.map((r) => {
          const strand = STRANDS.find((s) => s.id === r.strand)!;
          const p = progress.get(r.strand) ?? null;
          return (
            <article key={r.strand} className="card-soft" data-strand={r.strand}>
              <div className="spread">
                <h2 style={{ fontSize: 22, margin: 0 }}>{strand.title}</h2>
                <span className="chip chip-outline">Class progress {pct(p)}</span>
              </div>
              <p className="muted">{strand.blurb}</p>
              <div className="grid grid-2">
                <div>
                  <h3 style={{ fontSize: 17 }}>Discussion prompts</h3>
                  <ul style={{ margin: 0, paddingLeft: 20 }}>{r.prompts.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
                <div>
                  <h3 style={{ fontSize: 17 }}>Offline activities</h3>
                  <ul style={{ margin: 0, paddingLeft: 20 }}>{r.activities.map((a) => <li key={a.title}><strong>{a.title}</strong> ({a.minutes} min). {a.how}</li>)}</ul>
                </div>
              </div>
            </article>
          );
        })}
      </section>
      <p className="muted">Want to see where each class stands first? <Link href="/school/progress">Open learning progress</Link>.</p>
    </>
  );
}
