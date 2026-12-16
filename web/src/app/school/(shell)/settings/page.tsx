import type { Metadata } from "next";
import { getDemoState } from "@/lib/demo-state";
import * as T from "@/lib/school/thresholds";
import { requireSchoolStaff } from "@/lib/school/session";
import { loadChecklist, loadSchoolData, loadSettings } from "../../_lib/data";
import { shortDate, type SP } from "../../_lib/format";
import { Checklist } from "../../_lib/Checklist";
import { ErrorPanel, NoAccessCard, Notice, PageHead, StatusChip, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "School settings" };

const REGION: Record<string, string> = { gh: "Ghana", ng: "Nigeria", uk: "United Kingdom" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  if (session.role !== "admin") return <NoAccessCard what="School settings" />;
  const head = <PageHead title="School settings" intro="School details, staff access, and how the portal measures learning." />;
  const demo = demoView(getDemoState(sp), "/school/settings", "No settings yet");
  if (demo) return <>{head}{demo}</>;

  const [settings, data] = await Promise.all([loadSettings(session), loadSchoolData(session)]);
  if (settings.error || data.error || !settings.school) return <>{head}<ErrorPanel retryHref="/school/settings" /></>;
  const { stages } = await loadChecklist(session, data);
  const s = settings.school;

  return (
    <>
      {head}
      <section className="card-soft" aria-labelledby="det">
        <h2 id="det" style={{ fontSize: 22 }}>School details</h2>
        <dl className="kv">
          <dt>Name</dt><dd>{s.name}</dd>
          <dt>Region</dt><dd>{REGION[s.region] ?? s.region}</dd>
          <dt>Details confirmed</dt><dd>{s.details_confirmed_at ? shortDate(s.details_confirmed_at) : "Not yet confirmed"}</dd>
          <dt>Registered</dt><dd>{shortDate(s.created_at)}</dd>
        </dl>
        <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>Classes, staff and enrolment are set up with KudiCubs. Editing them here is not available yet.</p>
      </section>

      <section className="card-soft" aria-labelledby="staff">
        <h2 id="staff" style={{ fontSize: 22 }}>Staff access</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Classes</th></tr></thead>
            <tbody>
              {settings.staff.map((m) => (
                <tr key={m.user_id}>
                  <td>{m.display_name ?? "—"}</td><td>{m.email}</td>
                  <td><StatusChip tone={m.role === "admin" ? "ok" : "quiet"}>{m.role === "admin" ? "School admin" : "Teacher"}</StatusChip></td>
                  <td>{m.role === "admin" ? "All classes" : m.classes.length ? m.classes.join(", ") : "None assigned"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card-soft" aria-labelledby="roles">
        <h2 id="roles" style={{ fontSize: 22 }}>Who can see what</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Role</th><th scope="col">Access</th></tr></thead>
            <tbody>
              <tr><th scope="row">School admin</th><td>School setup, classes, staff access and school-wide reports.</td></tr>
              <tr><th scope="row">Teacher</th><td>Assigned classes, learner progress and teaching support tools. No school-wide figures or settings.</td></tr>
              <tr><th scope="row">Learner</th><td>Age-appropriate learning experiences. No access to school-wide analytics.</td></tr>
              <tr><th scope="row">Parent / guardian</th><td>Only the linked child&apos;s learning progress, in the Parent Dashboard. No access to the School portal.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card-soft stack" aria-labelledby="prot">
        <h2 id="prot" style={{ fontSize: 22 }}>Child data protection</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>The portal shows nicknames and IDs only. It never shows emails, family details, region or avatars.</li>
          <li>A learner is hidden from every list and report until guardian consent is recorded for them.</li>
          <li>Enrolment is controlled by the school and KudiCubs; parents and learners cannot reach this portal.</li>
        </ul>
        <Notice title="To be agreed.">The wording of the consent request and how long school-linked learner data is kept after a learner leaves the school.</Notice>
      </section>

      <section className="card-soft" aria-labelledby="meas">
        <h2 id="meas" style={{ fontSize: 22 }}>How the portal measures learning</h2>
        <p className="muted">These are proposed defaults. Final metrics and limits are still to be agreed.</p>
        <dl className="kv">
          <dt>Active learner</dt><dd>Started a mission in the last {T.ACTIVE_DAYS} days</dd>
          <dt>Inactive learner</dt><dd>No mission for {T.INACTIVE_DAYS} days or more</dd>
          <dt>Class needs attention</dt>
          <dd>Fewer than {Math.round(T.ATTENTION_MIN_PARTICIPATION * 100)}% of learners active, or a strand below {Math.round(T.ATTENTION_MIN_STRAND_PROGRESS * 100)}%, or more than {Math.round(T.ATTENTION_MAX_RETRY_RATE * 100)}% of attempts retried (strand and retry checks need {T.ATTENTION_MIN_ATTEMPTS}+ attempts)</dd>
          <dt>Challenge point</dt><dd>A mission with {T.CHALLENGE_MIN_ATTEMPTS}+ attempts where {Math.round(T.CHALLENGE_MIN_STRUGGLE_RATE * 100)}% or more ended in a retry or leaving early</dd>
          <dt>Strand progress</dt><dd>Share of age-appropriate missions completed by learners</dd>
        </dl>
      </section>

      <section className="card-soft stack" aria-labelledby="path">
        <h2 id="path" style={{ fontSize: 22 }}>Setup checklist</h2>
        <Checklist stages={stages} />
      </section>
    </>
  );
}
