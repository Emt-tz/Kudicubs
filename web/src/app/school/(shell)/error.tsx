"use client";

import Link from "next/link";
import { StatusCard } from "../_lib/ui";

export default function SchoolError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StatusCard
      screen="school-error"
      title="We could not load this"
      body="Something went wrong on our side. Nothing has been changed. Try again in a moment."
      reference={error.digest ? `Ref ${error.digest} · 503 Service unavailable` : "503 Service unavailable"}
      actions={
        <>
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Try again
          </button>
          <Link className="btn" href="/school">
            Back to overview
          </Link>
        </>
      }
    />
  );
}
