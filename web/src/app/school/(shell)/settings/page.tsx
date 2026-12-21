import type { Metadata } from "next";
import { getDemoState } from "@/lib/demo-state";
import { cancelInvite, inviteStaff, removeStaff, setTeacherClasses, updateSchool } from "@/lib/school/actions";
import { KIND_LABEL, requireSchoolStaff } from "@/lib/school/session";
import { THRESHOLD_FIELDS, DEFAULT_THRESHOLDS } from "@/lib/school/thresholds";
import { loadChecklist, loadSchoolData, loadSettings } from "../../_lib/data";
import { shortDate, type SP } from "../../_lib/format";
import { Checklist } from "../../_lib/Checklist";
import { ErrorPanel, Flash, NoAccessCard, Notice, PageHead, StatusChip, demoView } from "../../_lib/ui";

export const metadata: Metadata = { title: "School settings" };

const REGION: Record<string, string> = { gh: "Ghana", ng: "Nigeria", uk: "United Kingdom" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await requireSchoolStaff();
  if (session.role !== "admin") return <NoAccessCard what="School settings" />;
  const head = <PageHead title="School settings" intro="Details, staff access and class assignments, and how the portal measures learning for your group." />;
  const demo = demoView(getDemoState(sp), "/school/settings", "No settings yet");
  if (demo) return <>{head}{demo}</>;

  const [settings, data] = await Promise.all([loadSettings(session), loadSchoolData(session)]);
  if (settings.error || data.error || !settings.school) return <>{head}<ErrorPanel retryHref="/school/settings" /></>;
  const { stages } = await loadChecklist(session, data);
  const s = settings.school;
  const t = session.thresholds;
  const display = (f: (typeof THRESHOLD_FIELDS)[number]) => (f.percent ? Math.round(t[f.prop] * 100) : t[f.prop]);
  const defaultOf = (f: (typeof THRESHOLD_FIELDS)[number]) => (f.percent ? Math.round(DEFAULT_THRESHOLDS[f.prop] * 100) : DEFAULT_THRESHOLDS[f.prop]);
  const overridden = (k: string) => k in session.overrides;
  const kids = (settings.classOptions.length ? settings.classOptions : []);

  return (
    <>
      {head}
      <Flash sp={sp} />
      <section className="card-soft" aria-labelledby="det">
        <h2 id="det" style={{ fontSize: 22 }}>Details</h2>
        <dl className="kv">
          <dt>Name</dt><dd>{s.name}</dd>
          <dt>Type</dt><dd>{KIND_LABEL[session.kind]}</dd>
          <dt>Region</dt><dd>{REGION[s.region] ?? s.region}</dd>
          <dt>Details confirmed</dt><dd>{s.details_confirmed_at ? shortDate(s.details_confirmed_at) : "Not yet confirmed"}</dd>
          <dt>Registered</dt><dd>{shortDate(s.created_at)}</dd>
        </dl>
      </section>

      <section className="card-soft stack" aria-labelledby="staff">
        <h2 id="staff" style={{ fontSize: 22 }}>Staff and classes</h2>
        <p className="muted" style={{ margin: 0 }}>Teachers see only the classes ticked for them. If a colleague is away, tick that class for another teacher. School admins always see every class.</p>
        <div className="stack">
          {settings.staff.map((m) => (
            <div key={m.user_id} className="card-soft" style={{ background: "#fff" }}>
              <div className="spread">
                <div>
                  <strong>{m.display_name ?? m.email}</strong>{" "}
                  <StatusChip tone={m.role === "admin" ? "ok" : "quiet"}>{m.role === "admin" ? "School admin" : "Teacher"}</StatusChip>
                  <div className="muted" style={{ fontSize: 13 }}>{m.email}</div>
                </div>
                {m.user_id !== session.userId ? (
                  <form action={removeStaff}>
                    <input type="hidden" name="school" value={session.schoolId} />
                    <input type="hidden" name="user" value={m.user_id} />
                    <button type="submit" className="link-button" style={{ color: "var(--kc-color-text-primary)", textDecoration: "underline" }}>Remove access</button>
                  </form>
                ) : null}
              </div>
              {m.role === "admin" ? (
                <p style={{ margin: "8px 0 0" }}>All classes</p>
              ) : kids.length === 0 ? (
                <p className="muted" style={{ margin: "8px 0 0" }}>Add a class first (Classes page).</p>
              ) : (
                <form action={setTeacherClasses} style={{ marginTop: 8 }}>
                  <input type="hidden" name="school" value={session.schoolId} />
                  <input type="hidden" name="user" value={m.user_id} />
                  <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                    <legend className="sr-only">Classes for {m.display_name ?? m.email}</legend>
                    <div className="row" style={{ gap: 16, flexWrap: "wrap" }}>
                      {kids.map((c) => (
                        <label key={c.id} className="row" style={{ gap: 6 }}>
                          <input type="checkbox" name="class" value={c.id} defaultChecked={m.classIds.includes(c.id)} /> {c.name}
                        </label>
                      ))}
                      <button type="submit" className="btn btn-secondary btn-sm">Save classes</button>
                    </div>
                  </fieldset>
                </form>
              )}
            </div>
          ))}
        </div>

        {settings.invites.length ? (
          <>
            <h3 style={{ margin: "8px 0 0" }}>Waiting to sign in</h3>
            {settings.invites.map((i) => (
              <div key={i.email} className="spread">
                <span>{i.display_name ? `${i.display_name} · ` : ""}{i.email} · {i.role === "admin" ? "School admin" : `Teacher${i.classes.length ? `: ${i.classes.join(", ")}` : ""}`}</span>
                <form action={cancelInvite}>
                  <input type="hidden" name="school" value={session.schoolId} />
                  <input type="hidden" name="email" value={i.email} />
                  <button type="submit" className="link-button" style={{ color: "var(--kc-color-text-primary)", textDecoration: "underline" }}>Cancel invite</button>
                </form>
              </div>
            ))}
          </>
        ) : null}

        <h3 style={{ margin: "8px 0 0" }}>Invite a teacher or admin</h3>
        <form action={inviteStaff} className="stack">
          <input type="hidden" name="school" value={session.schoolId} />
          <div className="row" style={{ alignItems: "flex-end" }}>
            <div className="field" style={{ margin: 0, flex: "1 1 200px" }}>
              <label htmlFor="iname">Name (optional)</label>
              <input id="iname" name="name" maxLength={80} />
            </div>
            <div className="field" style={{ margin: 0, flex: "1 1 240px" }}>
              <label htmlFor="iemail">Email</label>
              <input id="iemail" name="email" type="email" required />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="irole">Role</label>
              <select id="irole" name="role" defaultValue="teacher">
                <option value="teacher">Teacher</option>
                <option value="admin">School admin</option>
              </select>
            </div>
          </div>
          {kids.length ? (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="muted" style={{ fontSize: 13 }}>Classes for a teacher</legend>
              <div className="row" style={{ gap: 16, flexWrap: "wrap" }}>
                {kids.map((c) => (
                  <label key={c.id} className="row" style={{ gap: 6 }}>
                    <input type="checkbox" name="class" value={c.id} /> {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <div><button type="submit" className="btn btn-primary btn-sm">Send invite</button></div>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>They sign in at /school with a code sent to this email. Access starts the first time they do.</p>
        </form>
      </section>

      <section className="card-soft" aria-labelledby="roles">
        <h2 id="roles" style={{ fontSize: 22 }}>Who can see what</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Role</th><th scope="col">Access</th></tr></thead>
            <tbody>
              <tr><th scope="row">KudiCubs admin</th><td>Sets up schools and community groups, changes their limits, and can do everything a school admin can on a group&apos;s behalf.</td></tr>
              <tr><th scope="row">School admin</th><td>Sets up classes, invites teachers, decides which classes each teacher sees, and sees school-wide reports.</td></tr>
              <tr><th scope="row">Teacher</th><td>The classes assigned to them, including extra classes a school admin adds. No school-wide figures or settings.</td></tr>
              <tr><th scope="row">Learner</th><td>Age-appropriate learning experiences. No access to the portal.</td></tr>
              <tr><th scope="row">Parent / guardian</th><td>Only the linked child&apos;s progress, in the Parent Dashboard. No access to the School portal.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card-soft stack" aria-labelledby="prot">
        <h2 id="prot" style={{ fontSize: 22 }}>Child data protection</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>The portal shows nicknames and IDs only. It never shows emails, family details, region or avatars.</li>
          <li>
            {session.showUnconsented
              ? "Learners whose guardian has not yet answered still appear in lists and reports, marked “awaiting consent”, so a slow reply does not hide a child. A school admin can record consent when it arrives."
              : "A learner is hidden from every list and report until guardian consent is recorded for them."}
          </li>
          <li>Learner activity is kept for at least two years so progress can be analysed over time. School staff cannot delete it; removing a person only removes their access.</li>
          <li>Parents add their own child with a class code and give consent as they do it. The school never searches families.</li>
        </ul>
        <Notice title="To be agreed.">The exact wording of the consent request shown to guardians.</Notice>
      </section>

      <section className="card-soft stack" aria-labelledby="meas">
        <h2 id="meas" style={{ fontSize: 22 }}>How the portal measures learning</h2>
        <p className="muted" style={{ margin: 0 }}>
          These limits suit {KIND_LABEL[session.kind].toLowerCase() === "school" ? "a typical school" : `a ${KIND_LABEL[session.kind].toLowerCase()}`}. KudiCubs admin can change them for each group, because a weekly centre and a daily school behave differently.
        </p>
        {session.isPlatform ? (
          <form action={updateSchool} className="stack">
            <input type="hidden" name="school" value={session.schoolId} />
            <div className="row" style={{ alignItems: "flex-end" }}>
              <div className="field" style={{ margin: 0, flex: "1 1 240px" }}>
                <label htmlFor="sname">Name</label>
                <input id="sname" name="name" defaultValue={s.name} required minLength={2} maxLength={120} />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="skind">Group type</label>
                <select id="skind" name="kind" defaultValue={session.kind}>
                  {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </div>
            <label className="row" style={{ gap: 8 }}><input type="checkbox" name="confirmed" defaultChecked={!!s.details_confirmed_at} /> Group details confirmed</label>
            <label className="row" style={{ gap: 8 }}><input type="checkbox" name="show_unconsented" defaultChecked={session.showUnconsented} /> Show learners whose guardian has not yet given consent</label>
            <div className="grid">
              {THRESHOLD_FIELDS.map((f) => (
                <div className="field" key={f.key} style={{ margin: 0 }}>
                  <label htmlFor={`t-${f.key}`}>{f.label}</label>
                  <input id={`t-${f.key}`} name={f.key} type="number" inputMode="decimal" min={f.min} max={f.max} step={f.step}
                    defaultValue={overridden(f.key) ? display(f) : ""} placeholder={`Default ${defaultOf(f)}`} />
                  {f.hint ? <span className="muted" style={{ fontSize: 12 }}>{f.hint}</span> : null}
                </div>
              ))}
            </div>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>Leave a box empty to use the KudiCubs default shown in it.</p>
            <div><button type="submit" className="btn btn-primary btn-sm">Save settings</button></div>
          </form>
        ) : (
          <dl className="kv">
            <dt>Active learner</dt><dd>Started a mission in the last {t.activeDays} days</dd>
            <dt>Inactive learner</dt><dd>No mission for {t.inactiveDays} days or more</dd>
            <dt>Class needs attention</dt>
            <dd>Fewer than {Math.round(t.attentionMinParticipation * 100)}% of learners active, or a strand below {Math.round(t.attentionMinStrandProgress * 100)}%, or more than {Math.round(t.attentionMaxRetryRate * 100)}% of attempts retried (strand and retry checks need {t.attentionMinAttempts}+ attempts)</dd>
            <dt>Challenge point</dt><dd>A mission with {t.challengeMinAttempts}+ attempts where {Math.round(t.challengeMinStruggleRate * 100)}% or more ended in a retry or leaving early</dd>
            <dt>Strand progress</dt><dd>Share of age-appropriate missions completed by learners</dd>
          </dl>
        )}
      </section>

      <section className="card-soft stack" aria-labelledby="path">
        <h2 id="path" style={{ fontSize: 22 }}>Setup checklist</h2>
        <Checklist stages={stages} />
      </section>
    </>
  );
}
