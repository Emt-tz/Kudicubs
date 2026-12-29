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
