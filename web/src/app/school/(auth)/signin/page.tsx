import type { Metadata } from "next";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "School sign-in" };

// Email one-time code. Never reveals whether an address belongs to a school.
export default function Page() {
  return (
    <div data-screen="school-signin">
      <SignInForm />
    </div>
  );
}
