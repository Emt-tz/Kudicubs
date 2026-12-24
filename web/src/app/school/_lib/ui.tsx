import Link from "next/link";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/Skeleton";
import type { DemoState } from "@/lib/demo-state";
import { pct } from "@/lib/school/metrics";

export function PageHead({ title, intro, actions }: { title: string; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {intro ? <p className="muted">{intro}</p> : null}
      </div>
      {actions ? <div className="row no-print">{actions}</div> : null}
    </div>
  );
}

export function Notice({ title, children, tone = "info" }: { title: string; children?: ReactNode; tone?: "info" | "error" | "success" }) {
  return (
    <div className={`banner banner-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: "none", marginTop: 2 }}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </svg>
      <span>
        <strong>{title}</strong> {children}
      </span>
    </div>
  );
}

export function StatusCard({ title, body, actions, reference, screen }: { title: string; body: ReactNode; actions?: ReactNode; reference?: string; screen: string }) {
  return (
    <section className="form-card" data-screen={screen} style={{ textAlign: "center", maxWidth: 560, margin: "0 auto" }}>
      <h1 style={{ fontSize: 26, margin: "8px 0" }}>{title}</h1>
      <p className="muted">{body}</p>
      {actions ? (
        <div className="row" style={{ justifyContent: "center", marginTop: 16 }}>
          {actions}
        </div>
      ) : null}
      {reference ? (
        <p className="muted" style={{ fontSize: 13, marginTop: 16, marginBottom: 0 }}>
          {reference}
        </p>
      ) : null}
    </section>
  );
}

export function ErrorPanel({ retryHref }: { retryHref: string }) {
  return (
    <div role="alert" className="empty" data-state="error">
      <h2 style={{ fontSize: 22 }}>We could not load this</h2>
      <p className="muted">Something went wrong on our side. Nothing has been changed. Try again in a moment.</p>
      <Link className="btn btn-primary" href={retryHref}>
        Try again
      </Link>
    </div>
  );
}

export function EmptyPanel({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty" data-state="empty">
      <h2 style={{ fontSize: 22 }}>{title}</h2>
      {children ? <p className="muted">{children}</p> : null}
      {action}
    </div>
  );
}

export function LoadingBlock() {
  return (
    <div className="stack" aria-busy="true" data-state="loading">
      <div className="grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="stat stack">
            <Skeleton width="40%" height={28} />
            <Skeleton width="60%" height={14} />
          </div>
        ))}
      </div>
      <div className="card-soft stack">
        <Skeleton width="30%" height={20} />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={28} />
        ))}
      </div>
    </div>
  );
}

/** The designed non-normal states, reachable with ?state= when NEXT_PUBLIC_DEMO_STATES=1. Null for 'normal'. */
export function demoView(state: DemoState, retryHref: string, emptyTitle = "Nothing to show yet"): ReactNode {
  if (state === "loading") return <LoadingBlock />;
  if (state === "error") return <ErrorPanel retryHref={retryHref} />;
  if (state === "empty") return <EmptyPanel title={emptyTitle} />;
  if (state === "offline") return <Notice title="You are offline.">Reconnect to see the latest school data.</Notice>;
  return null;
}

export function Stat({ n, label, note }: { n: ReactNode; label: string; note?: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat-n">{n}</span>
      <span className="stat-l">{label}</span>
      {note ? <div className="stat-l" style={{ fontSize: 13 }}>{note}</div> : null}
    </div>
  );
}

/** A labelled progress bar. value is 0..1 or null (no data). */
export function Meter({ label, value }: { label: string; value: number | null }) {
  const v = value === null ? 0 : Math.round(value * 100);
  return (
    <div className="meter-row">
      <span className="meter-label">{label}</span>
      <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-valuetext={pct(value)}>
        <span style={{ width: `${v}%` }} />
      </div>
      <span className="meter-value">{pct(value)}</span>
    </div>
  );
}

export function StatusChip({ tone, children }: { tone: "ok" | "quiet" | "off"; children: ReactNode }) {
  const style = tone === "ok" ? { background: "var(--kc-color-brand-soft-gold)" } : tone === "quiet" ? { background: "#fff", border: "1.5px solid var(--kc-color-text-primary)" } : { background: "var(--kc-color-bg-tray)", color: "var(--kc-color-text-secondary)" };
  return (
    <span className="chip" style={style}>
      {children}
    </span>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="no-print" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontWeight: 800 }}>
      ← {children}
    </Link>
  );
}

/** Admin-only pages shown to a teacher. */
export function NoAccessCard({ what }: { what: string }) {
  return (
    <StatusCard
      screen="school-no-access"
      title="You do not have access to this page"
      body={`${what} is for school admins. Teachers see their assigned classes, learner progress and teaching resources.`}
      reference="403 No access"
      actions={
        <Link className="btn btn-primary" href="/school">
          Back to overview
        </Link>
      }
    />
  );
}

/** The outcome of a setup action, carried back in ?msg= (done) or ?err= (refused or invalid). Text is length-capped. */
export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").slice(0, 200);
  const err = one(sp.err);
  const msg = one(sp.msg);
  if (err) return <Notice tone="error" title="Not saved.">{err}</Notice>;
  if (msg) return <Notice tone="success" title="Done.">{msg}</Notice>;
  return null;
}
