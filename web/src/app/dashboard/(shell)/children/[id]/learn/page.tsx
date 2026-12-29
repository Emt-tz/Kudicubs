import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StateView } from "@/components/StateView";
import { getDemoState } from "@/lib/demo-state";
import { loadChild, type ChildBundle } from "../../../../_a/data";
import { BAND_LABEL, refCode } from "../../../../_a/format";
import { pillarIncrements, scoreAt } from "../../../../_a/skills";
import { ChildSkeleton, ErrorPanel, PageHead, Panel } from "../../../../_a/ui";
import { ACTIVITY_BY_BAND } from "./activities";

export const metadata: Metadata = { title: "Learn at home" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Learn at home: one family activity for the child's age, with talking points. The skill to practise next is the lowest one so far.
export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const demo = getDemoState(await searchParams);
  let bundle: ChildBundle | null = null;
  let failed = demo === "error";
  try {
    bundle = await loadChild(id);
  } catch {
    failed = true;
  }
  if (!failed && bundle === null) notFound();
  if (demo === "loading") return <ChildSkeleton />;
  if (failed || !bundle) {
    return (
      <div className="da" data-screen="dp-learn">
        <PageHead title="Learn at home" sub="Ideas to try together." />
        <ErrorPanel retryHref={`/dashboard/children/${id}/learn`} reference={refCode()} />
      </div>
    );
  }
  return (
    <StateView state={demo === "offline" ? "offline" : "normal"}>
      <Learn b={bundle} />
    </StateView>
  );
}

function Learn({ b }: { b: ChildBundle }) {
  const c = b.child;
  const acts = ACTIVITY_BY_BAND[c.age_band];
  const scores = scoreAt(pillarIncrements(b.attempts, b.missions, b.badges, b.earned));
  const next = [...scores].sort((x, y) => x.pct - y.pct)[0];
  return (
    <div className="da" data-screen="dp-learn">
      <PageHead title="Learn at home" sub={`${c.nickname} · Ages ${BAND_LABEL[c.age_band]} · Money talks for the family`} />
      {next ? <p className="da-note">A good skill to talk about next: {next.pillar}.</p> : null}
      {acts.map((a) => (
        <Panel key={a.title} title={a.title} sub={a.intro}>
          <ul className="da-list">
            {a.prompts.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
