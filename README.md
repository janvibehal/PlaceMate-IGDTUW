# PlaceMate — IGDTUW Placement Companion

PlaceMate is a placement companion for **IGDTUW students** and **approved Training & Placement coordinators**. It is built with Expo, React Native and TypeScript, and uses Firebase Authentication and Cloud Firestore for account management and placement data.

The project supports three ways to run the app:

- **Web:** Expo web export deployed through Vercel.
- **Android:** Installable APK builds through Expo Application Services (EAS).

# Dowload app from here

link:- https://expo.dev/accounts/janvibehal/projects/placemate/builds/0a501e24-17ae-4432-a990-fe53d3981f7d
<br>
QR:- <p align="center">
  <img src="./PlaceMate QR.png" width="180" alt="PlaceMate Logo"/>
</p>


## Features

### Student features

- Student registration using an IGDTUW email address, followed by email verification.
- Sign-in for verified accounts.
- Student profile with personal and academic details.
- Semester-wise SGPA and credits, with credit-weighted CGPA calculation.
- Published company-drive feed available to signed-in users.
- Eligibility checks based on academic year, CGPA and backlog criteria.
- Apply to eligible drives and view applications in a personal tracker.
- Alerts feed generated from published company drives.
- Unread badge on the Alerts tab.

### Coordinator features

- Approved coordinators can access the Training & Placement workspace.
- Publish company drives with optional role, offer, batch, CGPA, backlog, deadline and recruitment-round details.
- View published drives.
- Delete drives they created, subject to the Firestore security rules.
- An approved coordinator who also has the student role can use student features and apply to eligible drives.

### Authentication and app behavior

- Email/password authentication is provided by Firebase Authentication.
- New accounts must verify their email address before accessing the main app.
- The native Android/iOS Firebase configuration uses React Native persistence backed by AsyncStorage so the signed-in session can be restored after the app is closed and reopened.
- Safe-area layout uses `react-native-safe-area-context` to accommodate device status bars, cutouts and system navigation areas.
- Alerts read-state is stored locally on the current device and separately for each signed-in UID.

## Roles and coordinator provisioning

Public signup creates **student accounts only**. There is no admin screen, public admin signup, in-app coordinator approval workflow, or active coordinator-request workflow in this build.

To grant coordinator access, update the existing user's `users/{uid}` profile through the Firebase Console or another trusted administrative environment. For a coordinator who should also retain student capabilities, the relevant fields are:

```json
{
  "roles": ["student", "coordinator"],
  "coordinatorApproved": true
}
```

Do not allow users to update their own role or coordinator-approval fields from the client. The supplied Firestore rules restrict student profile updates to a small allowlist of profile and academic fields.

**Drive deletion rule:** the current Firestore rules allow an approved coordinator to delete a drive only when that coordinator's UID matches the drive's `createdBy` field. The coordinator UI may display published drives created by other coordinators, but deletion of those drives is denied by the rules.

## Technology stack

