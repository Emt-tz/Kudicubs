# Plan: interactive landing page and Google sign-in

Status: proposal, nothing built. Raised by Jefferson (Anansesem Foundation) on Dec 28. Date of this note: 2026-12-29.

## 0. What the app really does today (checked in `app/lib/`)

- Ages 4-6: "The Lost Coins". Find 8 hidden coins at the market (5 coins each, pot of 40), then choose to save or spend (a treat costs 15). First play gives 30 coins, 40 XP and the Hard Worker badge; a replay gives 5 XP.
- Ages 7-9: Birthday Party (a budget and choices). Ages 10-12: Clothing Brand. Ages 13-15: Side Hustle (first sale). All use pretend coins in GH₵, ₦ or £.
- Wallet, progress and badges screens, a home screen with a daily mission, a grown-up gate and PIN, and a parent area (children, settings, delete account).
- Sign-in today: parent email plus a 6-digit emailed code (`signInWithOtp` / `verifyOTP`, in `app/lib/core/data/repositories.dart` and `web/src/lib/auth/actions.ts`).
- Copy gap to fix: the home page "Play" card says "Market Day: run a little stall". The app has no stall mission (the 4-6 mission is set at a market, and 13-15 is a first sale). Reword it or drop it before adding any interaction around it.

## 1. Interactive landing page

