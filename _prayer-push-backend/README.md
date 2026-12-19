# Kunmusliman prayer reminders: isolated Web Push pilot
This directory builds a separate Next.js deployment. Do not configure production auto-deploy from the app branch. No live sends are possible without explicit deployment configuration and a verified opt-in.

- Run `npm ci`, `npm test`, and `npm run build` from this directory. Workflow routes under `app/.well-known/workflow` are generated; do not commit them.
- API: `/api/prayer-subscription`; the app expects an HTTPS host, CORS scoped to the app origin, and a Firebase ID token for the approved pilot account. Allow only the configured Firebase project and owner on the server.
- Server-only configuration: `PRAYER_PUSH_ENABLED`, `PRAYER_PUSH_ORIGIN`, `PRAYER_PUSH_FIREBASE_PROJECT`, `PRAYER_PUSH_FIREBASE_KEY`, `PRAYER_PUSH_OWNER_UID`, `PRAYER_PUSH_BLOB_TOKEN`, `PRAYER_PUSH_WRAP`, `PRAYER_PUSH_PUBLIC`, `PRAYER_PUSH_PRIVATE`, `PRAYER_PUSH_SUBJECT`. Keep values out of the repo. Use a private Blob store and stay within the free pilot budget.
- One active installation for seven days. The browser uses its configured reminder offset and the same Assolat city list as the pilot. Changing city or time invalidates earlier jobs. Closing consent at the device and disabling it at the server prevent stale notifications from being shown. No automatic sign-up or custom notification audio.
