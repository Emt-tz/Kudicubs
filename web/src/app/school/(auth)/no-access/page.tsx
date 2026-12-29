import Link from "next/link";
import type { Metadata } from "next";
import { signOutSchool } from "@/lib/school/actions";
import { createClient } from "@/lib/supabase/server";
import { StatusCard } from "../../_lib/ui";

export const metadata: Metadata = { title: "No access (403)" };

// Signed in, but not a member of any school. No learner data is requested on this page.
export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <StatusCard
      screen="school-no-access"
      title="You do not have access to this page"
      body="The School portal is for school admins and teachers. If you should have access, ask your school admin or KudiCubs to add your school email."
      reference="403 No access"
      actions={
        <>
          {data.user ? (
            <form action={signOutSchool}>
              <button type="submit" className="btn btn-primary">
                Sign out
              </button>
            </form>
          ) : (
            <Link className="btn btn-primary" href="/school/signin">
              School sign-in
            </Link>
          )}
          <Link className="btn" href="/">
            Go to the website
          </Link>
        </>
      }
    />
  );
}