Goal: the page feels alive and lets a visitor try a tiny taste of the game. It must stay original: Kudi, our palette (Mane Brown #3E2312, Sunshine Yellow #FBCE16, Adventure Orange #F68C1F, cream tones), our section structure (Play / Earn / Roar). Nothing taken from saveups.app: no layout, copy or assets, and no copying of its look and feel by recreation.

| # | Idea | Goes in | What it does (and does not claim) |
|---|------|---------|-----------------------------------|
| 1 | **Find Kudi's coins** | Hero (`lp-hero`, beside Kudi) | 3 to 5 coins are tucked around the hero art. Tapping or pressing Enter on one makes it drop into a small counter ("3 of 5 found"). It echoes the real Lost Coins mission and says "A taste of The Lost Coins". The coins are pretend. |
| 2 | **Save or spend jar** | "Earn" section | One jar and two buttons, "Save it" and "Spend it". Save: the jar fills and a line shows what waiting can do. Spend: a coin goes to a small treat. It uses the real mission numbers (pot 40, treat 15) and says "In the app, you choose too." It never says savings earn interest, because the app has none. |
| 3 | **Age-band picker** | "Roar" section (`lp-bands`) | The four bands become a selector. Each shows the real mission for that band (Lost Coins, Birthday Party, Clothing Brand, Side Hustle) with one sentence. Arrow keys move between bands. |
| 4 | **Scroll reveals and a coin-to-badge moment** | Section headings, Earn cards | Light fade and rise as sections enter. When the Earn section shows, one coin turns into the Hard Worker badge. Decorative only. |

Honesty rules for all four: label demos "a taste of the game, not the whole app"; no rewards, levels or friends features that the app lacks; keep "no real money, no ads, no chat" as is.

**Accessibility**
- Every interactive piece is a real `<button>` with a visible focus ring, a 44px minimum target, and works by keyboard.
- Counters and results sit in an `aria-live="polite"` region.
- Each demo has a plain-text equivalent already on the page, so skipping it loses nothing.
- Respect `prefers-reduced-motion`: no drops, bounces or reveals. State changes appear instantly. (`globals.css` already turns off transitions globally; the new code also reads the media query in JS for anything timed.)
- No flashing, no autoplay sound, no scroll-jacking. The demos do not collect any data from children or visitors.

**Performance budget**
- No animation library. CSS transforms and opacity, plus a small client component per idea.
- Added JavaScript at most 12 KB gzipped for the page. Added images: none beyond the existing Kudi poses; demo art is inline SVG, at most 20 KB in total.
- Keep the hero image as the LCP element. Mobile LCP under 2.5 s, CLS under 0.1, INP under 200 ms. Lazy-hydrate demos below the fold.
- Check with Lighthouse on a throttled mobile profile before and after. Accessibility score stays 95 or higher.

**Files that would change**
- `web/src/app/(site)/page.tsx`: wire the sections; fix the Market Day card.
- New client components in `web/src/app/(site)/_components/`: `CoinHunt.tsx`, `SaveSpendJar.tsx`, `BandPicker.tsx`, `Reveal.tsx`.
- `web/src/app/(site)/site.css`: styles for the above, with a `prefers-reduced-motion` block.
- No backend, no new dependencies.

**Effort: M** (three small demos plus polish and testing; idea 4 alone is S).

## 2. Google sign-in

Scope: parents only. Children never sign in with Google (children have no email and no account).

### 2.1 Web (Next.js, Supabase GoTrue)
- Add a "Continue with Google" button to the parent sign-in, next to the email code. Use `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })` through the SSR client.
- New route `web/src/app/auth/callback/route.ts` that runs `exchangeCodeForSession` (PKCE) and then redirects to `/dashboard`. Handle the cancel and error cases with a friendly message.
- Keep `shouldCreateUser` semantics: only the parent sign-in may create a family. Family and staff sign-in must not create accounts, so Google there must be refused for an unknown email (and staff must still not reveal staff status).
- Files: `web/src/app/dashboard/_a/SignInForm.tsx`, `web/src/lib/auth/actions.ts`, the new callback route, and the `/dashboard/signin` page.

### 2.2 Flutter app (iOS and Android)
- Native flow, not a web view: the `google_sign_in` package returns an ID token, then `supabase.auth.signInWithIdToken(provider: google, idToken, accessToken)`.
- iOS: iOS OAuth client in Google Cloud, `GIDClientID` and the reversed-client-ID URL scheme in `Info.plist`. Bundle ID `com.kudicubs.kudicubs`.
- Android: Android OAuth client with package `com.kudicubs.kudicubs` and the SHA-1 and SHA-256 of both the upload key and the Play App Signing key. Plus a Web client ID passed as `serverClientId` (GoTrue verifies the token's audience).
- UI: add the button to the email screens (`app/lib/screens/auth/email_screen.dart`, `au-13-signin`). After Google sign-in a first-time parent still goes through region and PIN creation, so the grown-up gate is unchanged.
- Build and upload only with the fastlane lanes (beta / release / bump). Not done by hand.

### 2.3 Server configuration (self-hosted GoTrue behind https://app.kudicubs.com)
- Env: `GOTRUE_EXTERNAL_GOOGLE_ENABLED=true`, `GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID` (web client ID, plus the iOS and Android client IDs comma-separated for native token checks), `GOTRUE_EXTERNAL_GOOGLE_SECRET`, `GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI=https://app.kudicubs.com/auth/v1/callback`.
- Check `SITE_URL` and `GOTRUE_URI_ALLOW_LIST` include the web callback and the app's deep-link scheme.
- Keep `GOTRUE_MAILER_AUTOCONFIRM` and the existing email-code settings unchanged. The secret goes in the server's secret store, never in git or chat.
- Restart GoTrue in a change window. Rollback = set the enabled flag to false (email code keeps working).

### 2.4 Google Cloud (owner: Anansesem Foundation)
- The project, OAuth consent screen and clients must belong to a Google account the Foundation controls (a Workspace or a shared Foundation account, not a developer's personal one), so ownership survives staff changes. Add Hakim as a project editor.
- Consent screen: app name KudiCubs, logo, support email, home page, privacy policy and terms links on kudicubs.com, authorised domain `kudicubs.com` (and `app.kudicubs.com` for the callback). User type External. Scopes: only `openid`, `email`, `profile` (non-sensitive), so Google verification is simple but still needs a review of the branding.
- Create three clients: Web (secret goes to GoTrue), iOS, Android. Set authorised redirect URI `https://app.kudicubs.com/auth/v1/callback`.
- Publish the consent screen from "Testing" to "In production", otherwise only listed test users can sign in.

### 2.5 Children's privacy angle
- Google sign-in is offered to parents and guardians only, and the buttons sit on the parent sign-in, not on any child screen. Children under 13 never sign in; no child data is sent to Google.
- We request only name, email and profile photo scope, and use only the email (and name if we choose). We do not read contacts, calendar or Drive.
- Update the Google consent screen text and the privacy page (`web/src/app/(site)/privacy/page.tsx`): Google is a sign-in provider for parents; what Google receives (that the parent signed in to KudiCubs) and what we receive (email, verified status, optionally name).
- Update the Google Play **Data safety** form (account info collected, sign-in method) and the Apple **App Privacy** answers (contact info, linked to the user, used for app functionality). Re-check `store-listing-ios.md`.
- Check the "children / Designed for Kids" posture: Google sign-in on a parent-gated screen is fine, but the Family policy review should be reread before submission.
- Needs a legal check of the consent wording as with the 2026-12-21 sign-off; Jefferson approves the new wording.

### 2.6 Apple rule 4.8
If the iOS app offers Google (a third-party login), App Review requires an equivalent privacy-preserving option: **Sign in with Apple** (or an option that limits data to name and email, allows a private email, and does not track). The existing email-code login may arguably qualify, but we should not rely on that: the safest route is to add Sign in with Apple on iOS alongside Google. That needs the Apple Developer account (Sign in with Apple capability, a Services ID if used on web) and its key configured in GoTrue (`GOTRUE_EXTERNAL_APPLE_*`). This grows the work. The alternative is to ship Google on Android and web only, and leave iOS on email code.

### 2.7 Account linking (existing email-code users)
- GoTrue links identities automatically when the verified email matches, so a parent who signed up by email code and then uses Google with the same address lands in the same family, and vice versa.
- Only trust Google emails that are verified. Do not link on unverified provider emails.
- Risks: Sign in with Apple "Hide My Email" creates a different address, so it makes a second account; we need a clear "use the email you gave us" message and a way to link in Settings. Parents who typed their email with a different case or alias (+tag) may not match.

### 2.8 Risks
- Google verification or branding review can delay publishing the consent screen.
- Wrong SHA fingerprints (especially Play App Signing) give the "developer error 10" failure on Android.
- Duplicate families if linking misfires; dashboard and school/staff areas must not gain a Google path by accident.
- A mistake in the GoTrue restart takes sign-in down for everyone, so keep email code as fallback and use a change window.
- Apple review may reject if 4.8 is missed.

### 2.9 Test plan
- Web: new parent via Google; existing email-code parent via Google (same family, children intact); Google cancel and deny; family and staff sign-in refuse Google for unknown emails; sign-out and session expiry.
- Android (a real device, a Play internal track build) and iOS (TestFlight): sign-in, cancel, offline, first-time PIN creation, delete account.
- Check email-code sign-in still works after the config change.
- Check consent screen and privacy text on staging before production publishing.

**Effort: L** (web alone is M; Flutter native on two platforms plus Sign in with Apple, Google Cloud setup, store form updates and review turn it into L).

## 3. Decisions needed from Hakim

1. Landing page: go ahead with ideas 1 to 3, or only some? Is "taste of the game" labelling acceptable to Jefferson? Is the effort size (M) fine?
2. Fix or remove the "Market Day" card, since the app has no stall mission?
3. Google sign-in: yes or no for now? And on which surfaces first: web only, web plus Android, or all three?
4. If iOS is included: add Sign in with Apple (recommended), or leave iOS on email code only?
5. Who owns the Google Cloud project? Anansesem Foundation must create it (or hand over a Foundation account); who at the Foundation does this, and will they add Hakim as editor?
6. Is the Foundation happy for GoTrue to restart, and who has the server access and window for it?
7. Consent screen and privacy wording: send to Jefferson for approval before publishing (same as the 2026-12-21 sign-off)?
8. Should a parent who signs up with Google also be asked for a PIN as today (recommended: yes)?
9. Confirm hosting and source ownership decisions from the 2026-12-21 note do not change who holds the Google client secret.
