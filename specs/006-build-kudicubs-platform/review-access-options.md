# Reviewer access to the parent area (App Store and Google Play)

**Problem.** Parents sign in with a 6-digit code emailed to them (codes last 1 hour). Apple and Google reviewers have no way to read that email, so they cannot reach the parent area. Apple guideline 2.1 expects working demo access or a demo video for anything behind a login. Children's side needs no sign-in, so the child missions can be reviewed as they are.

**Cause of the iOS submit failure ("No data").** Separate from this: the submission has no App Review contact details, so App Store Connect has no review record for fastlane to read. The `release` lane now sends contact details and the review notes (see `app/fastlane/Fastfile` and `app/fastlane/metadata/review_information/notes.txt`).

## Options for Hakim to choose

| | Option | What it takes | Risk |
|---|---|---|---|
| A (recommended) | A review-only parent account with a password. A small "Use a password instead" path on the sign-in screen; only accounts that were given a password can use it. Credentials go in the App Review fields. | App change + new build, one new parent account on the live backend with a password set by Hakim, nothing else changes. Needs Hakim's approval for the account. | Adds a password sign-in path. Keep it limited to the review account and remove or keep it hidden later. Reviewer sees only demo data. |
| B | Demo video only. A 2 to 3 minute screen recording of the parent area (sign-in, PIN, dashboard, consent), attached in App Store Connect and described in Play "App access". | Record on a device with a test account. | Reviewer may still reject for no access (more likely at Apple than at Google). No code change, nothing new on the backend. |
| C | Hakim relays the code live. The review email address is an inbox Hakim controls and he answers the reviewer's request. | A mailbox for the review account, Hakim available during review. | Fragile: review can happen at any hour and codes expire after 1 hour. Not recommended alone. |

**Recommendation:** A, with B as a backup attachment. Both need the review notes line in `notes.txt` filled in (it currently holds a PLACEHOLDER and the `release` lane refuses to run while it does).

**Nothing in this file has been done on the live backend.** No account has been created.

## Option A: chosen by Hakim. What was built and what is left

**Built (in the app, tested locally, not released):** on the returning-parent sign-in screen there is now a small "Use a password instead" link. It shows a password field and signs in with `signInWithPassword`. Only accounts that were given a password can use it; nobody gets one by default, and the sign-up screen never shows it. 145 app tests pass, including new ones for this path.

**Not done (needs Hakim, because it touches the live backend and the release):**
1. Pick a mailbox you control for the review parent (not a personal one). In the new build, sign up as a normal parent (emailed code, PIN, region, a child) so the account has real demo data and consent. This is the one new account on the live backend.
2. On the server run `scripts/set-review-password.sh <that email>`. It asks for the password twice, never prints it. Use 12+ characters.
3. Put the email and password in the App Review sign-in fields (the `release` lane reads `REVIEW_DEMO_USER` and `REVIEW_DEMO_PASSWORD` from `app/fastlane/.env.kudicubs`) and in Play "App access".
4. Replace the PLACEHOLDER line in `app/fastlane/metadata/review_information/notes.txt` with: "Parent area: on the sign-in screen tap 'Use a password instead' and use the demo account in the sign-in fields above."
5. Build a `beta` first and check the password sign-in on a real phone before `release`.

The old behaviour is unchanged for everyone else: parents still sign in with the emailed code.
