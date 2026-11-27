# PlaceMate — Expo + Firebase MVP

A React Native Android/iOS placement app with student profiles, credit-weighted CGPA, resume upload, company drives, rule-based eligibility, in-app notifications and coordinator-managed application status.

## 1. Prerequisites
- Node.js LTS
- Expo Go on your phone (or Android Studio / Xcode for simulators)
- A Firebase project

## 2. Install and run
```bash
npm install
npx expo start
```
Scan the QR code with Expo Go. For an Android emulator use `npm run android`; for iOS simulator use `npm run ios` (macOS required).

## 3. Configure Firebase
1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a **Web app** in Project settings and copy its config.
3. Replace the placeholder values in `src/lib/firebase.ts`.
4. Enable **Authentication → Email/Password**.
5. Create a **Cloud Firestore** database.
6. Enable **Storage**.
7. Publish `firestore.rules` in Firestore Rules and `storage.rules` in Storage Rules.

For a real college-only release, set `COLLEGE_EMAIL_DOMAIN` in `src/screens/AuthScreen.tsx` to your institution's domain. The current default accepts any email for prototype testing. Firebase email/password auth verifies account credentials, but this MVP does not yet send a separate email-verification link.

## 4. Coordinator approval
Registration allows a user to request the T&P Coordinator role, but the account is not trusted automatically. To approve a coordinator for the MVP, use Firebase Console → Firestore → `users` → that user's UID document and set:
```json
{ "coordinatorApproved": true }
```
The role must remain `coordinator`. The Firestore rules prevent the user from approving themselves through the app. For production, move approval to a trusted Cloud Function or admin-only backend and use custom claims.

## 5. CGPA logic
Each semester stores `semester`, `sgpa`, and `credits`. CGPA is:
`sum(SGPA × semester credits) / sum(semester credits)`.
The app does not accept a manually entered CGPA. For 3rd year, profile entry is limited to semesters 1–5; for 4th year, semesters 1–7. Only semesters actually completed should be added. Confirm the exact academic rule and credit basis with your university before using this for official eligibility decisions.

## 6. MVP behaviour
- Students can view eligible and ineligible published drives, with reasons.
- Eligible notifications are created when a coordinator publishes a drive.
- Students can add a drive to their tracker as `Interested`.
- Coordinators can update application status.
- Coordinator accounts also retain student profile and company browsing features.

## 7. Known MVP limitations / next steps
- In-app notifications only; push notifications are not configured.
- Coordinator approval is a manual Firebase Console action.
- Enrollment-number uniqueness should be enforced through a trusted backend transaction before production.
- This version uses a basic application list; add student name/enrollment joins and filters for coordinator workflows.
- Company and process dates are text fields; add date/time pickers and deadline validation before release.
- Email verification, password reset UI, audit logs, drive editing, and automated cleanup are not included.
- The `applications` collection currently permits a student's initial `Interested` entry and coordinator status changes. Review and tighten rules for a production launch.

## 8. Suggested Firebase collections
- `users/{uid}` — student identity and academic profile
- `drives/{driveId}` — company recruitment drives and rounds
- `applications/{uid_driveId}` — application status
- `notifications/{notificationId}` — targeted in-app alerts

## 9. Important security note
Never put Firebase Admin SDK credentials or service-account JSON in the mobile app. Client-side Firebase config is expected to be public; security must come from Authentication, Firestore/Storage Rules, App Check, and trusted server-side role management.


## Branding

The app uses the IGDTUW green-and-white color scheme. The primary brand color is `#035600`. Replace the root-level `logo.png` file with the official IGDTUW logo (keep the exact filename `logo.png`). The logo is used on the login/register screen and the signed-in app header.
# PlaceMate-IGDTUW
