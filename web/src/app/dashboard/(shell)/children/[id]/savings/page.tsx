import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StateView } from "@/components/StateView";
import { getDemoState } from "@/lib/demo-state";
import { loadChild, nowMs, type ChildBundle } from "../../../../_a/data";
import { BAND_LABEL, money, refCode, relDayInline } from "../../../../_a/format";
import { ChildSkeleton, EmptyPanel, ErrorPanel, Kpi, PageHead, Panel } from "../../../../_a/ui";

export const metadata: Metadata = { title: "Savings" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Savings: the jar balance and the recent saving and spending, from the child's real wallet events.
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
      <div className="da" data-screen="dp-savings">
        <PageHead title="Savings" sub="Coins saved in the jar." />
        <ErrorPanel retryHref={`/dashboard/children/${id}/savings`} reference={refCode()} />
      </div>
    );
  }
  return (
    <StateView state={demo === "offline" ? "offline" : "normal"}>
      <Savings b={bundle} noData={demo === "empty"} />
    </StateView>
  );
}

function Savings({ b, noData }: { b: ChildBundle; noData: boolean }) {
  const c = b.child;
  const now = nowMs();
  const events = noData ? [] : b.wallet.filter((w) => w.kind === "save" || w.kind === "spend" || w.kind === "earn").slice(0, 12);
  const saved = noData ? 0 : b.balance.saved;
  const coins = noData ? 0 : b.balance.coins;
  return (
    <div className="da" data-screen="dp-savings">
      <PageHead title="Savings" sub={`${c.nickname} · Ages ${BAND_LABEL[c.age_band]} · Coins saved in the jar`} />
      <div className="da-kpis">
        <Kpi label="In the jar" value={money(c.region, saved)} note="Saved for later" />
        <Kpi label="Coins to spend" value={money(c.region, coins)} note="Ready to use" />
      </div>
      <p className="da-note">Virtual coins are for learning and play. They are not real money or a bank balance.</p>
      {events.length === 0 ? (
        <EmptyPanel
          image="/brand/kudi-wave.webp"
          alt="Kudi the Cub waving"
          title={`${c.nickname} has not saved or spent yet`}
          body="Saving and spending choices appear here after missions are played."
        />
      ) : (
        <Panel title="Recent coins">
          <ul className="da-list">
            {events.map((w) => (
              <li key={w.id}>
                <strong>{w.label || w.kind}</strong> · {w.kind === "spend" ? "-" : "+"}
                {money(c.region, Math.abs(w.amount))} · {relDayInline(w.created_at, now)}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
