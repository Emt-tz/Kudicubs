import { notFound } from "next/navigation";

// Any unknown /school/... path renders the portal's own not-found page inside the shell.
export default function Page() {
  notFound();
}
