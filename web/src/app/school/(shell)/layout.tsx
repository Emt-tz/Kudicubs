import { requireSchoolMember } from "@/lib/school/session";
import { SchoolShell } from "../_lib/SchoolShell";

// Signed-in School portal. requireSchoolMember() sends signed-out users to sign-in and non-members to no-access.
export default async function SchoolLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSchoolMember();
  return <SchoolShell session={session}>{children}</SchoolShell>;
}
