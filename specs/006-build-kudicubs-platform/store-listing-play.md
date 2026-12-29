# KudiCubs | Google Play listing (ready to paste)

Not submitted. Written 2026-12-29 from the code on branch 006-build-kudicubs-platform (app/lib, pubspec.yaml, AndroidManifest.xml, build.gradle.kts) and the live privacy and terms pages. Nothing here was entered into Play Console. Anything not provable from the repo is marked **UNVERIFIED**.

Package name (applicationId): `com.kudicubs.kudicubs` (build.gradle.kts). Publisher: Anansesem Foundation (Ghana). Version in pubspec: 1.0.0+1 (the `beta` lane sets the build number from Play).

---

## 1. Main store listing

**App name (max 30):** `KudiCubs: Kids Money Games` (26 chars)
Alternative if you want it plain: `KudiCubs` (the iOS name). Play discourages keyword stuffing, so keep the subtitle idea out of the name.

**Short description (max 80):** `Fun money games where kids aged 4-15 learn to save, budget and earn.` (68 chars)

**Full description (max 4000, 2682 chars, iOS text plus a parent section):**

```
Play. Learn. Earn. Roar!

Welcome to KudiCubs, where learning about money becomes an exciting adventure! Made for children aged 4 to 15, with a grown-up area for parents.

KudiCubs is a gamified financial literacy and entrepreneurship app designed to help children develop smart money habits, build financial confidence, and discover their entrepreneurial potential through play.

From saving their first coins to managing budgets, completing exciting quests, and exploring business adventures, KudiCubs makes financial education fun, interactive, and rewarding.

EXPLORE THE KUDICUBS WORLD

SAVE: Build Smart Money Habits. Discover the power of saving! Set goals, explore spending choices, and learn why planning for tomorrow matters.

PLAY: Complete Exciting Quests. Embark on interactive adventures that introduce earning, saving, budgeting, and responsible money management through playful challenges.

EARN: Think Like an Entrepreneur. Explore business simulations, make decisions, manage resources, and discover how creativity and smart choices can turn ideas into opportunities.

GROW: Make Every Decision Count. Develop problem-solving, critical thinking, and financial decision-making skills through engaging, age-appropriate learning experiences.

GIVE BACK: Learn the Joy of Sharing. Discover how generosity, teamwork, and community-minded choices can make a positive difference.

WHY KUDICUBS?
- Fun, interactive financial literacy adventures
- Engaging games and money challenges
- Practical lessons on saving, spending, and budgeting
- Entrepreneurship and business-building experiences
- Age-appropriate learning activities
- Opportunities to develop confidence, creativity, and responsibility

BIG DREAMS START WITH SMALL STEPS

At KudiCubs, we believe financial confidence begins early. Our mission is to inspire a generation of financially smart, creative, and entrepreneurial young people who understand money, make thoughtful decisions, and feel empowered to shape their futures.

Because every little cub deserves the confidence to dream big!

KudiCubs: Play Smart. Dream Big. Roar Proud!

FOR PARENTS
- A parent sets up each child's profile: a nickname from a list, an avatar, an age band and a country. Children never type their own name or email.
- Parents sign in with an emailed one-time code and protect the Parent Dashboard with a 4-digit PIN.
- Follow your child's progress, and export or delete your family's data at any time from the Parent Dashboard.
- No ads. No chat. No in-app purchases. Coins are pretend money only, so no real money is ever used.

KudiCubs is powered by Anansesem Foundation (Ghana). Privacy policy: https://kudicubs.com/privacy
```

**Default language:** English (United Kingdom) or English (United States), Hakim's choice. The app copy and audio folder is en-GH, which Play does not offer. UNVERIFIED which English the client prefers.

---

## 2. App category and contact details

| Field | Value |
|---|---|
| App or game | **App** (it is a learning app with quests; if Play pushes you to "Game", choose Educational) |
| Category | **Education** |
| Tags (pick up to 5 from the list) | Education, Learning, Kids, Finance (if offered), Games for kids (only if shown) |
| Contact email | admin@anansesem.co |
| Website | https://kudicubs.com |
| Phone | optional; leave blank unless Anansesem wants one shown (UNVERIFIED) |
| Privacy policy URL | https://kudicubs.com/privacy |
| Developer account name | Must match the entity on the Play developer account. Expected: Anansesem Foundation (UNVERIFIED which account the app will sit under) |

