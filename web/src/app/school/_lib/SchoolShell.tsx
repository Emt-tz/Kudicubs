import Image from "next/image";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { NavLink } from "@/components/NavLink";
import { IconActivity, IconCalendar, IconChild, IconContent, IconFamilies, IconOverview, IconSettings, IconSkills } from "@/components/icons";
import { initials } from "@/components/Shell";
import { signOutSchool } from "@/lib/school/actions";
import type { SchoolSession } from "@/lib/school/session";

const NAV = [
  { href: "/school", label: "Overview", icon: <IconOverview />, exact: true, group: "" },
  { href: "/school/learners", label: "Learners", icon: <IconChild />, group: "People" },
  { href: "/school/classes", label: "Classes", icon: <IconFamilies />, group: "People" },
  { href: "/school/progress", label: "Learning Progress", icon: <IconSkills />, group: "Learning" },
  { href: "/school/activities", label: "Game Activities", icon: <IconActivity />, group: "Learning" },
  { href: "/school/resources", label: "Teacher Resources", icon: <IconContent />, group: "Learning" },
  { href: "/school/reports", label: "Reports", icon: <IconCalendar />, group: "Learning" },
  { href: "/school/settings", label: "School Settings", icon: <IconSettings />, group: "Manage", adminOnly: true },
  { href: "/school/schools", label: "Schools", icon: <IconFamilies />, group: "Manage", platformOnly: true },
] as const;

const ROLE_LABEL = { admin: "School admin", teacher: "Teacher" } as const;

/** School portal shell: same frame and styles as the Team Console, school navigation, role shown in the top bar. */
export function SchoolShell({ session, children }: { session: SchoolSession; children: ReactNode }) {
  const items = NAV.filter((n) => (!("adminOnly" in n) || session.role === "admin") && (!("platformOnly" in n) || session.isPlatform));
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="app-sidebar" aria-label="School portal">
        <Link href="/school" className="brand" aria-label="KudiCubs">
          <Image src="/brand/logo-on-brown.svg" alt="KudiCubs" width={150} height={42} unoptimized priority />
        </Link>
        <nav aria-label="Sections" style={{ display: "contents" }}>
          <div className="nav-heading">{session.schoolName}</div>
          {items.map((n, i) => (
            <Fragment key={n.href}>
              {n.group && n.group !== items[i - 1]?.group ? <div className="nav-heading">{n.group}</div> : null}
              <NavLink href={n.href} className="nav-link" exact={"exact" in n ? n.exact : false}>
                {n.icon}
                {n.label}
              </NavLink>
            </Fragment>
          ))}
        </nav>
        <div className="nav-spacer" />
        <div className="user-chip">
          <div className="avatar" aria-hidden="true">
            {initials(session.email)}
          </div>
          <div className="who">
            <strong title={session.email}>{session.displayName ?? ROLE_LABEL[session.role]}</strong>
            <span className="sr-only">Signed in as {session.email}</span>
            <form action={signOutSchool}>
              <button type="submit" className="link-button">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="app-body">
        <header className="app-topbar">
          <Breadcrumb root="School portal" items={items.map((n) => ({ href: n.href, label: n.label }))} />
          <div className="grow" />
          <span className="pill">Role: {session.isPlatform ? "KudiCubs admin" : ROLE_LABEL[session.role]}</span>
          <div className="avatar avatar-dark" aria-hidden="true" title={session.email}>
            {initials(session.email)}
          </div>
        </header>
        <main id="main" className="app-main">
          <div className="print-only" aria-hidden="true">
            <strong>KudiCubs School Dashboard</strong> · {session.schoolName} · {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
