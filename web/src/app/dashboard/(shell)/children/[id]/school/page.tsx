import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadChild, type ChildBundle } from "../../../../_a/data";
import { refCode } from "../../../../_a/format";
import { ErrorPanel, PageHead, Panel } from "../../../../_a/ui";
import { joinClass } from "./actions";

export const metadata: Metadata = { title: "School" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined): string => ((Array.isArray(v) ? v[0] : v) ?? "").slice(0, 20);

// School: link this child to a class with the code the school gave, and see where they are linked.
export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const code = one(sp.code).trim();
  const err = one(sp.err);
  let bundle: ChildBundle | null = null;
  let failed = false;
  try {
    bundle = await loadChild(id);
  } catch {
    failed = true;
  }
  if (!failed && bundle === null) notFound();

  const supabase = await createClient();
  const [current, found] = await Promise.all([
    supabase.rpc("parent_child_school", { p_child: id }),
    code ? supabase.rpc("parent_lookup_class", { p_code: code }) : Promise.resolve({ data: null, error: null }),
  ]);
  if (failed || !bundle || current.error || found.error) {
    return (
      <div className="da" data-screen="dp-school">
        <PageHead title="School" />
        <ErrorPanel retryHref={`/dashboard/children/${id}/school`} reference={refCode()} />
      </div>
    );
  }

  const name = bundle.child.nickname;
  const linked = (current.data as { school_name: string; class_name: string; consented: boolean }[] | null)?.[0];
  const match = (found.data as { school_name: string; class_name: string }[] | null)?.[0];

  return (
    <div className="da" data-screen="dp-school">
      <PageHead title="School" sub={`${name} · Link to a school or community class`} />
      {one(sp.joined) && linked ? <p className="da-note" role="status">{name} is now linked to {linked.class_name} at {linked.school_name}.</p> : null}
      {err === "failed" ? <p className="da-note" role="alert">We could not link that code. Check it and try again.</p> : null}
      <Panel title="Where they learn">
        {linked ? (
          <p>
            <strong>{linked.class_name}</strong> at <strong>{linked.school_name}</strong>
            {linked.consented ? "" : " · the school is still waiting for your consent. Enter the class code to give it."}
          </p>
        ) : (
          <p>{name} is not linked to a school.</p>
        )}
      </Panel>
      <Panel title="Join with a class code" sub="Your school or centre gives you the code.">
        <form method="get" action={`/dashboard/children/${id}/school`} className="row" style={{ alignItems: "flex-end" }}>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="code">Class code</label>
            <input id="code" name="code" required maxLength={12} autoComplete="off" autoCapitalize="characters" defaultValue={code} />
          </div>
          <button type="submit" className="btn btn-sm">Find class</button>
        </form>
        {code && !match ? <p role="alert">That class code is not recognised.</p> : null}
        {match ? (
          <form action={joinClass} style={{ marginTop: 16, display: "grid", gap: 12 }}>
            <input type="hidden" name="child" value={id} />
            <input type="hidden" name="code" value={code} />
            <p style={{ margin: 0 }}>
              This is <strong>{match.class_name}</strong> at <strong>{match.school_name}</strong>.
              {linked ? ` Joining moves ${name} out of ${linked.class_name}.` : ""}
            </p>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <input type="checkbox" name="agree" required />
              <span>
                I am {name}&apos;s parent or guardian. I agree that {match.school_name} may see {name}&apos;s nickname, age band and
                learning activity. It does not see my email or family details.
              </span>
            </label>
            {err === "agree" ? <p role="alert" style={{ margin: 0 }}>Tick the box to agree first.</p> : null}
            <div>
              <button type="submit" className="btn btn-primary btn-sm">Agree and join</button>
            </div>
          </form>
        ) : null}
      </Panel>
    </div>
  );
}
