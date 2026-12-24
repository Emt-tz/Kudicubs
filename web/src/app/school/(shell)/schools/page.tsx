import type { Metadata } from "next";
import { createSchool, switchSchool } from "@/lib/school/actions";
import { createClient } from "@/lib/supabase/server";
import { KIND_LABEL, requirePlatformAdmin, type GroupKind } from "@/lib/school/session";
import { shortDate, type SP } from "../../_lib/format";
import { EmptyPanel, ErrorPanel, Flash, PageHead, StatusChip } from "../../_lib/ui";

export const metadata: Metadata = { title: "Schools" };

const REGION: Record<string, string> = { gh: "Ghana", ng: "Nigeria", uk: "United Kingdom" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requirePlatformAdmin();
  const head = <PageHead title="Schools and groups" intro="Every school, community centre and NGO programme on KudiCubs. Open one to work inside it as its admin." />;
  const supabase = await createClient();
  const [schools, classes] = await Promise.all([
    supabase.from("schools").select("id,name,kind,region,created_at,details_confirmed_at").order("created_at"),
    supabase.from("classes").select("school_id"),
  ]);
  if (schools.error || classes.error) return <>{head}<ErrorPanel retryHref="/school/schools" /></>;
  const rows = (schools.data ?? []) as { id: string; name: string; kind: GroupKind; region: string; created_at: string; details_confirmed_at: string | null }[];
  const perSchool = new Map<string, number>();
  for (const c of (classes.data ?? []) as { school_id: string }[]) perSchool.set(c.school_id, (perSchool.get(c.school_id) ?? 0) + 1);

  return (
    <>
      {head}
      <Flash sp={sp} />
      {rows.length === 0 ? (
        <EmptyPanel title="No schools yet">Create the first one below.</EmptyPanel>
      ) : (
        <section className="card-soft">
          <div className="table-wrap">
            <table className="table">
              <caption className="sr-only">Schools and groups</caption>
              <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Region</th><th scope="col" className="num">Classes</th><th scope="col">Registered</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong>{r.id === session.schoolId ? <> <StatusChip tone="ok">Working in</StatusChip></> : null}</td>
                    <td>{KIND_LABEL[r.kind] ?? r.kind}</td>
                    <td>{REGION[r.region] ?? r.region}</td>
                    <td className="num">{perSchool.get(r.id) ?? 0}</td>
                    <td>{shortDate(r.created_at)}</td>
                    <td>
                      <form action={switchSchool}>
                        <input type="hidden" name="school" value={r.id} />
                        <button type="submit" className="btn btn-secondary btn-sm" aria-label={`Open ${r.name}`}>Open</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className="card-soft" aria-labelledby="new">
        <h2 id="new" style={{ fontSize: 22 }}>Set up a school or group</h2>
        <form action={createSchool} className="row" style={{ alignItems: "flex-end" }}>
          <div className="field" style={{ margin: 0, flex: "1 1 240px" }}>
            <label htmlFor="nname">Name</label>
            <input id="nname" name="name" required minLength={2} maxLength={120} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="nkind">Type</label>
            <select id="nkind" name="kind" defaultValue="school">
              {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="nregion">Region</label>
            <select id="nregion" name="region" defaultValue="gh">
              {Object.entries(REGION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Create</button>
        </form>
        <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>After creating it you land in its settings: add classes, invite its first admin, and set its limits.</p>
      </section>
    </>
  );
}
