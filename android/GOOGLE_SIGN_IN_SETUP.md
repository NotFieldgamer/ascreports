# Enable Google sign-in in Ascreports Android 2.1

Google sign-in is configured for the existing Ascreports deployment. The owner has confirmed successful Google sign-in, saved-chart restoration, cloud sync and combined Lahiri + KP PDF export on their phone. No new client registration or certificate update is needed for the finalized 2.1.0 APK. Keep the existing package name and release signing key.

The steps below document the setup for maintenance or recovery. The APK uses Android Credential Manager and the Clerk token/callback flow. Email/password remains available.

## How this build connects

Android shows its Google account picker. The resulting credential goes in memory through the app's origin-restricted main-frame bridge to Clerk's `authenticateWithGoogleOneTap()` and `handleGoogleOneTapCallback()` APIs. Clerk verifies it and creates its own session. Supabase continues receiving that Clerk session's token through the existing client; Google tokens are never used as Supabase credentials. Clerk's callback handles remaining signup/verification steps. See [Clerk's supported token/callback APIs](https://clerk.com/docs/js-frontend/reference/components/authentication/google-one-tap).

This hybrid build uses the existing Clerk JavaScript session. It does not create a separate Clerk Android SDK session or require a Native-to-Web SSO handoff. No additional Clerk Native API or Native-to-Web SSO switch is required for this implementation.

## Register the Android OAuth client

In your Google Cloud project's OAuth client settings, create an **Android** client with these release values:

| Field | Exact value |
| --- | --- |
| Package name | `app.ascreports.mobile` |
| SHA-1 signing certificate | `8B:97:7E:61:AB:2B:55:DC:AE:25:E9:7E:C9:4D:AB:FA:2D:A3:A2:EC` |

The Android client is registered in Google Cloud; its client ID is not the server/Web client ID used by the app. The release key is unchanged from earlier APKs. A future Play Store signing key would need its own registration. Reference signing SHA-256: `CA:B4:AC:89:7C:9C:B6:4A:C8:71:86:8E:95:54:63:BF:DE:59:AB:B7:FA:DD:AB:A1:08:E7:C8:0C:85:EA:05:BA`.

Google's button flow uses a Web/server client ID and a fresh nonce for each credential request. It needs Google Play services and a usable Google account on the device. See [Android's implementation guide](https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation).

## Configure the Google Web client and Clerk

1. In Clerk's **SSO connections → Google**, enable sign-up/sign-in and **Use custom credentials**. Copy its displayed Authorized Redirect URI.
2. In the same Google Cloud project, create a **Web application** OAuth client. Add that exact Clerk redirect URI.
3. Put the Web client's **Client ID and Client Secret in Clerk's Google connection** and save.
4. Complete Google's consent configuration. If the OAuth project is in Testing, add your intended Google account as a test user.

Clerk's shared development Google credentials are insufficient for this native account-picker flow: use your own Web client. See [Clerk's Google configuration guide](https://clerk.com/docs/android/guides/configure/auth-strategies/sign-in-with-google).

## Supply the public Web client ID to Ascreports

Add **`PUBLIC_GOOGLE_WEB_CLIENT_ID`** to the existing Vercel project with the Web client ID ending `.apps.googleusercontent.com`, then redeploy the same project. You may share this public ID here for configuration help.

The build publishes `https://ascreports.vercel.app/android-auth.json`, containing only that public ID, a schema version and the Clerk hostname. This APK has no embedded Google ID yet; after deployment it reads this public configuration, checks that it belongs to the same Clerk instance, then starts Google sign-in. Completing the setup later does not require another APK installation. A missing/invalid configuration shows a setup message and keeps email/password usable.

For a future build that bundles the public ID, set the same optional value in the ignored local environment before running `node scripts/build-android.mjs`. The build rejects malformed IDs. Client secrets are excluded by the configuration allowlist.

## Keys that stay the same

Keep the current Clerk Publishable Key, Supabase URL and Supabase publishable key. Do not enable a separate Supabase Google provider: Clerk owns login. No Firebase project, `google-services.json`, Google API key, Clerk secret or Supabase service-role key is needed by this app. The Google **Client Secret belongs only in Clerk**, never chat, the APK or public environment variables.

## Verify after setup

Install the APK over the previous Ascreports release. Select Continue with Google, choose the account linked to your existing Clerk user and complete any verification Clerk requests. Existing charts follow the Clerk user ID; choosing a genuinely different account correctly opens a different private workspace. The app never reassigns charts based on an unverified email.

Save two test people, wait for Cloud saved, then open that same Clerk account on another device and reload its cloud copy. Test sign-out, cancellation and a different Google account. Live Google login, Google-linked cross-device sync and MFA acceptance remain pending until real OAuth clients are configured; automated tests do not substitute for those checks.
