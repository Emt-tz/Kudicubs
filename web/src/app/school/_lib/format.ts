export const BAND_LABEL: Record<string, string> = { b4_6: "4–6", b7_9: "7–9", b10_12: "10–12", b13_15: "13–15" };
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SP = Record<string, string | string[] | undefined>;
export const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] : v) ?? "";

/** A class id from the query string, or null if absent or malformed. */
export const classParam = (v: string | string[] | undefined): string | null => {
  const s = first(v);
  return UUID_RE.test(s) ? s : null;
};

const startOfDay = (ms: number): number => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Today / Yesterday / N days ago / N weeks ago / a date. */
export function relativeDay(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "No activity yet";
  const then = new Date(iso);
  const days = Math.floor((startOfDay(now) - startOfDay(then.getTime())) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "1 week ago";
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export const shortDate = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

/** Placeholder name for a learner whose guardian consent is not recorded (the database withholds the nickname). */
export const maskedName = (childId: string): string => `Learner ${childId.slice(0, 4)}`;
