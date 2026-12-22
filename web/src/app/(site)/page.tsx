import type { Metadata } from "next";
import Link from "next/link";
import { Kudi } from "./_components/Kudi";

export const metadata: Metadata = {
  title: "Play. Earn. Roar!",
  description:
    "KudiCubs is a play-and-learn app that teaches children aged 4 to 15 how money works. Short missions with Kudi the Cub, and pretend coins only.",
};

const PLAY = [
  { title: "Lost Coins", body: "Help Kudi find what was lost and learn what coins are for." },
  { title: "Market Day", body: "Run a little stall and see what happens when you buy and sell." },
  { title: "Birthday Party", body: "Plan a party with a small budget and make the choices count." },
];

const EARN = [
  { title: "Earn it", body: "Good work and good ideas earn pretend coins.", tone: "peach" },
  { title: "Save it", body: "Watch a jar fill up and learn to wait for what matters.", tone: "cream" },
  { title: "Spend smart", body: "Needs, wants and choosing well between them.", tone: "sky" },
  { title: "Share it", body: "Giving and helping are part of a money plan too.", tone: "blush" },
] as const;

const BANDS = [
  { tag: "4 to 6", title: "Money & Choices" },
  { tag: "7 to 9", title: "Build & Grow" },
  { tag: "10 to 12", title: "Founder Mode" },
  { tag: "13 to 15", title: "Side Hustle" },
];

// Canvas: web-01-home. Layout follows the landing page guide from Jefferson Agbai.
export default function HomePage() {
  return (
    <div data-screen="web-01-home">
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-copy">
            <span className="lp-pill">Play. Learn. Grow</span>
            <h1>Play, learn and grow your money skills.</h1>
            <p style={{ fontWeight: 800, fontSize: 20, margin: "0 0 20px" }}>For families and schools.</p>
            <div className="lp-hero-actions">
              <Link className="lp-btn lp-btn-yellow" href="/family/signin">
                Join the pride
              </Link>
              <Link className="lp-btn lp-btn-cream" href="/get-the-app">
                Let&apos;s Go
              </Link>
              <Link className="lp-btn lp-btn-cream" href="/schools">
                For schools
              </Link>
            </div>
          </div>
          <div className="lp-hero-art">
            <div className="lp-disc">
              <Kudi pose="wave" alt="Kudi the Cub holding a gold K coin" width={300} priority />
            </div>
            <p className="lp-bubble">Your money journey begins here!</p>
          </div>
        </div>
      </section>

      <section className="lp-section lp-cream" aria-labelledby="play">
        <h2 id="play">Play</h2>
        <p className="lp-sub">
          Short, fun missions with Kudi the Cub.
          <br />
          No reading needed.
        </p>
        <div className="lp-grid lp-grid-3">
          {PLAY.map((p) => (
            <div className="lp-play" key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-section" aria-labelledby="earn">
        <h2 id="earn">Earn</h2>
        <p className="lp-sub">Win pretend coins, XP and badges for every choice you make.</p>
        <div className="lp-grid lp-grid-4">
          {EARN.map((e) => (
            <div className={`lp-earn lp-tone-${e.tone}`} key={e.title}>
              <h3>{e.title}</h3>
              <p>{e.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-roar lp-cream" aria-labelledby="roar">
        <div className="lp-roar-inner">
          <div>
            <h2 id="roar">
              <span className="lp-r">R</span>oar!
            </h2>
            <p className="lp-roar-lead">Grow your money skills, share with friends and join the Pride.</p>
            <ul className="lp-bands">
              {BANDS.map((b) => (
                <li key={b.tag}>
                  <span className="lp-coin" aria-hidden="true" />
                  <span>
                    <strong>{b.tag}</strong> · {b.title}
                  </span>
                </li>
              ))}
            </ul>
            <p className="lp-note">
              No real money, no ads and no chatting with strangers. <Link href="/safety">How we keep children safe</Link>
            </p>
          </div>
          <div className="lp-roar-art">
            <Kudi pose="fist" alt="Kudi the Cub with a raised fist" width={320} />
          </div>
        </div>
      </section>
    </div>
  );
}