---

## 3. Content rating (IARC questionnaire)

Play Console > Policy and programs > App content > Content ratings. Email for the certificate: admin@anansesem.co. Category to pick: **Reference, News, or Educational** (use "All Other App Types" if that is not offered).

Answers, based on the code (no user-generated content, no chat, no purchases, no location):

| Question | Answer |
|---|---|
| Violence (any depiction, cartoon or realistic) | No |
| Blood or gore | No |
| Sexuality or nudity | No |
| Profanity or crude humour | No |
| Reference to or depiction of drugs, alcohol, tobacco | No |
| Gambling or simulated gambling | No. Coins and XP are pretend currency with no cash value and no chance-based wagering. UNVERIFIED by a full play-through of every mission; Hakim should confirm no mission is a bet or lottery |
| Fear or horror themes | No |
| Users can interact or exchange content with each other | No (no chat, no profiles visible to other users) |
| Shares the user's current physical location with others | No |
| Allows purchases of digital goods | No |
| Unrestricted internet access or web browsing | No |
| Is the app a news app or does it contain user-generated content | No |

Expected result: IARC 3+ / PEGI 3 / ESRB Everyone. Take whatever the questionnaire returns.

---

## 4. Data safety form

Play Console > App content > Data safety. Verified in code: `supabase_flutter`, `shared_preferences`, `audioplayers`, `flutter_svg`, `go_router`, `flutter_riverpod`, `uuid`, `intl`. **No** analytics, advertising, crash-reporting (no Firebase, AdMob, Sentry, Crashlytics) packages in pubspec.yaml, and no `_client.from(...)` call writes anything other than the tables below. All data goes to the app's own Supabase backend, which is the publisher's own service provider, not a third party that uses it for its own purposes.

### 4.1 Top-level questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | Yes |
| Is all of the user data collected by your app encrypted in transit? | **Yes, provided the release build points at an https:// Supabase URL.** The code defaults to `http://127.0.0.1:56321` and only changes via `--dart-define=SUPABASE_URL` (Fastfile `kc_dart_defines`). UNVERIFIED which URL the store build uses. Confirm it is https before submitting. Note: the manifest sets `usesCleartextTraffic="true"` (see section 7) |
| Do you provide a way for users to request that their data is deleted? | **Yes** |
| Account creation methods | Email address and one-time code (OTP), parent only |
| Data deletion URL (web link) | Play wants a link. Use https://kudicubs.com/privacy (it states the delete route). UNVERIFIED: the site has no dedicated delete-account page; consider adding one before review |
| Independent security review (MASA) | No |
| Committed to Play Families Policy | Yes (section 5) |

### 4.2 Data types

"Shared" means transferred to a third party. Supabase processes data on the publisher's behalf, so it is **not** "shared" under Play's definition. Everything below is therefore "Collected, not shared". UNVERIFIED whether Anansesem has a data-processing agreement with Supabase; Play's processor exemption assumes one.

| Play data type | Actual data | Collected | Shared | Required or optional | Purpose | Code source |
|---|---|---|---|---|---|---|
| Personal info > Email address | Parent email | Yes | No | **Required** (parent area, cloud sync) | Account management, App functionality | `signInWithOtp`, `parents.email` |
| Personal info > Name | Child **nickname** chosen from a preset list, never typed by the child | Yes | No | Required | App functionality | `child_profiles.nickname` |
| Personal info > Other info | Child **age band** (4-6, 7-9, 10-12, 13-15, no date of birth), **country** (Ghana, Nigeria or UK, chosen by hand, not from location), **avatar** | Yes | No | Required | App functionality (right level and examples) | `child_profiles.age_band/region/avatar`, `parents.region` |
| App activity > App interactions | Missions started and finished, outcome, badges, coins, XP and wallet events | Yes | No | Required | App functionality | `mission_attempts`, `wallet_events`, `child_badges` |
| Device or other IDs > Device or other IDs | Random install id (UUID) and a coarse label ("Android phone"), mode (child or parent), last seen; plus the Supabase user id | Yes | No | Required | App functionality, Account management | `devices` table, `parent_data.dart` |
| Personal info > User IDs | Supabase user id | Yes | No | Required | Account management | auth |
| Security | Parent **PIN**, stored only as a bcrypt hash on the server | Yes (hash only) | No | Required for the parent area | Account management, Fraud prevention, security | `set_pin` RPC |
| Consent record | Timestamp the parent consented | Yes | No | Required for the parent area | Account management | `parents.consented_at`. No exact Play type. Covered by "App activity > Other actions" if you want to list it. UNVERIFIED which Play type is best |

