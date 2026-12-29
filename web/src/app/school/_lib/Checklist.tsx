import Link from "next/link";
import type { Stage } from "@/lib/school/checklist";

const BADGE = { done: "Done", next: "Next step", todo: "To do", ongoing: "Ongoing" } as const;

/** The six-stage pathway with completion indicators and a clear next action. */
export function Checklist({ stages }: { stages: Stage[] }) {
  const done = stages.filter((s) => s.state === "done").length;
  return (
    <div className="stack" data-screen="school-checklist">
      <p className="muted" style={{ marginBottom: 0 }}>
        {done} of 5 set-up stages complete
      </p>
      <ol className="stage-list">
        {stages.map((s) => (
          <li key={s.id} className="stage" data-state={s.state}>
            <span className="stage-n" aria-hidden="true">{s.state === "done" ? "✓" : s.step}</span>
            <div>
              <strong>{s.step}. {s.title}</strong> <span className={`chip ${s.state === "done" || s.state === "next" ? "" : "chip-outline"}`}>{BADGE[s.state]}</span>
              <div className="muted">{s.text}</div>
              <div style={{ fontSize: 14 }}>{s.detail}</div>
            </div>
            {s.state === "next" || s.state === "ongoing" ? (
              <Link className="btn btn-sm" href={s.href}>
                {s.state === "next" ? "Go" : "Open"}
              </Link>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
