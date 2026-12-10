# Private data model

- Clerk owns authentication, password recovery and account management. The app mounts Clerk’s official JavaScript components; it does not collect passwords in a custom form. Pending session tasks must finish before a private workspace opens.
- Supabase verifies Clerk’s native session JWT through its configured third-party provider. Each account owns one workspace with multiple birth profiles. PostgreSQL policies compare the text Clerk user ID with `auth.jwt()->>'sub'`. Clerk IDs are not UUIDs and do not reference `auth.users`.
- Every Supabase client is bound to a specific Clerk user and session. Its token callback checks both before and after the asynchronous token request, preventing a queued save from using a newly selected account’s identity. Expired or changed sessions fail closed.
- Screenshots live in a private bucket under `user-id/file-id`. Storage policies restrict reads, uploads and deletes to that account prefix. No public object URLs are generated.
- A database revision check prevents an older browser session from silently overwriting a newer workspace. On conflict, download a backup before explicitly reloading the cloud copy.
- The browser receives only a Clerk publishable key and a Supabase publishable/anon key. The build validates these values and rejects known secret/service-role formats. It explicitly allowlists public configuration; Clerk secret keys, database passwords and Vercel credentials are never bundled.
- Account caches use separate keys. Normal logout first flushes changes, then asks Clerk to end the session and clears that account’s device cache. If sync fails, the backup/sign-out-anyway flow can discard unsynced changes. If Clerk cannot confirm sign-out, the UI keeps the session open and reports the failure.
- Local workspace mode is device-local and is not protected by an account login. It does not upload charts automatically. Users choose when to import a backup into a cloud account.
- The service worker caches same-origin static application files only. It does not cache Clerk/Supabase requests, private screenshots, authentication responses or report downloads. Sign-in and cloud storage require a connection.
- JSON/HTML exports contain chart and practitioner data, never authentication tokens. Existing HTML escaping and CSV formula protection remain in place. `.env.local`, `.vercel`, user exports and QA files are ignored by Git.

The deployed personal project has Clerk authentication, the native Supabase connection and the private workspace migration configured. A separate deployment with incomplete database setup shows an explicit pending state; it is never presented as cloud-saved. Sign-in completion returns through a fresh document load so Clerk's hash routes cannot leave the workspace waiting on an earlier authentication state. See [the setup guide](SUPABASE_SETUP.md).

The Clerk migration preserves existing UUID-owned rows without assigning them to a new Clerk identity. Any legacy cloud-data transfer requires an explicit verified mapping or a user export/import; matching email addresses alone do not transfer ownership.
