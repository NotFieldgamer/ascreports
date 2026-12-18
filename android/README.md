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

Use Gradle 9.6.1, JDK 17 or a Java version supported by Gradle, and Android SDK platform 36.1 with build tools 36.0.0. Set `ANDROID_HOME` or use an untracked `android/local.properties`. From this directory, run `gradle :app:assembleDebug` for an internal build. A release build uses `gradle :app:assembleRelease`; sign the resulting unsigned APK with Android Studio or the Android SDK build tools and an owner-controlled release key. Preserve that key for updates.

For a signed release, verify it with `apksigner verify --print-certs`. Put only the public SHA-256 signing certificate fingerprint, in colon-separated form, in the Vercel build variable `ASCREPORTS_ANDROID_CERT_SHA256`. The web build will emit `/.well-known/assetlinks.json` for `app.ascreports.mobile`. If distributing through Play App Signing, the fingerprint must be for the certificate on the distributed APK. Keep the keystore and passwords out of the repository and Vercel.

Verify the asset link and test first launch, Clerk sign-in, two-way sync, file selection and PDF download on a physical phone before handing out the release APK. The app targets Android 10 and newer, with an up-to-date browser that supports Trusted Web Activities. If verification or browser support is unavailable the browser may open a tab with its controls. Sign-in, sync and private cloud files need internet access. PDF and data exports use browser downloads and large multi-year reports can take longer on lower-memory phones.
