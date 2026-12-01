# Vercel deployment checklist

This repository is designed for a Vite frontend plus Vercel serverless API routes. Do not commit values for any variable below. Add them in the Vercel Project Settings → Environment Variables screen and select the environments you need.

## Vercel project settings

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
- API health check after deployment: `https://<your-domain>/api/health`
- OxaPay callback URL: `https://<your-domain>/api/payments/webhook`
- Use a Vercel-managed Blob integration so `BLOB_READ_WRITE_TOKEN` is available to the serverless runtime.

## Environment variables

### Firebase browser configuration

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_APPCHECK_SITE_KEY`

The `VITE_` values are browser-visible Firebase project configuration, not private credentials. In Firebase Console, enable Email/Password Authentication, add the Vercel domain to Authentication → Settings → Authorized domains, publish `firestore.rules`, and keep App Check enforcement disabled until the reCAPTCHA site key is registered and verified.

### Firebase Admin server configuration

- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

Use a dedicated Firebase service-account identity with the minimum project permissions needed by the Admin SDK. Store the private key exactly as provided by Firebase; the server helper converts escaped `\\n` sequences to line breaks at runtime.

### LiveKit server configuration

- `VITE_LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`

`VITE_LIVEKIT_URL` is the LiveKit WebSocket URL. The API key and secret stay server-side. The route issues viewer subscribe-only tokens and performer publish tokens.

### OxaPay

- `OXAPAY_MERCHANT_API_KEY`
- `OXAPAY_PAYOUT_API_KEY`
- `OXAPAY_CALLBACK_URL` (optional; defaults to `https://<your-domain>/api/payments/webhook`)

`OXAPAY_PAYOUT_API_KEY` is reserved for the later payout adapter and is not used by the demo invoice route. Configure the OxaPay merchant callback to `/api/payments/webhook`, keep the business category approved by OxaPay, and treat a verified `Paid` webhook—not the browser return URL—as proof of payment.

### Vercel Blob and application origin

- `BLOB_READ_WRITE_TOKEN`
- `APP_BASE_URL` (optional; set to the canonical HTTPS Vercel URL if proxy headers are not reliable)

Avatar uploads use public Blob access so profile cards can display them. The route also supports a private pathname for future identity/evidence workflows; do not expose sensitive documents through public URLs.

## Firebase initialization

1. Create or select the Firebase project.
2. Register the web app and copy the six `VITE_FIREBASE_*` values.
3. Enable Email/Password Authentication.
4. Deploy `firestore.rules` and `firestore.indexes.json` with the Firebase CLI or Firebase Console.
5. Create the service account used by the Admin SDK and add its email/private key only to Vercel.
6. Register the production hostname for App Check and use the reCAPTCHA v3 site key as `VITE_FIREBASE_APPCHECK_SITE_KEY`.

## Launch gates

The UI deliberately shows “Approval-gated” for OxaPay. Before real user money or scaled performer onboarding, complete written approval for the adult business category, jurisdiction-specific age assurance, performer identity/consent records, KYC and payout ownership, staffed moderation, incident escalation, chargeback handling, and privacy/legal review. A successful Vercel deployment is not evidence that those gates are complete.
