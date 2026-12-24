import type { Metadata } from "next";
import Link from "next/link";
import { Kudi } from "../_components/Kudi";

export const metadata: Metadata = {
  title: "For schools",
  description: "How KudiCubs helps schools: classes joined with a code, progress by money skill, parent consent and no family details shared.",
};

const BENEFITS = [
  {
    title: "Money skills, taught through play",
    body: "Short missions for ages 4 to 15 that build everyday money habits: saving, choosing, budgeting and earning. No reading is needed for the youngest.",
  },
  {
    title: "See progress by skill",
    body: "Teachers and school admins see how a class is doing in each money skill, not just a score, so they know where to help.",
  },
  {
    title: "Simple class set-up",
    body: "Each class has its own code. A parent adds their child with that code, so the school never has to search for families or collect their details.",
  },
  {
    title: "Teachers see only their own classes",
    body: "Admins see the whole school. Teachers see the classes they teach. Staff can be added or removed at any time.",
  },
  {
    title: "Parent consent first",
    body: "A child joins a class only when a parent or guardian agrees. The school sees a nickname, age band and learning activity, and never a parent's email or family details.",
  },
  {
    title: "Safe for children",
    body: "No ads, no chat with strangers and no real money. Coins are pretend.",
  },
];

const STEPS = [
  { title: "Get in touch", body: "Tell us about your school through the contact page." },
  { title: "We set up your school", body: "We create your school and invite your school admin by email." },
  { title: "Add teachers and classes", body: "The admin invites teachers and creates classes. Each class gets its own code." },
  { title: "Parents join their child", body: "Parents use the class code and give consent. Children then show up in the class." },
];

export default function SchoolsPage() {
  return (
    <div className="ws-wrap" data-screen="web-schools">
      <div className="ws-hero-row">
        <div className="ws-grow">
          <h1 className="ws-h1">KudiCubs for schools</h1>
          <p className="ws-lead" style={{ maxWidth: "60ch" }}>
            Help every child build good money habits, and give teachers a clear picture of how their class is learning.
          </p>
        </div>
        <Kudi pose="thumbs-up" alt="Kudi with a thumbs up" width={200} />
      </div>
      <div className="ws-grid ws-grid-safety">
        {BENEFITS.map((b) => (
          <article className="ws-card" key={b.title} style={{ padding: 22 }}>
            <h2 style={{ fontSize: 24 }}>{b.title}</h2>
            <p>{b.body}</p>
          </article>
        ))}
      </div>
      <h2 style={{ marginTop: 40, fontSize: 30 }}>How a school joins KudiCubs</h2>
      <ol className="ws-grid ws-grid-safety" style={{ listStyle: "none", padding: 0 }}>
        {STEPS.map((st, i) => (
          <li className="ws-card" key={st.title} style={{ padding: 22 }}>
            <h3 style={{ fontSize: 22 }}>
              {i + 1}. {st.title}
            </h3>
            <p>{st.body}</p>
          </li>
        ))}
      </ol>
      <div className="ws-actions">
        <Link className="btn btn-primary ws-cta" href="/contact">
          Talk to us about your school
        </Link>
        <Link className="btn ws-cta" href="/school">
          School sign-in
        </Link>
      </div>
    </div>
  );
}
