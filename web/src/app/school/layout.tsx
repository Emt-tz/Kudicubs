import "./_lib/school.css";

// School portal root: only loads the portal's extra styles. Auth lives in the (auth) and (shell) groups.
export default function SchoolRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
