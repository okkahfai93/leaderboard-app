# OAuth Provider Setup

| Field         | Value                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                              |
| Document type | Integration prerequisites                                                                    |
| Version       | 1.1                                                                                          |
| Status        | Reference; Google is enabled, other providers are deferred (Facebook prerequisites recorded) |
| Date          | 2026-12-02                                                                                   |
| Related       | [PRD](PRD.md), [Documentation index](README.md)                                              |

---

## 1. Purpose

This document records what each sign-in provider requires before it can be added to the app as a new OAuth application. The pilot supports Google sign-in alongside email magic links and name-only guests; the other providers remain deferred until guest claiming and account sign-in are scheduled.

---

## 2. Provider prerequisites

| Provider | Prerequisite                                                                                     | Notes                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Google   | Google Cloud project and OAuth consent screen                                                    | Free to create.                                                                                               |
| GitHub   | GitHub OAuth App or GitHub App                                                                   | Free to create.                                                                                               |
| Apple    | **Paid Apple Developer Program membership**                                                      | **$99 USD per year.** There is no free tier for Sign in with Apple.                                           |
| Facebook | Meta developer app with the Facebook Login product, Live mode, and public privacy/deletion pages | No paid membership. Basic `public_profile` and `email` do not need App Review. See [2.2](#22-facebook-login). |

### 2.1 Apple Sign In

Adding Apple as a new OAuth app requires an active **Apple Developer Program** membership, which costs **$99 USD annually**. Budget for this before committing to Apple sign-in, and confirm the membership is approved before implementation starts, because enrollment and review can take time.

With the membership in place, the Apple side also needs:

- An App ID (and a Services ID for web sign-in) with the **Sign in with Apple** capability enabled.
- A Sign in with Apple private key, plus the Team ID and Key ID used to generate the client secret.
- The app's callback URL registered for the provider.

Supabase Auth supports Apple as an external provider; the resulting client ID and secret are configured in the Supabase project rather than committed to the repository.

### 2.2 Facebook Login

Not implemented. These findings were recorded on 2026-12-02 so Facebook sign-in can be reconsidered later without redoing the research. Meta changes the App Dashboard and Live-mode checks periodically; re-verify the current dashboard and the linked Meta docs before implementation.

**What Meta lists as required to switch the app to Live**

- Display name, contact email, app category, and app purpose.
- Terms of Service URL. Meta's Basic Settings doc currently marks this as required to go Live, not conditional on app type or region.
- Privacy Policy URL that explains what the app collects through Facebook Login (for example name, email, and profile picture) and how it is used. It must be publicly reachable without a login wall.
- User data deletion: either a public instructions URL or an HTTPS data-deletion callback. The instructions can be a section of the privacy policy.
- A 1024×1024 app icon.
- App Domains and, for web login, a Website platform Site URL. Authentication URLs must use HTTPS; localhost is the usual exception.
- Business Verification is **not** required to go Live, but it is required for advanced access to data the app does not own.

**Corrections to common summaries**

- A Terms of Service URL is not merely "often required depending on app type and region"; Meta's Basic Settings doc lists it as required to go Live.
- HTTPS is explicitly required for the data-deletion callback. The privacy policy URL must be publicly accessible, but Meta does not document robots.txt, geo-block, or HTTP-status checks for it.
- The Privacy Policy URL is required for Facebook Login and under Meta's Platform Terms, although the Basic Settings doc does not mark it as a hard Live-toggle gate.

**Basic login scope**

`public_profile` and `email` have standard access and do not require App Review, but the app must be in Live mode before non-role users can sign in. Any additional permission requires App Review and screen recordings.

**Implementation notes for this repository**

- There is no `/privacy` or `/terms` route, and `wrangler.jsonc` uses `not_found_handling: "single-page-application"`. A client-rendered React route would return an empty `index.html` shell to Meta's crawler. Add static `public/privacy.html` and `public/terms.html`, or server-render those pages, and keep them public.
- The repo only has `public/favicon.svg`; a 1024×1024 icon still needs to be produced.
- With Supabase Auth, the callback URL registered with Meta is `https://<project-ref>.supabase.co/auth/v1/callback`. Keep the app's `https://<deployed-origin>/auth/callback` in Supabase's redirect allow list and set the production Site URL, matching the existing Google flow.

**References to re-check**

- [Basic Settings](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/basic-settings/)
- [Data Deletion Request Callback](https://developers.facebook.com/docs/apps/delete-data)
- [Facebook Login for the Web](https://developers.facebook.com/documentation/facebook-login/web)
- [App Modes](https://developers.facebook.com/documentation/development/build-and-test/app-modes)

---

## 3. Adding a provider

1. Confirm the provider is in scope for the release. See the OAuth provider set question in the [PRD](PRD.md).
2. Obtain the account, project, and credentials listed above for that provider.
3. Enable the provider in Supabase Auth and store credentials as secrets, never in source control.
4. Verify sign-in, callback handling, and profile creation in staging before enabling it in production.
