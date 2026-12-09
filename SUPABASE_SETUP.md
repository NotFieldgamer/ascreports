# Enable private accounts

The app is deployed with a working local workspace. Cloud signup, login, private screenshots and cross-device chart saving become available after these project settings are supplied. No astrology API, AI API, database password or service-role key is needed by the app.

1. Create a Supabase project in your account. Keep its database password in your own password manager.
2. Run [the migration](supabase/migrations/202612090001_private_workspaces.sql) in the project’s SQL editor. It creates the workspace table, revision-safe save function and private screenshot bucket, with row-level security for each account.
3. In Vercel’s **ascreports** project, add these environment variables for Production, Preview and Development:

| Variable | Value |
| --- | --- |
| `PUBLIC_SUPABASE_URL` | Your project URL, such as `https://your-project.supabase.co` |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The project’s `sb_publishable_…` key, or its legacy `anon` key |

4. In Supabase Auth, enable the Email provider and allow new users to sign up. Keep email confirmation enabled and set a minimum password length of 8 or more.
5. Set the Auth Site URL to the production URL returned by Vercel. Add that exact origin with `/**` to the allowed redirect URLs. For local development, also allow `http://127.0.0.1:4173/**`. Add an actual Vercel preview URL only when you need authentication there.
6. Configure custom SMTP in Supabase Auth for signup confirmation and password-reset delivery to public users. Supply the SMTP host, port, username/password and verified sender address **inside Supabase**, never in a browser environment variable. An SMTP password may be your email provider’s API key. No mail secret is required in Ascreports itself.
7. Redeploy on Vercel so the two public configuration values enter the new browser build.

Supabase’s default SMTP service only sends to project team addresses and has strict limits. It is useful for initial owner testing, but public signup needs custom SMTP. [Official SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).

For local development, add the same two public values to the ignored `.env.local` file. Preserve any values already created there by the Vercel CLI. A `.env.example` is provided. Never commit `.env.local` or use `sb_secret_…` / `service_role` values; the build rejects these key types.

## Verify the live configuration

- Create two test accounts using real email addresses you control, confirm both, and sign in separately.
- Save a chart in each account. Check that account A cannot see account B’s charts or screenshots, including after signing out and switching accounts on one browser.
- Open the same account on another device and confirm saved profiles, notes, reference values and report settings sync.
- Upload a source screenshot and confirm it is available only after signing into its owner account.
- Test password reset, signup confirmation and logout. These email flows need the actual SMTP configuration and have not been certified while keys are absent.

Automated PostgreSQL tests exercise the actual migration and its account-isolation policies, including cross-account read/write/upload/delete attempts and stale-revision conflicts. They complement these live checks.

Existing charts in the earlier ChatGPT-hosted app are not copied automatically across website origins. Export a workspace backup there, sign into Ascreports and use **Saved profiles → Import backup**. Source screenshots need attaching again.
