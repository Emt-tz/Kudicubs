import type { Metadata } from "next";
import Link from "next/link";
import { Kudi } from "../_components/Kudi";

export const metadata: Metadata = {
  title: "About KudiCubs",
  description:
    "KudiCubs is a gamified financial literacy and entrepreneurship learning platform helping children aged 4–15 learn money management, saving, budgeting, investing, and business skills through interactive games and real-world simulations.",
};

const SKILLS = [
  { title: "Master Money", body: "Understand earning, spending, saving, and budgeting." },
  { title: "Think Like Entrepreneurs", body: "Turn creative ideas into exciting business ventures." },
  { title: "Build Virtual Businesses", body: "Create products, attract customers, manage costs, and grow profits." },
  { title: "Explore Investing", body: "Discover how investments work and understand risk and reward." },
  { title: "Develop Life Skills", body: "Strengthen problem-solving, creativity, leadership, and decision-making." },
  { title: "Learn Through Challenges", body: "Earn rewards, unlock new adventures, and grow their confidence." },
];

export default function AboutPage() {
  return (
    <div className="ws-wrap" data-screen="web-about">
      <div className="ws-hero-row">
        <div className="ws-grow">
          <h1 className="ws-h1">About KudiCubs</h1>
          <p className="ws-lead" style={{ maxWidth: "60ch" }}>
            Where kids play, learn, and grow into future entrepreneurs.
          </p>
        </div>
        <Kudi pose="thumbs-up" alt="Kudi with a thumbs up" width={200} />
      </div>

      <div style={{ maxWidth: "70ch" }}>
        <p>
          KudiCubs is a gamified financial literacy and entrepreneurship learning platform designed to help children and teenagers aged
          4–15 develop essential money skills, entrepreneurial thinking, and financial confidence through play.
        </p>
        <p style={{ marginTop: 12 }}>
          We believe children shouldn&apos;t have to wait until adulthood to understand money, make smart financial decisions, or discover their
          entrepreneurial potential.
        </p>
        <p style={{ marginTop: 12 }}>
          At KudiCubs, we transform complex financial concepts into exciting, age-appropriate games, interactive stories, and real-world
          business simulations that make learning practical, engaging, and fun.
        </p>
        <p style={{ marginTop: 12 }}>
          From saving their first virtual coins to launching businesses, managing budgets, making investment decisions, and competing in
          entrepreneurial challenges, children learn by doing, experimenting, and discovering the consequences of their choices.
        </p>
        <h2 style={{ fontSize: 26, marginTop: 28 }}>Our mission</h2>
        <p style={{ marginTop: 8 }}>
          Raise a generation of financially confident, creative, and entrepreneurial young people who are prepared to thrive in the real
          world.
        </p>
        <h2 style={{ fontSize: 26, marginTop: 28 }}>Learning that feels like play</h2>
        <p style={{ marginTop: 8 }}>
          Traditional education often introduces financial literacy too late, leaving young people unprepared for everyday money decisions.
          KudiCubs takes a different approach. Instead of lectures and memorization, we immerse young learners in playful experiences where
          every decision becomes an opportunity to learn.
        </p>
        <p style={{ marginTop: 12 }}>Through interactive challenges, children can:</p>
      </div>

      <div className="ws-grid ws-grid-safety" style={{ marginTop: 16 }}>
        {SKILLS.map((s) => (
          <article className="ws-card" key={s.title} style={{ padding: 22 }}>
            <h3 style={{ fontSize: 22 }}>{s.title}</h3>
            <p>{s.body}</p>
          </article>
        ))}
      </div>

      <p style={{ maxWidth: "70ch", marginTop: 24, fontWeight: 800 }}>
        Our philosophy is simple: when children learn through play, financial education becomes an adventure, not a chore.
      </p>
      <p style={{ marginTop: 16 }}>
        KudiCubs is powered by Anansesem Foundation.{" "}
        <Link href="/contact" style={{ fontWeight: 800 }}>
          Contact us
        </Link>
        .
      </p>
    </div>
  );
}
