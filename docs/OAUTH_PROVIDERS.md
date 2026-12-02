# OAuth Provider Setup

| Field | Value |
| --- | --- |
| Product | Community Quest |
| Document type | Integration prerequisites |
| Version | 1.0 |
| Status | Reference; Google is enabled, other providers are deferred |
| Date | 2026-12-02 |
| Related | [PRD](PRD.md), [Documentation index](README.md) |

---

## 1. Purpose

This document records what each sign-in provider requires before it can be added to the app as a new OAuth application. The pilot supports Google sign-in alongside email magic links and name-only guests; the other providers remain deferred until guest claiming and account sign-in are scheduled.

---

## 2. Provider prerequisites

| Provider | Prerequisite | Notes |
| --- | --- | --- |
| Google | Google Cloud project and OAuth consent screen | Free to create. |
| GitHub | GitHub OAuth App or GitHub App | Free to create. |
| Apple | **Paid Apple Developer Program membership** | **$99 USD per year.** There is no free tier for Sign in with Apple. |

### 2.1 Apple Sign In

Adding Apple as a new OAuth app requires an active **Apple Developer Program** membership, which costs **$99 USD annually**. Budget for this before committing to Apple sign-in, and confirm the membership is approved before implementation starts, because enrollment and review can take time.

With the membership in place, the Apple side also needs:

- An App ID (and a Services ID for web sign-in) with the **Sign in with Apple** capability enabled.
- A Sign in with Apple private key, plus the Team ID and Key ID used to generate the client secret.
- The app's callback URL registered for the provider.

Supabase Auth supports Apple as an external provider; the resulting client ID and secret are configured in the Supabase project rather than committed to the repository.

---

## 3. Adding a provider

1. Confirm the provider is in scope for the release. See the OAuth provider set question in the [PRD](PRD.md).
2. Obtain the account, project, and credentials listed above for that provider.
3. Enable the provider in Supabase Auth and store credentials as secrets, never in source control.
4. Verify sign-in, callback handling, and profile creation in staging before enabling it in production.
