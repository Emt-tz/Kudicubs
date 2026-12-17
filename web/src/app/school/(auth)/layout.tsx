import { AuthFrame } from "@/components/AuthFrame";

// Public School portal pages (sign-in, no access, signed out): centred, no sidebar.
export default function SchoolAuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