Not collected (verified absent from code and manifest): precise or approximate location, contacts, photos or videos, audio recordings, microphone, camera, files, financial info or payment info, health, messages, web history, advertising ID, crash logs, diagnostics, performance data.

Per type, for each one ticked also answer:
- **Is this data processed ephemerally?** No.
- **Is data collection required or optional?** Required (the app cannot save progress without it).
- **Why is it collected?** As in the table.
- **Encrypted in transit:** Yes (see the https note above).
- **Users can request deletion:** Yes.

Local only (does not leave the device, not declared as collected): `shared_preferences` holds the device id, device mode, current child id and a queue of unsent progress events (`outbox.dart`).

### 4.3 Deletion route (copy for the form's free text)

"A parent can export or delete the whole family's data (parent, children, progress and devices) at any time in the app: Parent Dashboard > delete family (tick the box and type the confirmation word). Accounts with no sign-in or play for 12 months are deleted automatically, with emails 30 days and 7 days before. Requests can also be sent to admin@anansesem.co."

Verified in code: `delete_my_family()` and `export_my_family()` RPCs (repositories.dart) and the delete screens `app-22-parent-delete`. The 12-month auto-delete and the 30 and 7 day emails are stated on the privacy page but **UNVERIFIED in code** (a search of supabase/ for cron, retention or 12-month logic found nothing, so the job may not exist yet). Confirm the job exists before submitting, or the data safety answer is wrong.

---

## 5. Target audience and content (Families Policy)

Play Console > App content > Target audience and content.

| Question | Answer |
|---|---|
| Target age groups | **5 and under, 6-8, 9-12, 13-15**. (The app covers ages 4-15 in four bands. "5 and under" includes 4. Do not tick 16+.) |
| Does the app appeal to children (even if not the target)? | Yes, it is designed for children |
| Designed for children / Families program | Yes. Opt in to **Designed for Families** and **Teacher Approved** is optional (do not tick unless applying) |
| Contains ads? | **No.** Verified: no ad SDK in pubspec.yaml, no ad code in lib/ |
| In-app purchases | None. (Play listing "Contains in-app purchases": No) |
| Collects personal info from children | Yes, but only what a parent enters for the child: nickname from a list, avatar, age band, country. Children never type a name or an email |
| Account for children | No child login. A parent signs in, then adds a child profile |

### Families Policy declarations (confirm each in the Console)

- **No advertising or third-party tracking on children's profiles.** Verified in code (no ad or analytics SDKs).
- **Parental gate before leaving child mode.** Verified: grown-up gate (`gate_view.dart`: press-and-hold, then a maths question, with lock-out after wrong answers), then a 4-digit **parent PIN** with attempt counter and lock-out (`verify_pin`). Parent area is behind both.
- **No external links for kids.** UNVERIFIED: no `url_launcher` package in pubspec, so the app cannot open browser links. Hakim should still tap through once to confirm no link text is shown.
- **No location, contacts, photos, camera or microphone.** Verified from the manifest (INTERNET only).
- **No chat or social features.** Verified: no such tables or screens in the repository code.
- **Only Families-certified SDKs.** Dependencies are plain Flutter and Supabase client libraries. No Google Play Services SDK is declared. UNVERIFIED: transitive native libraries; check the merged manifest and the AAB in Play's pre-launch report.
- **COPPA (US):** parent supplies all child data and gives consent in the app (`consented_at`). Parent email is the contact for the parent. This is a stance, not legal advice. UNVERIFIED whether Anansesem has legal sign-off for COPPA.
- **GDPR-K / UK Children's Code:** parent consent, data minimisation (nickname from a list, age band instead of birth date), export and delete in-app, retention limit stated. The memory file records the consent wording as approved by the client on 2026-12-21. UNVERIFIED legal review for UK and EU parents.
- **Ghana Data Protection Act 2012 (Act 843):** publisher is Ghanaian. UNVERIFIED whether Anansesem is registered with the Data Protection Commission; Hakim or the client should confirm.
- **Privacy policy must cover children.** The page has a "Children's privacy" section, anchor https://kudicubs.com/privacy#children.

