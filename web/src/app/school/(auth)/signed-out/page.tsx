import Link from "next/link";
import type { Metadata } from "next";
import { StatusCard } from "../../_lib/ui";

export const metadata: Metadata = { title: "Signed out" };

export default function Page() {
  return (
    <StatusCard
      screen="school-signed-out"
      title="You are signed out"
      body="Thank you for using the KudiCubs School portal."
      actions={
        <Link className="btn btn-primary" href="/school/signin">
          Sign in again
        </Link>
      }
    />
  );
}
