# Delivery TODO

## Responsive stakeholder-plan website
- [x] Provide a polished desktop and mobile website for the adult live-streaming platform plan.
- [x] Include clear navigation and persistent section links.
- [x] Keep the visual language professional, discreet, trustworthy, and easy to scan.

## Product strategy content
- [x] Include market research covering competitors, user segments, preferences, and positioning.
- [x] Include feature coverage for viewers, performers, monetization, chat, safety, and moderation.
- [x] Include performer and viewer journey maps plus low-fidelity wireframes.
- [x] Include technology stack, streaming architecture, scalability, security, and privacy.
- [x] Include marketing, partnerships, monetization, revenue models, and unit economics.
- [x] Include age assurance, consent, privacy, payment, app-store, and platform-regulation considerations.
- [x] Include phased launch roadmap, launch gates, KPIs, feedback mechanisms, future enhancements, risks, and investor recommendation.
- [x] Include linked references for the cited source trail.

## Real MVP application foundation
- [x] Use environment-variable names only for Firebase, Firebase Admin, App Check, LiveKit, OxaPay, Vercel Blob, and application-origin configuration; no credential values are stored in source code, Git, logs, or committed environment files.
- [x] Initialize Firebase Authentication and Firestore in the browser with a configuration-aware fallback when Vercel variables are not present.
- [x] Initialize Firebase Admin only on server routes and verify Firebase bearer tokens before issuing LiveKit tokens, invoices, or Blob uploads.
- [x] Initialize optional Firebase App Check with a Vercel-provided reCAPTCHA v3 site key when configured.
- [x] Provide profile creation with viewer/performer role, public name, bio, and optional avatar upload.
- [x] Provide Firestore-backed live-room discovery, performer room creation, room ending, and realtime room chat.
- [x] Provide report and block controls with Firestore rules that prevent clients from reading reports.
- [x] Provide a signed LiveKit room-token route with viewer subscribe-only and performer publish permissions.
- [x] Provide an OxaPay server-side invoice adapter with authenticated buyer linkage and no client-side merchant key.
- [x] Provide OxaPay webhook verification using HMAC-SHA512 and persist provider status without storing raw webhook payloads.
- [x] Provide a Vercel Blob server-side upload route with authenticated access, size/type checks, public avatar handling, and a private path for future evidence uploads.
- [x] Keep payment, live-stream, and upload activation visibly gated when required Vercel environment variables are absent.
- [ ] Configure Firebase Auth providers, Firestore rules, App Check, LiveKit, OxaPay business approval/webhook, and Vercel Blob in the user's Vercel project.
- [ ] Complete jurisdiction-specific age assurance, performer records, consent, moderation staffing, payout/KYC, and legal review before real-money or scaled performer onboarding.

## Verification and delivery
- [x] Production build completes successfully with `npm run build`.
- [x] API modules pass Node syntax checks.
- [x] Managed Preview serves the website on the configured port.
- [ ] Final desktop and mobile visual review of the MVP console.
- [x] Required route manifest is present at `/manus-routes.json`.
- [x] GitHub repository is public and contains the project source.
- [ ] Vercel publication is completed after the owner connects the repository and adds environment variables.