---

## 6. App access instructions

Play Console > App content > App access. Choose **"All or some functionality in my app is restricted"** and add instructions.

Text to paste (fill the placeholder first):

```
KudiCubs has a child area and a parent area.

CHILD AREA: no login. Open the app, tap through the welcome screens, choose an age band, pick an avatar and play the missions.

PARENT AREA: signing in uses a one-time code that is EMAILED to the parent's email address (no password). Then the parent sets a 4-digit PIN and gives consent. After that, the grown-up gate (press and hold, then a maths question) leads to the PIN screen and the Parent Dashboard.

REVIEWER ACCESS: [PLACEHOLDER: HAKIM CHOOSES ONE OPTION BELOW AND DELETES THE OTHERS]
  Option A. A reviewer mailbox we control (for example kudicubs-review@<domain>). Sign in with that address; the code arrives in that mailbox. Credentials for the mailbox: [FILL IN, not in the repo].
  Option B. A fixed demo account with a pre-set code. Requires a Supabase test-OTP setting for this address. [FILL IN address, fixed code and PIN]. UNVERIFIED that the production Supabase project has fixed-OTP configured for this.
  Option C. Reviewers use their own email and receive the real code. Works only if the sending domain delivers reliably to Google reviewers. Say so here. [FILL IN]

The code expires after a short time; if it expires, request a new one on the same screen.
Contact for review questions: admin@anansesem.co
```

Same placeholder idea already exists for iOS in `app/fastlane/metadata/review_information/notes.txt`. Use the same chosen option so both stores match.
Note: Play also asks whether the app needs special access beyond login (location, special hardware). Answer: no.

---

## 7. Permissions declared in the manifest

From `app/android/app/src/main/AndroidManifest.xml` (main):

| Permission | Why | Play Console impact |
|---|---|---|
| `android.permission.INTERNET` | Sign-in code, syncing child profiles and progress with the backend | Normal permission, no declaration form |

No others in the main manifest. The `debug` and `profile` manifests add INTERNET only for development. **UNVERIFIED:** the merged release manifest (plugins can add permissions). After the first `bundle`, run `bundletool dump manifest` on the AAB, or look at Play Console > App bundle explorer, and confirm that INTERNET is still the only entry. `audioplayers` plays bundled audio only, and normally adds no permission.

Other manifest points to know:
- `android:usesCleartextTraffic="true"` is set on `<application>`. That allows plain http, which exists for the local dev backend. For a children's app with account emails this should be **false** in release. It does not block upload, but it conflicts with a clean "encrypted in transit" answer and can draw a pre-launch warning. Recommend removing it from the main manifest (keep it in `src/debug`). This is a code change, so it was NOT made here. Decision for Hakim.
- Application label is `kudicubs` (lower case) in the manifest. The Play listing name will show the title from section 1, but the on-device launcher label stays `kudicubs`. UNVERIFIED whether the client wants "KudiCubs" there.
- `minSdk` and `targetSdk` come from the Flutter SDK defaults (`flutter.minSdkVersion`, `flutter.targetSdkVersion`). Play requires targetSdk to meet the current-year requirement. UNVERIFIED value for the installed Flutter; check the Play Console pre-launch or `flutter build appbundle` output.
- Release signing uses `android/key.properties` (upload key). Without it the release falls back to the **debug** key and Play will reject the upload. UNVERIFIED that `key.properties` exists on the build machine.

---

## 8. Graphic assets

