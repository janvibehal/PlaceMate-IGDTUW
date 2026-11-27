# PlaceMate — IGDTUW Placement Companion

PlaceMate is an Expo + React Native application for IGDTUW students and approved placement coordinators. It uses Firebase Authentication and Cloud Firestore.

## Current features

- Student registration with an IGDTUW email address and email verification.
- Student profile and academic records, including credit-weighted CGPA.
- Shared recruitment-drive feed visible to all signed-in accounts.
- Eligibility checks based on year, CGPA and backlog criteria.
- Student applications and a personal application tracker.
- Alerts feed built from published drives.
- Red unread-count badge on the Alerts tab. The badge counts published drives not yet opened in Alerts; opening Alerts marks the currently published drives as read.
- Coordinator workspace for publishing and deleting drives.
- Approved coordinators retain student access and can apply if eligible.

## Roles in this build

There is no admin screen, admin role, admin custom-claim workflow, or coordinator-request workflow in this version.

Public signup creates student accounts only. To grant coordinator access, provision the existing student's Firestore profile through the Firebase Console or another trusted administrative environment.

For `users/{uid}`, set:

```json
{
  "roles": ["student", "coordinator"],
  "coordinatorApproved": true
}
```

Do not allow users to edit these role fields from the client. The provided Firestore rules restrict profile updates to ordinary profile/academic fields.

## Requirements

- Node.js LTS
- npm
- Expo CLI through `npx`
- A Firebase project with Email/Password Authentication and Cloud Firestore enabled

## Run locally

From the project root:

```bash
npm ci
npm run typecheck
npx expo start -c
```

For the browser:

```bash
npx expo start --web
```

For a phone, scan the Expo QR code with Expo Go. Test the web and mobile layouts separately before release.

## Firebase setup

This source is configured for the Firebase project `placemate-igdtuw`.

1. In Firebase Console, open **Authentication → Sign-in method** and enable **Email/Password**.
2. In **Authentication → Settings → Authorized domains**, ensure `localhost` and your production web domain are listed.
3. Create/confirm the Cloud Firestore database.
4. Open **Firestore Database → Rules** and publish the `firestore.rules` file included here.
5. If the project uses Firebase Storage for JD PDFs, publish `storage.rules` and verify Storage is enabled for the Firebase project. Storage availability and billing requirements depend on the Firebase plan and current Firebase terms.

The app's Firebase web configuration is in `src/lib/firebase.ts`. Firebase web API keys identify the project; Firestore and Storage security must be enforced by Firebase Rules, not by hiding the API key.

### Firestore collections

- `users/{uid}` — student profile, academic information and coordinator role fields.
- `drives/{driveId}` — published company drives. All signed-in users can read published drives.
- `applications/{applicationId}` — student applications, using a deterministic student-and-drive ID.
- `notifications/{notificationId}` — legacy notification records. New drive announcements are read from the shared `drives` collection.
- `coordinatorRequests/{requestId}` — retained only for legacy compatibility; coordinator request workflow is not active in this build.

### Alerts and unread badge behaviour

- The Alerts tab listens to published drives in real time.
- The red badge counts currently published drive IDs that are not in the account's local read list.
- Opening Alerts marks all currently loaded published drives as read.
- A drive published after Alerts is closed increments the badge.
- Deleting a drive removes it from the feed and therefore from the unread count.
- Read state is stored in AsyncStorage on the current device, separately per signed-in UID. It is not synchronized across devices or browsers. Clearing app/browser storage resets that device's read state.

## Deploy the web app (Vercel)

The simplest way to make the browser version available through a public URL is to deploy the Expo web export to Vercel.

### 1. Push the project to GitHub

Commit and push the complete project, including `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `src/`, `firestore.rules`, and `storage.rules`.

Do not commit service-account JSON files, private keys, or local `.env` files.

### 2. Deploy to Vercel

1. Sign in to Vercel and choose **Add New → Project**.
2. Import the PlaceMate GitHub repository.
3. Configure:
   - **Framework Preset:** Other
   - **Install Command:** `npm ci`
   - **Build Command:** `npx expo export --platform web`
   - **Output Directory:** `dist`
4. Deploy.
5. Open the generated Vercel URL and test registration, sign-in, drive visibility, applying, tracker and Alerts.

You can also deploy from a terminal after installing the Vercel CLI:

```bash
npm install
npx expo export --platform web
npx vercel
```

Follow the Vercel prompts and select `dist` as the output directory if asked. For production deployment:

```bash
npx vercel --prod
```

### 3. Authorize the production domain in Firebase

After Vercel gives you a URL:

1. Open Firebase Console → Authentication → Settings → Authorized domains.
2. Add the exact Vercel hostname, for example `your-project.vercel.app` (without `https://` or a path).
3. If using a custom domain, add that hostname too.
4. Reload the deployed app and test email/password sign-in and verification flows.

### 4. Publish Firestore rules

The deployed frontend uses the live Firebase project immediately; deploying the website does not publish Firestore rules.

In Firebase Console → Firestore Database → Rules, publish the contents of this repository's `firestore.rules`. Alternatively, with Firebase CLI configured for the correct project:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project placemate-igdtuw
```

Only deploy Storage rules if Storage is configured and the app uses the JD upload feature:

```bash
firebase deploy --only storage --project placemate-igdtuw
```

### 5. Update the live site after code changes

Commit and push changes to the connected GitHub branch. Vercel will automatically build and deploy again. If deploying manually, run:

```bash
npx expo export --platform web
npx vercel --prod
```

## Optional: build a mobile app

The current deployment steps publish the web app, not an installable Android/iOS binary. For native app builds, configure Expo Application Services (EAS), then use:

```bash
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android
```

An iOS build requires the appropriate Apple Developer account and signing setup.

## Before sharing the live URL

Test with separate disposable accounts:

1. Register and verify two student accounts.
2. Confirm each account sees its own profile and tracker data.
3. Provision a test coordinator using the trusted Firestore role update described above.
4. Publish a test drive as coordinator.
5. Confirm both students see the drive and the Alerts badge increments.
6. Open Alerts and confirm the badge clears.
7. Publish another drive and confirm the badge increments again.
8. Apply as an eligible student and confirm the application appears only in that student's Tracker.
9. Delete the test drive and confirm it disappears from Companies and Alerts for all accounts.

Do not test destructive deletion against real placement data.

## Known limitations

- The Alerts unread/read state is local to each browser/device, not synchronized across devices.
- The red badge counts unread published drives, not per-user notification documents.
- Drive deletion removes linked application records in batches before deleting the drive. Very large deletions are not one atomic transaction.
- Coordinator provisioning is manual in this build; there is no in-app admin approval flow.
- The web deployment does not itself deploy Firebase rules or enable Firebase services.
- Run `npm run typecheck` and complete the manual Firebase tests above before sharing the app with users.
