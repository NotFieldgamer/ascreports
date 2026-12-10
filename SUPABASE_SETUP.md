# Enable Clerk accounts and private chart saving

Ascreports uses **Clerk for authentication** and **Supabase for the database and private screenshots**. Both can be configured later; the full local chart/report workspace works now. No astrology API, AI API, Clerk secret key, database password or Supabase service-role key is needed in this app.

The personal deployment uses Supabase project `nvgleehoxxadogcqjoee` and Clerk development domain `elegant-hornet-9319.clerk.accounts.dev`. The native integration is enabled in both dashboards, and `202612100001_clerk_identities.sql` has been applied to the live database. The steps below document how to reproduce or update that setup.

## 1. Configure Clerk

Create an application in the [Clerk Dashboard](https://dashboard.clerk.com). Allow public signup and choose your sign-in methods, such as email and password. Clerk’s components handle signup verification, recovery and account security according to those settings. Keep development and production keys separate.

Copy the **Publishable Key**, beginning `pk_test_…` or `pk_live_…`, from API keys. The app loads the official [Clerk JavaScript SDK](https://clerk.com/docs/js-frontend/getting-started/quickstart) only when this key exists.

For personal testing at [ascreports.vercel.app](https://ascreports.vercel.app), use a development instance/key. Clerk’s production instance requires a custom domain you own and DNS configuration; a `*.vercel.app` subdomain cannot serve as that production domain. See [Clerk’s Vercel guide](https://clerk.com/docs/guides/development/deployment/vercel). Add the custom domain to Vercel before switching to a production Clerk instance.

The app sets sign-in and signup URLs to `/?auth=signin` and `/?auth=signup` on its own origin and returns completed sign-in to `/#overview`. It uses hash routing within the Clerk components. Configure the app’s home URL in the Clerk Dashboard for the environment you use. Enable public signup rather than an invite-only restriction.

## 2. Connect Supabase to Clerk

1. Create a Supabase project in your account. Keep its database password in your own password manager.
2. In the Clerk Dashboard, activate the **Supabase integration** and copy the Clerk instance domain. The native integration adds the `authenticated` role needed by Supabase to session tokens.
3. In Supabase’s Authentication settings, open **Sign In / Providers → Third-party auth**, add **Clerk**, and enter the full HTTPS instance URL from Clerk, such as `https://elegant-hornet-9319.clerk.accounts.dev`. Use the development instance domain with a development key, and the production domain with a production key.
4. Run [202612100001_clerk_identities.sql](supabase/migrations/202612100001_clerk_identities.sql) in Supabase’s SQL editor as the project owner. This latest migration works for a fresh project or an upgrade from the earlier Supabase Auth schema. It creates the revision-safe workspace save function and private screenshot bucket, with account-isolation policies.

The client sends `session.getToken()` through Supabase’s `accessToken` option. This is the native third-party integration; do not create a deprecated Supabase JWT template. Policies use the text claim `auth.jwt()->>'sub'`, matching Clerk’s `user_…` IDs. See the [Clerk integration guide](https://clerk.com/docs/guides/development/integrations/databases/supabase) and [Supabase’s Clerk guide](https://supabase.com/docs/guides/auth/third-party/clerk).

Authentication emails and password recovery are managed in Clerk. Supabase’s email/password provider and SMTP settings are not used by Ascreports.

## 3. Add public environment values and redeploy

In the Vercel **ascreports** project, add the following values to the environments where you want accounts to work:

| Variable | Value |
| --- | --- |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk’s `pk_test_…` or `pk_live_…` publishable key |
| `PUBLIC_SUPABASE_URL` | Project URL, such as `https://your-project.supabase.co` |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase’s `sb_publishable_…` key, or its legacy `anon` key |

Redeploy so these public values enter the new browser build. Clerk can be configured first: sign-in/account management will work, while the app clearly shows private chart saving as pending until Supabase is configured. The two Supabase values must be supplied together.

For local development, add the same values to the ignored `.env.local` file and run `npm run dev`. Preserve values the Vercel CLI already placed there. Use [.env.example](.env.example) as the public-value template. Never commit `.env.local` or use `sk_…`, `sb_secret_…` or `service_role` credentials as public values; the build rejects these key types.

## Verify the live configuration

- Create two Clerk test accounts using email addresses you control. Complete their verification and test recovery/sign-out using Clerk’s UI.
- Save a different chart and screenshot in each account. Confirm that one cannot see the other’s data, including after switching accounts on the same browser.
- Open an account on another device and confirm that profiles, reference values, notes and report settings sync.
- Edit the same workspace from two sessions. Confirm a stale session offers a backup/reload instead of silently overwriting newer changes.
- Test account settings and sign-out. If the network prevents Clerk from confirming sign-out, the app must report that the session is still open.

The automated suite exercises actual PostgreSQL policies, fresh/upgrade migrations, anonymous/cross-account access, screenshot paths, stale revisions and session-switch token safety. The live checks above verify the configured deployment rather than relying only on local tests.

### Live verification completed on 10 December 2026

- Created the approved **ASC QA Alice** and **ASC QA Bob** development accounts. Each saved two synthetic people's birth profiles and calculated charts; each account saw only its own people.
- Signed Alice into the live site and a separate app origin with an independent Clerk session. Both people restored from Supabase. A name edit and South Indian chart preference saved in one session restored in the other, with the same birth details and chart placements.
- Switched from Alice to Bob and back in the same browser. Their people stayed isolated, and signing out removed private chart content from the page. Both test sessions were signed out after verification; the clearly labeled QA accounts remain in the development instance.
- Ran the assertions in [private-workspaces.sql](supabase/verification/private-workspaces.sql) against the live database. Cross-account reads, inserts, updates and deletes were blocked; stale revisions and anonymous access were rejected; the screenshot bucket was private. Transactional fixtures were rolled back.
- Direct anonymous requests using only the public Supabase key returned **401 / 42501** for both workspace reads and saves. Clerk sessions opened and saved their own workspaces successfully.

Edits save automatically. Another session restores the latest cloud copy when it signs in, reloads the app or uses **My account → Reload cloud copy**. Revision checks protect against an older session overwriting a newer save.

Existing charts in the earlier ChatGPT-hosted app are not copied automatically across website origins. Export a workspace backup there, sign into Ascreports and use **Saved profiles → Import backup**. Attach source screenshots again. The migration preserves any older UUID-owned cloud rows without granting them to a new Clerk account; transfer those only through a verified ownership mapping or export/import.
