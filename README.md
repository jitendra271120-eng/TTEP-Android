# TTEP — Android fullscreen live portal

Application ID: `com.techtrooper.ttep` | Label: `TTEP` | Live website: https://ttepportal.vercel.app/

This is a Capacitor 7 Android shell for the live TTEP website. It does not modify Firebase, Vercel or your React source. The portal is loaded over HTTPS and changes deployed to the website are reflected without rebuilding the shell. The remote URL mode is intended as an internal/testing build; Capacitor recommends bundling the current React assets for a production distribution. Do not treat this project as a certified lockdown browser.

## Build APK without Android Studio: GitHub Actions

1. Create a new GitHub repository named `TTEP-Android` (private is fine). Extract this ZIP. Upload **the contents** of the `TTEP-Android` folder to the repository root, including the hidden `.github` folder. Using Git from VS Code is more reliable than the upload page for hidden folders.
2. Push to `main` (or `master`). The build workflow runs automatically, or open Actions → Build TTEP Android APK → Run workflow.
3. Open the successful workflow run, scroll to Artifacts and download `TTEP-APK`. Extract the artifact to obtain `TTEP.apk`.

Example Git commands from the extracted folder (replace YOUR_USERNAME):

```powershell
git init
git add .
git commit -m "TTEP Android fullscreen shell"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/TTEP-Android.git
git push -u origin main
```

This generates an installable debug-signed APK. The CI runner may use a new debug signing key on subsequent runs, so upgrading an existing install can require uninstalling it first. For stable college distribution use a dedicated release signing key and keep it secure; never commit keys or passwords.

## Build locally on Windows

Install Node.js 22 LTS and Android Studio (Ladybug or newer), with Java JDK 21 and Android SDK 35. In SDK Manager install Android SDK Platform 35 and Android SDK Build-Tools 35.0.0. Set JAVA_HOME to a JDK 21 installation and ANDROID_HOME to the installed Android SDK (typically `%LOCALAPPDATA%\Android\Sdk`). Use a new PowerShell terminal after changing environment variables.

```powershell
npm install
npm run android:prepare
cd android
.\gradlew.bat assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`. Rename to `TTEP.apk` if desired. Or run `npm run android:open` from the project root and use Android Studio's Build APK option. If an environment lacks SDK/JDK dependencies, Gradle cannot build until those are installed.

## What is implemented in the source

- Fullscreen immersive Android window, re-applied on resume/focus; system bars can temporarily appear by swipe or when system UI requires them. No browser address bar or extra app toolbar.
- App icon based on the original TTEP logo, including adaptive icon.
- Secure window flag across the entire app: standard Android screenshots, recording and recent-app previews are restricted. External cameras, compromised devices and all cheating cannot be prevented. The exam engine continues to enforce its own server policies.
- Native Capacitor App lifecycle integration so the existing React exam page can receive app-background events. Verify this against the currently deployed website, which may differ from the original project.
- Android back gesture: prevents accidentally navigating away when the original `.secure-exam` element is present; otherwise navigates web history or confirms app exit. This DOM check is only a UX safeguard.
- Capacitor's file chooser for standard HTML file inputs; no broad storage permissions. Test Excel import on a real device. Blob-based PDF and Excel exports in the existing website may need a dedicated native Filesystem/Share integration; they are not guaranteed by the shell.
- HTTPS, no cleartext or mixed-content loading; WebView debugging disabled. No additional arbitrary navigation domains configured.
- In-app targeted notifications use the existing website and Firebase. Background native FCM is optional and requires the setup below.

## Native push setup (optional before building)

1. Open the existing Firebase project `universal-9b6da` → Project settings → Your apps → Add app → Android.
2. Register package `com.techtrooper.ttep` and download **Android** `google-services.json`. The web Firebase config is not a replacement for this file.
3. Local build: put it in this project root before `npm run android:prepare`. GitHub build: add its entire JSON contents as repository secret `GOOGLE_SERVICES_JSON` under Settings → Secrets and variables → Actions. Do not put private service-account keys in the app.
4. Rebuild, sign in and grant notifications when prompted. Use TTEP's existing notification enable action and verify registration, targeting and receipt both in foreground and background on a device. The Firebase backend must be healthy.

## Acceptance checks before college examinations

Test install and launch, login/logout, all three roles, sidebar access on a phone, rotation/cutouts, keyboard, file picker, notification permissions and delivery, slow network/reconnect, strict exam start, answers/save/submit, timer expiry, app switching warnings and screenshot protection. Check that ordinary interactions such as keyboard and app-owned dialogs do not create false warnings. Check your current Firebase billing and deployed Cloud Functions. This shell does not repair backend errors.

## Verification status

Source and configuration were packaged and checked for syntax where local tools permit. Android SDK, Gradle and external dependency downloads were unavailable in the creation environment, so no APK was compiled or device-tested there. GitHub/Android Studio build and device verification are still required. No remote deployment or account access was performed. The live website shell is suitable for internal testing, not a guaranteed production lockdown app.
