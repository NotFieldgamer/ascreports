# Private data model

- Authentication uses Supabase Auth. Each authenticated account owns one workspace with multiple birth profiles. All profiles, overrides, notes and report settings are scoped to `auth.uid()` by PostgreSQL row-level security.
- Screenshot objects live in a private bucket under `account-id/file-id`. Storage policies restrict reads, uploads and deletes to that account prefix. No public object URLs are generated.
- A database revision check prevents an older browser session from silently overwriting a newer workspace. On conflict, download a backup before explicitly reloading the cloud copy.
- The browser uses only a publishable/anon Supabase key. The build rejects known secret/service-role key formats. Private keys, `.env.local`, `.vercel`, logs and QA files are ignored by Git.
- Account caches use separate keys. Normal logout clears the active account’s device cache and local auth session. If sync or the network fails, a backup/sign-out-anyway flow lets the user clear the local session without pretending unsaved changes reached the cloud.
- Local workspace mode is intentionally device-local and is not protected by an account login. It does not upload charts automatically. Users choose when to import local backups into a cloud account.
- The service worker caches same-origin static application files only. It does not cache Supabase requests, private screenshots, authentication responses or report downloads.
- JSON/HTML exports contain chart and practitioner data, never authentication tokens. Existing HTML escaping and CSV formula protection remain in place.

Production auth still requires a configured Supabase project, applied migration, allowed redirect URLs and working email delivery. Until then the UI labels cloud accounts as awaiting setup and keeps account submission disabled.
