import { recordConsent } from "@/lib/school/actions";

/** School admin: record that the guardian agreed to share progress with the school. */
export function ConsentButton({ schoolId, childId, back }: { schoolId: string; childId: string; back: string }) {
  return (
    <form action={recordConsent} style={{ display: "inline" }}>
      <input type="hidden" name="school" value={schoolId} />
      <input type="hidden" name="child" value={childId} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" className="link-button" style={{ marginLeft: 8, color: "var(--kc-color-text-primary)", textDecoration: "underline" }}>Record consent</button>
    </form>
  );
}
