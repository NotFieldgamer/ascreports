# Ascreports for Android 2.0

This release is an Android application with its own Activity, Android System WebView, packaged interface and calculation engine. Opening it does not launch Chrome or a browser tab. The shared JavaScript calculation engine and mobile interface run inside the app; the screens are not a complete rewrite using native Android widgets.

The APK includes the current workspace's web changes, Swiss WASM engine, ephemeris data, fonts, report exporters and corresponding source download. The reserved HTTPS path `/native/` is served from APK assets using AndroidX WebViewAssetLoader. Clerk and Supabase requests still use their real HTTPS endpoints. No local files, user data, tokens or signing keys enter the APK/source archive.

## Build

1. Run `npm ci` when dependencies change.
2. Run `node scripts/build-android.mjs` from the repository root. It builds the current workspace, validates public-only environment configuration and records the commit and bundle hash in `dist/native-build.json`.
3. Set `ANDROID_HOME` to Android SDK 36.1 with build tools 36.0.0, then run Gradle 9.6.1 from `android`: `gradle :app:assembleRelease :app:lintRelease :app:testDebugUnitTest`.
4. Run `android/sign-release.ps1` with the SDK path and the existing, separately stored signing directory and output directory. Never generate a replacement key for updates. The script refuses to replace an existing release output.

The Android build copies `dist` into generated build assets rather than the source tree. This prevents recursively including generated assets in the source archive. Re-run the asset build after changes to interface, calculations, public configuration or source files. A build requires `dist/native-build.json`; inspect it to identify the packaged snapshot.

## App behavior

- Android 10 or newer and a current Android System WebView. Chrome is not required to launch the app.
- The interface and calculation data are bundled. Local charts can be opened offline using Open local workspace. Sign-in, cloud sync and online place searches need internet.
- Clerk email/password, signup, email verification and account management stay in the app. The same Clerk session token is passed to Supabase; policies use the Clerk account identity. Browser sessions are not copied into the app. Sign in again to restore cloud charts.
- Social provider buttons are hidden in the embedded sign-in surface. Google and other social providers need a separately registered native authentication flow; do not spoof the browser user agent or embed a provider that forbids WebView authentication. Website social sign-in remains available.
- PDF, HTML, JSON, CSV, SVG, image and ZIP exports stream in acknowledged chunks to temporary app storage, then use Android's system Save picker. Files can be opened or shared after saving. Cancellation, disk errors and incomplete transfers are reported. Each export is limited to 128 MB.
- Imports and attachments use the Android system file picker. No broad device-storage permission is requested.
- The native message bridge is restricted to the app's own HTTPS origin and main frame. Local file access is disabled; mixed content is refused; SSL verification is never bypassed; release WebView debugging is disabled.
- Android Back closes the app drawer/chart dialog, follows navigation history and backgrounds the app at its start screen. Keyboard and system bars have dedicated insets. App pause flushes queued saves; resume refreshes live gochar and retries pending sync.
- External reference links can open a browser deliberately. Opening the app itself never hands off to a browser.

## Updates and verification

This is a packaged snapshot: website changes require rebuilding the APK. Use the same release signing key to update an installed version. The old browser launcher's local browser-only data does not migrate automatically; export a backup before upgrading if that data is not in the cloud.

Verify build/lint, native export policy tests, shared connection/privacy/report tests, release signature, Android launch, offline sample charts, Back navigation and Android Save/Open behavior. Live Clerk login and cross-device Supabase acceptance tests remain with the owner as requested. Keep verification results separate from unperformed checks.
