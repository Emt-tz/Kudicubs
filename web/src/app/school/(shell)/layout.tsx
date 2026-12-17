import { requireSchoolStaff } from "@/lib/school/session";
import { SchoolShell } from "../_lib/SchoolShell";

// Signed-in School portal. requireSchoolStaff() sends signed-out users to sign-in and non-members to no-access.
export default async function SchoolLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSchoolStaff();
  return <SchoolShell session={session}>{children}</SchoolShell>;
}