| Asset | Play requirement | In the repo now? |
|---|---|---|
| App icon | 512 x 512 PNG, 32-bit, up to 1 MB | **No.** Only `app/assets/brand/app-icon-192.png` (192 x 192) and `app/assets/brand/app-icon.svg`. Export 512 x 512 from `app-icon.svg` (vector, so it scales cleanly). Play applies its own rounded mask, so keep important art inside the centre |
| Feature graphic | 1024 x 500 PNG or JPEG, no alpha | **No.** Needs making. Brand assets to build from: `app/assets/brand/logo-on-brown.svg`, `logo-on-yellow.svg`, `logo-on-white.svg`, `kudi-*.webp` mascot poses. Use the palette from the client (memory: kudicubs-brand-colours) |
| Phone screenshots | 2 to 8, PNG or JPEG, each side 320 to 3840 px, long side no more than 2x the short side | **Not usable as-is.** There are 5 iPhone shots (1320 x 2868, ratio 2.17) in `app/fastlane/screenshots/en-US/`: `iPhone-6.9-01-welcome.png`, `-02-play`, `-03-earn`, `-04-roar`, `-05-age`. 2868/1320 exceeds 2:1, so Play may reject them. Crop or re-capture at 1080 x 1920 or 1080 x 2160 (an Android emulator capture is simplest). Also note they are iOS-framed; check that they show no iOS status bar |
| 7-inch and 10-inch tablet screenshots | Optional; needed to be featured on tablets | No. Skip for the first release (UNVERIFIED that the app has a tablet layout) |
| Promo video (YouTube) | Optional | No. Skip |

---

## 9. Checklist: Play Console steps in order

1. Confirm the developer account type and verification status. Organisation accounts are exempt from the closed-testing rule; **personal accounts created after Nov 2023 must run a closed test with 12 or more testers for 14 days before production.** UNVERIFIED which type applies.
2. Create app: name from section 1, default language, App, Free, accept declarations.
3. Fix before first upload (code or config, not done here): https backend URL in the release build; `key.properties` upload key present; decide on `usesCleartextTraffic`.
4. Set up the app > **App access** (section 6, after filling the placeholder).
5. **Ads:** No.
6. **Content rating** (section 3).
7. **Target audience and content** (section 5), including the Families declarations.
8. **Data safety** (section 4).
9. **Privacy policy URL:** https://kudicubs.com/privacy.
10. Government apps: No. Financial features: declare **none** (it teaches about money but offers no real financial service; coins are pretend). News app: No. Health: No. Advertising ID: **No** (nothing in the app uses it).
11. Store settings: category Education, contact details (section 2).
12. Main store listing: name, short and full description, then upload icon, feature graphic and screenshots (section 8).
13. Build and upload with fastlane, never by hand: `bump`, then `beta` (builds the AAB and puts it on the **internal** track). Use the fastlane-deploy skill. First upload of the very first AAB may have to be done by hand in the Console if the Play API says the app does not exist yet; UNVERIFIED, tell Hakim if `upload_to_play_store` fails on this.
14. Opt in to Play App Signing when asked (the repo's key is the upload key).
15. Internal testing: add Hakim's testers, install, and check the sign-in code email arrives and the app talks to the production backend.
16. Review the **Pre-launch report** and the Policy status page for Families warnings.
17. Run any required closed test (step 1), then `release` lane to promote internal to production, and **Send for review**.
18. After approval: check the live listing, privacy link and data safety label match the app.

---

## 10. UNVERIFIED summary

1. Release backend URL is https (code defaults to local http).
2. The 12-month auto-delete job and the 30 and 7 day reminder emails (stated on the privacy page, not found in code).
3. Merged release manifest has only INTERNET.
4. targetSdk and minSdk values from the Flutter SDK; `key.properties` presence.
5. Reviewer access option (placeholder) and fixed-OTP availability.
6. Whether a mission looks like gambling for the IARC answer; no external links shown to kids.
7. Developer account type (closed-test requirement), account name, and Supabase processor agreement.
8. Legal stance for COPPA, GDPR-K and the Ghana DPA; deletion web page; which English locale.
9. Best Play data type for nickname and the consent timestamp.
