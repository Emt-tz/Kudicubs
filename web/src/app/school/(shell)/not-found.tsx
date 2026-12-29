import Link from "next/link";
import { StatusCard } from "../_lib/ui";

export default function NotFound() {
  return (
    <StatusCard
      screen="school-not-found"
      title="We could not find that"
      body="It may not exist, or it may belong to a class you are not assigned to."
      actions={
        <Link className="btn btn-primary" href="/school">
          Back to overview
        </Link>
      }
    />
  );
}
