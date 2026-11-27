# PlaceMate — IGDTUW Placement Companion

PlaceMate is an Expo React Native application backed by Firebase Authentication and Cloud Firestore. It includes student profiles, credit-weighted CGPA, recruitment drives, eligibility checks, application tracking, in-app notifications, coordinator access requests, and a separate administrator console.

## Run the app

```bash
npm install
npx expo start
```

Use Expo Go to test on a phone, or run `npm run web` to test in a browser.

## Firebase setup

The app is configured for the Firebase project `placemate-igdtuw` and uses the `asia-south1` region.

1. Enable **Authentication → Email/Password**.
2. Create a **Cloud Firestore** database.
3. Publish the repository's `firestore.rules`.
4. The app accepts student registration only for `@igdtuw.ac.in` email addresses. Students must verify their email before signing in.
5. Firebase Storage is used only for the existing coordinator Job Description PDF upload. Resume upload/profile functionality has been removed.

## Roles and administrator provisioning

Public signup always creates a student account. It does not expose an administrator or coordinator signup choice.

Coordinator requests and approvals are handled by trusted callable Cloud Functions. Role assignments are enforced through Firebase Authentication custom claims (`admin` and `coordinator`); a role field stored in a client-editable profile is not treated as authorization.

### Provision the two initial administrators

The following accounts are the only initial administrators:

- `janvi076btcse23@igdtuw.ac.in`
- `anjali025btcse23@igdtuw.ac.in`

Create these accounts manually in Firebase Authentication (not through the public signup form). The provisioning script below prints an email-verification link if an account is not yet verified; open the link and rerun the script.

Install and deploy Cloud Functions:

```bash
cd functions
npm install
cd ..
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only functions,firestore:rules
```

**Important:** Firebase Cloud Functions deployment requires the Firebase project's Blaze (pay-as-you-go) plan. Set billing budgets/alerts before enabling it. The callable functions are required for secure in-app coordinator approval and role changes; the client app deliberately cannot grant itself a role.

After the two admin accounts exist and their email addresses are verified, download a service-account key from Firebase Project Settings → Service Accounts. Keep the JSON file outside the repository and never commit it. Then run from the `functions` directory:

```bash
# Windows PowerShell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
node set-admins.js

# macOS / Linux
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account.json"
node set-admins.js
```

The script checks that each account's email is verified, then assigns the `admin` custom claim. It also creates/updates the corresponding Firestore profile document. Re-run it only when intentionally provisioning the initial administrator accounts.

## Role workflows

- Students submit a coordinator request from their Profile page.
- Cloud Functions create the pending request and notify the configured administrators.
- Admins approve or reject requests from the Admin tab.
- Admins can also grant or revoke coordinator access directly for any existing student.
- Approved coordinators keep their student role and see both student and coordinator features.
- Revocation removes only coordinator access; it does not remove the student's account.

## Academic profile and CGPA

Students can add up to eight semester records. Each record contains SGPA (0–10, up to two decimal places) and credits.

`CGPA = sum(SGPA × semester credits) / sum(semester credits)`

CGPA is calculated by the app and is not manually editable. Profile completion requires personal details, branch, backlog details, and all semester results applicable to the student's current year (semesters 1–5 for third year; semesters 1–7 for fourth year). Future semester results are not required for profile completion.

## Firestore collections

- `users/{uid}` — student profile and academic data
- `drives/{driveId}` — published recruitment drives
- `applications/{applicationId}` — application status
- `notifications/{notificationId}` — in-app notifications
- `coordinatorRequests/{requestId}` — coordinator access requests (written by trusted functions; admin-readable)

## Security notes

- Never place a Firebase Admin SDK service-account key in the mobile app or commit it to Git.
- Firestore rules protect role fields from client-side changes.
- Admin/coordinator privileges are based on custom claims set by trusted Admin SDK code.
- Review the Firestore rules and test them with the Firebase Emulator Suite before production use.
- Enrollment-number uniqueness is not currently guaranteed by a trusted transaction; do not treat it as a production-grade uniqueness constraint until server-side enforcement is added.
- Cloud Functions deployment and Firebase Storage availability may require Blaze billing for this project.

## Recent reliability and UI repair (27 Nov 2026)

- Added the missing `watchMyApplications` Firestore listener used by Companies and Tracker.
- Application creation now uses a deterministic student+drive document ID and a Firestore transaction to prevent duplicate applications.
- Drive publishing returns a separate notification-delivery result, so a drive can be reported as published even if alert fan-out fails.
- Drive deletion removes linked application and notification records in batches before deleting the drive document. Test with a disposable drive first; chunked deletion is not a single atomic transaction for very large datasets.
- Student notifications are scoped to the signed-in student's UID.
- Registration now validates password confirmation and rolls back a newly created Auth user if profile setup or verification email setup fails where Firebase permits it.
- Firestore application creation rules now invoke the server-side eligibility check.
- Bottom navigation and shared controls received restrained iOS-inspired spacing, surfaces and selected states.

### Firebase notes

1. Publish the updated `firestore.rules` from this project in Firebase Console → Firestore Database → Rules.
2. Keep `storage.rules` as-is. Core drive/apply/tracker/alert flows do not require Storage.
3. Cloud Functions deployment and the callable admin/coordinator approval workflows still require Blaze. On Spark, do not expose role assignment to the client; provision coordinator roles through a trusted Firebase Admin SDK environment or wait until Functions can be deployed.
4. Notification fan-out currently reads the users collection from the coordinator client and writes student-specific notification documents. Firestore rules restrict this to approved coordinators and prevent students from creating notifications. For a large user base, use a trusted backend/Cloud Function rather than client fan-out.

### Verification status

The source was inspected and patched. A full TypeScript/Expo build and live Firebase/Auth test were not completed in this environment because dependency installation did not finish. Run `npm ci`, `npm run typecheck`, and `npx expo start -c` locally, then test with disposable student/coordinator accounts and a disposable drive before using production data.


## Role visibility and account isolation
- Published company drives are shared listings and are visible to every signed-in role.
- Only a standard student account sees the Apply action. Approved coordinator and admin accounts can view the same drive cards without applying.
- Student profile and application listeners are scoped to the signed-in UID. Auth state clears the prior profile immediately when accounts switch.
- Deleting a drive removes linked application and notification documents before deleting the drive document, so real-time listeners across student, coordinator, and admin accounts remove the associated records.

Coordinator role requests use the `requestCoordinatorRole` callable Cloud Function. The function must be deployed in `asia-south1` and the Firebase project must have billing/Functions enabled. A CORS preflight failure usually means the callable endpoint is not deployed/available or is not configured for the project; it is not fixed by changing Firestore rules.


## Current simplified roles and alerts
- Admin UI, admin custom-claim checks, admin Cloud Functions, and coordinator-request UI have been removed from this build.
- Student and already-approved coordinator roles remain. To provision a coordinator manually, edit that student's `users/{uid}` document in Firestore and set `roles` to `['student','coordinator']` and `coordinatorApproved` to `true`.
- Alerts are now a live feed of published drive documents. Every signed-in account can read the same published drives, so an announcement appears automatically without writing one notification document per user. Deleting a drive removes it from Alerts for everyone.
- Publish the included `firestore.rules` before testing. These rules no longer contain admin access paths.