- Expo SDK 54
- React Native 0.81
- React 19
- TypeScript
- Firebase JS SDK 12
- Firebase Authentication
- Cloud Firestore
- Firebase Storage rules (JD document upload is currently unavailable in the app's Firebase Spark-plan flow)
- AsyncStorage
- `react-native-safe-area-context`
- Expo EAS Build
- Vercel for the web deployment

## Requirements

- Node.js LTS
- npm
- Git
- An Expo account for EAS cloud builds
- A Firebase project with Email/Password Authentication and Cloud Firestore enabled

## Setup and run locally

Clone the repository and install the locked dependencies:

```bash
git clone https://github.com/janvibehal/PlaceMate-IGDTUW.git
cd PlaceMate-IGDTUW
npm ci
```

Create a `.env` file in the project root. The values should come from the Firebase project's Web App configuration for the `placemate-igdtuw` project:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=placemate-igdtuw.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=placemate-igdtuw
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=placemate-igdtuw.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_firebase_web_app_id
```

Do not commit `.env`. It is listed in `.gitignore`.

> **Note about `EXPO_PUBLIC_`:** Expo inlines these variables into the client-side web/mobile bundle. They are configuration values, not private secrets. Firebase API keys are intended to identify a Firebase project in client apps; protect data with Firebase Authentication and Firestore/Storage security rules. Never put service-account private keys or other server credentials in `EXPO_PUBLIC_` variables.

Run the checks:

```bash
npm run typecheck
npx expo-doctor
```

Start the Expo development server:

```bash
npx expo start -c
```

Run the web version:

```bash
npx expo start --web
```

## Firebase configuration

The Firebase project used by this app is `placemate-igdtuw`.

### Firebase client configuration files

The project uses platform-specific Firebase initialization:

- `src/lib/firebase.ts` — web Firebase initialization.
- `src/lib/firebase.native.ts` — native Android/iOS Firebase initialization, including AsyncStorage-backed authentication persistence.

Both configurations read the same `EXPO_PUBLIC_FIREBASE_*` environment variables. Keep the variable names consistent across local development, Vercel and EAS.

### Firebase Console checklist

1. Open Firebase Console and select `placemate-igdtuw`.
2. Under **Authentication → Sign-in method**, enable **Email/Password**.
3. Under **Authentication → Settings → Authorized domains**, include `localhost` and the production Vercel hostname (and custom domain, if used).
4. Confirm Cloud Firestore is created and the correct rules are published.
5. Confirm the Firebase Storage service and rules only if Storage features are enabled for the project.

### Environment variables by deployment target

The same six variables must be configured separately in each environment that builds the app:

| Environment | Where to configure |
|---|---|
| Local development | Root `.env` file |
| Web deployment | Vercel → Project → Settings → Environment Variables |
| Android preview APK | Expo Dashboard → Project → Environment Variables → `preview` |
| Android production AAB | Expo Dashboard → Project → Environment Variables → `production` |

For Vercel and EAS, add all six names:

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`

These variables are public client configuration. Use the environment-variable visibility option supported for public-prefixed variables (Vercel calls this **Config**). A local `.env` file is not automatically uploaded to Vercel or Expo's cloud build service.

### Firestore collections

- `users/{uid}` — student profile, academic information and coordinator role fields.
- `drives/{driveId}` — published company drives.
- `applications/{applicationId}` — student applications, using a deterministic student-and-drive ID.
- `notifications/{notificationId}` — legacy notification records; new drive announcements are read from the shared `drives` collection.
- `coordinatorRequests/{requestId}` — retained for legacy compatibility; the coordinator-request workflow is not active in this build.

### Alerts and unread badge behavior

- The Alerts screen listens to published drives in real time.
- The red badge counts currently published drive IDs that are not in the current account's local read list.
- Opening Alerts marks the currently loaded published drives as read.
- A drive published after Alerts is closed increments the badge.
- Deleting a drive removes it from the feed and therefore from the unread count.
- Read state is stored in AsyncStorage on the current device, separately per signed-in UID. It is not synchronized across devices or browsers. Clearing app/browser storage resets that device's read state.

## Deploy the web app with Vercel

The web version is built from the Expo web export.

### 1. Import the GitHub repository

1. Sign in to Vercel.
2. Choose **Add New → Project**.
3. Import `janvibehal/PlaceMate-IGDTUW`.
4. Use these build settings:

| Setting | Value |
|---|---|
| Framework Preset | Other |
| Install Command | `npm ci` |
| Build Command | `npx expo export --platform web` |
| Output Directory | `dist` |

### 2. Configure Vercel environment variables

Under **Project → Settings → Environment Variables**, add all six `EXPO_PUBLIC_FIREBASE_*` variables and select the required environments (Production, Preview and Development).

Save the variables and redeploy. A new deployment is required for changed environment variables to be included in the build.

### 3. Authorize the production domain in Firebase

After Vercel provides the deployed hostname:

1. Open Firebase Console → Authentication → Settings → Authorized domains.
2. Add the exact Vercel hostname, without `https://` or a path. The current known deployment hostname is `placemateigdtuw.vercel.app`.
3. Add the custom hostname too if a custom domain is configured.
4. Test email/password sign-in and email-verification flows on the deployed site.

### 4. Publish Firestore rules

Deploying the website does **not** deploy Firebase security rules. Review and publish the repository's `firestore.rules` in Firebase Console → Firestore Database → Rules.

Alternatively, with Firebase CLI configured for the correct project:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project placemate-igdtuw
```

Deploy Storage rules only when the Storage service and related app feature are enabled:

```bash
firebase deploy --only storage --project placemate-igdtuw
```

### 5. Update the website

Push commits to the GitHub branch connected to Vercel. Vercel automatically builds and deploys the updated web app. To deploy manually:

```bash
npx expo export --platform web
npx vercel --prod
```

## Build the Android app with Expo EAS

The EAS project is already linked:

- Expo account: `janvibehal`
- EAS project: `@janvibehal/placemate`
- EAS project ID: `6eb22638-9c59-45cd-9b73-049b7d5dd62b`
- Android package ID: `com.igdtuw.placemate`

Keep the Android package ID unchanged after creating the app in Google Play Console.

### EAS configuration

The current `eas.json` contains these build profiles:

- `development` — internal development-client build.
- `preview` — internal Android APK build.
- `production` — store-oriented production build (Android defaults to AAB when no APK build type is specified).

The preview profile is configured as an APK:

```json
{
  "preview": {
    "distribution": "internal",
    "environment": "preview",
    "android": {
      "buildType": "apk"
    }
  }
}
```

### 1. Log in to EAS

Install the CLI if needed and log in:

```bash
npm install -g eas-cli
eas login
eas whoami
```

The project has already been configured with `eas build:configure`; do not need to run that command again unless reconfiguring EAS.

### 2. Build an APK for direct installation

Make sure all six Firebase variables exist in the Expo `preview` environment, then run from the project root:

```bash
eas build --platform android --profile preview
```

Use the generated build link to download and install the APK on Android devices. This build is suitable for direct sharing/testing; it is not the normal Play Store upload artifact.

### 3. Build an AAB for Google Play

Make sure all six Firebase variables exist in the Expo `production` environment, then run:

```bash
eas build --platform android --profile production
```

Download the generated `.aab` and upload it to Google Play Console. For a first Play Store release, start with an internal-testing track and complete the Play Console app-content, privacy, data-safety and store-listing requirements before applying for production release.

### 4. Updating installed Android apps

Pushing code to GitHub updates the Vercel web deployment, but it does not replace code inside an already-installed APK. For native or bundled app changes, create a new EAS build and distribute it through the chosen channel. Expo EAS Update can later be configured for compatible JavaScript/assets-only updates; changes requiring native code or native configuration still need a new binary build.

## Before sharing PlaceMate

Test with separate disposable accounts:

1. Register a student account with an IGDTUW email address.
2. Verify the email and sign in.
3. Close and reopen the native app; confirm the session is restored.
4. Confirm each student sees their own profile and tracker data.
5. Provision a test coordinator using the trusted Firestore role update described above.
6. Publish a test drive as that coordinator.
7. Confirm students see the drive in Companies and Alerts.
8. Apply as an eligible student and confirm the application appears in that student's Tracker.
9. Confirm a coordinator can delete a drive they created and that its linked applications are removed.
10. Check the layout on Android devices with different screen sizes, status bars, cutouts and navigation modes.

Do not test destructive deletion against real placement data.

## Known limitations

- Coordinator provisioning is manual; there is no in-app admin approval workflow in this build.
- Under the current Firestore rules, only the coordinator who created a drive can delete that drive.
- Drive deletion removes linked application records in batches before deleting the parent drive; very large deletions are not one atomic transaction.
- Alerts read-state is local to each browser/device and is not synchronized across devices.
- The app currently displays that JD PDF upload is unavailable in its Firebase Spark-plan flow.
- The web deployment does not itself deploy Firebase rules or enable Firebase services.
- `.env` must remain local and uncommitted; configure the same public Firebase variables separately in Vercel and Expo EAS environments.
- Run `npm run typecheck`, `npx expo-doctor`, and the manual Firebase tests above before distributing a build.

## Useful links

- [PlaceMate GitHub repository](https://github.com/janvibehal/PlaceMate-IGDTUW)
- [Firebase Console](https://console.firebase.google.com/project/placemate-igdtuw)
- [Vercel Dashboard](https://vercel.com/dashboard)
- [Expo Dashboard](https://expo.dev/accounts/janvibehal/projects/placemate)
- [Expo EAS Build documentation](https://docs.expo.dev/build/introduction/)
