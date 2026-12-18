# Ascreports for Android

The launcher opens the Ascreports site using a Trusted Web Activity. The phone surface is selected by `?app=android`. The app uses the existing calculations, Clerk account, private Supabase workspace and report exporters. The Android package carries no profile records or cloud credentials.

## Review the UI

From the repository root:

```text
npm ci
npm run build
node scripts/serve.mjs --android-preview
```

Open http://127.0.0.1:4174/android-preview. Use **Open local workspace** for a sample chart and explore the bottom navigation. The preview is served on loopback and loads the actual application.

## Android build

Use Gradle 9.6.1, JDK 17 or a Java version supported by Gradle, and Android SDK platform 36.1 with build tools 36.0.0. Set `ANDROID_HOME` or use an untracked `android/local.properties`. From this directory, run `gradle :app:assembleDebug` for an internal build or `gradle :app:assembleRelease` for an unsigned release.

On Windows, run `sign-release.ps1` with the SDK path and separate signing and output directories. The script uses an existing owner-controlled release key or generates one if neither signing file exists. It stores the password with Windows user encryption. Preserve the signing key and its password for updates.

For a signed release, verify it with `apksigner verify --print-certs`. The web build publishes the public signing fingerprint in `release-certificate.sha256` at `/.well-known/assetlinks.json` for `app.ascreports.mobile`. A Vercel build can override this with `ASCREPORTS_ANDROID_CERT_SHA256`. If distributing through Play App Signing, use the certificate on the distributed APK. Keep the keystore and passwords out of the repository and Vercel.

Verify the asset link and test first launch, Clerk sign-in, two-way sync, file selection and PDF downloads on Android. The app targets Android 10 and newer, with an up-to-date browser that supports Trusted Web Activities. If verification or browser support is unavailable the browser may open a tab with its controls. Sign-in, sync and private cloud files need internet access. PDF and data exports use browser downloads and large multi-year reports can take longer on lower-memory phones.
