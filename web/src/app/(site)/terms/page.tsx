import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "../_components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using KudiCubs: parents and children, pretend coins, your account and changes to these terms.",
};

const SECTIONS: LegalSection[] = [
  {
    id: "using",
    title: "Using KudiCubs",
    body: (
      <>
        <p>
          KudiCubs is a learning game about money for children aged 4 to 15. By setting up a family account or using the app you agree to
          these terms. If you do not agree, please do not use KudiCubs.
        </p>
        <p style={{ marginTop: 12 }}>KudiCubs is powered by Anansesem Foundation.</p>
        <p style={{ marginTop: 12 }}>KudiCubs is for learning and play. It is not financial advice and it does not handle real money.</p>
      </>
    ),
  },
  {
    id: "parents",
    title: "Parents and children",
    body: (
      <>
        <p>
          A parent or carer sets up the family, chooses each child&apos;s age band and keeps the parent PIN private. Children do not create
          accounts of their own.
        </p>
        <p style={{ marginTop: 12 }}>
          You are responsible for what happens under your family account, and for keeping your email access and parent PIN safe. Please tell us
          if you think someone else has used your account.
        </p>
      </>
    ),
  },
  {
    id: "schools",
    title: "Schools",
    body: (
      <p>
        A school can ask families to join a class with a class code. A child is added to a class only when a parent or guardian agrees. The
        school then sees the child&apos;s nickname, age band and learning activity, and never the parent&apos;s email or family details. Schools
        agree to use this information only to support the children&apos;s learning.
      </p>
    ),
  },
  {
    id: "coins",
    title: "Pretend coins",
    body: (
      <p>
        Coins, XP and badges are part of the game. They have no real-world value and cannot be exchanged for money. The currencies shown
        (GH₵, ₦ and £) are fictional game money, and no real payment is ever taken.
      </p>
    ),
  },
  {
    id: "use",
    title: "Fair use",
    body: (
      <p>
        Please do not misuse KudiCubs: do not try to break into other accounts, interfere with the service, copy or resell its content, or use
        it in a way that could harm children or other users.
      </p>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <p>
        You can export or delete your family&apos;s data at any time from the Parent Dashboard. An account with no sign-in or play for 12
        months is deleted automatically, and we email you before that happens.
      </p>
    ),
  },
  {
    id: "service",
    title: "The service",
    body: (
      <p>
        We work to keep KudiCubs available and accurate, but we cannot promise it will always run without interruption or errors. We may
        update or change features over time.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: <p>We will tell parents by email before important changes take effect.</p>,
  },
  {
    id: "law",
    title: "Governing law",
    body: <p>These terms are governed by the laws of Ghana.</p>,
  },
];

// Canvas: wb-13-terms
export default function TermsPage() {
  return <LegalPage screen="wb-13-terms" title="Terms of use" kind="terms" sections={SECTIONS} />;
}
