# Fajr Academy app (Android, React Native)

The phone app for **students**, **teachers** and **trial students** of Fajr Academy. It is a native React Native app (Expo SDK 58,
React Native 0.88) that signs in to the same server as the website, `https://app.fajracademy.io`, and uses the
same `/api` routes. The one route made for the app is the free trial sign-up (docs/trial-signup-api.md); without it the app
offers the website's booking form and WhatsApp instead. Staff and admin accounts are told to use the website.

| | |
|---|---|
| App name | Fajr Academy |
| Android package | `io.fajracademy.app` |
| Version | set in `app.json` (`expo.version`, `expo.android.versionCode`) |
| Server | `app.json` → `expo.extra.apiUrl` |

## Build the APK

Requirements on the PC: Node 20+, JDK 17, Android SDK (`ANDROID_HOME` set).

```bat
npm install --legacy-peer-deps
npm run build:apk
```

The APK is written to `dist\FajrAcademy-<version>.apk`. The first build takes a long time (it compiles the native
parts); later builds only re-bundle the JavaScript.

Windows limits file paths to 260 characters and the native build goes deeper than that. The project
handles it by itself (`plugins/with-release-signing.js`): native build folders are staged under
`%USERPROFILE%\.fa\cxx`, which can be deleted at any time to force a clean native build.

Other commands: `npm run typecheck` (TypeScript), `npm run export:check` (bundles the JavaScript without a build,
to catch broken imports), `npm run prebuild` (re-creates the `android/` folder from `app.json`).

To release a new version: raise `expo.version` and `expo.android.versionCode` in `app.json`, run
`npm run prebuild`, then `npm run build:apk`.

"Update available" (`src/lib/app-update.ts`, `src/navigation/UpdatePrompt.tsx`): when the app's Play Store page shows a
higher version than the phone has, the app offers the update. It compares `expo.version`, so raise that for every
release, not only `versionCode`. The store's answer is kept for 6 hours and "Later" lasts 24 hours.

The beta was numbered 2.0.0 to 2.0.14; the original version starts again at 1.00 (`versionCode` 36). The app never offers
one of those beta numbers as an update, so do not use them again for a later release. `versionCode` only ever goes up.

## The signing key (back it up)

`signing/fajr-academy-release.keystore` and `signing/keystore.properties` sign every release. Android only
installs an update over an existing app when it is signed with the **same key**, so if this folder is lost,
people must uninstall the app before installing a newer one. Keep a copy somewhere safe and never share it.
The folder is git-ignored on purpose.

## Project layout

```
App.tsx                 providers: safe area, theme, sign-in, toasts
app.json                Expo config (name, package, permissions, plugins)
plugins/                Android build tweaks applied on prebuild (release signing, Windows path limit)
scripts/build-apk.bat   one-step release build
src/
  api/                  client.ts (the one door to the server), session.ts (login token storage), reply-cache.ts
                        (recent answers kept in memory, so a page opened again shows at once while it refreshes)
  auth/                 AuthContext: sign in / out, session restore, role check
  navigation/           Root / Guest / Student / Teacher / Trial navigators, app bar, route names, website-path mapping
  notifications/        bell inbox, on-phone class reminders
  theme/                colours (light + dark), fonts, the sky's colours for each prayer, and the theme switch
  sky/                  the home pages' sky header, which follows the current prayer: SkyScreen, the prayer arc and times
  ui/                   the UI kit every screen is built from; motion.tsx holds the app's one set of timings and
                        transitions (forward slides in from the leading side, back from the other)
  lib/                  formatting + academy-time helpers, files (pick / upload / PDF), device helpers,
                        and logic files copied unchanged from the website
  config/               teacher onboarding steps and community links (copied from the website)
  screens/auth          welcome, login, new password
  screens/guest         open to everyone, no sign-in: Home, Prayer times, Qur'an, Du'a and masala, Our teachers, Check an
                        ID, and the free trial sign-up (docs/trial-signup-api.md)
  screens/shared        used by more than one portal: notifications, appearance, help, recent logins
  screens/student       Home, My classes, Schedule, Ibadah, More; Payments, Certificate, Feedback, Leaderboard, Settings
  screens/teacher       Home, Classes, Schedule, Salary, More; Monthly report, My students, Trial classes, free teaching
                        times, Learning materials, Helpdesk, CEO direct line, Student feedback, Leaderboard,
                        Announcements, Settings
  screens/trial         the trial portal: Home, My trials, Courses, Reviews, Profile, Admission
```

## The look

The design is in docs/design (one PDF of the whole app). Keep to it when adding a page:

- Build from `@/ui` and take every colour from `useTheme()`, so light and dark both work.
- The home pages open with the sky (`SkyScreen`). Tab pages have a large title, other pages a back button and a title. The
  navigator draws the title, so a page never repeats it.
- One main button on a page. Gold only marks something special. No upper-case labels, and no emoji as decoration.
- Dates read "5 Nov 2026" on screen (`formatDate`, `formatDateTime`). PDFs keep the website's wording.
- Fonts are Anek Bangla (Bangla and English) and Amiri (Arabic); icons are Phosphor. The files and their licences are in
  `assets/fonts`. A new icon is added to `src/ui/glyphs.ts`.

## How it relates to the website

- Every screen is the phone version of a page under `/student`, `/teacher` or `/trial` on the website and calls
  the same API route. When a page or route changes on the website, change the matching screen here.
- These files are copies of website files and must be re-copied when the originals change:
  `src/lib/student-dashboard-shared.ts`, `src/lib/teacher-slot-shared.ts`, `src/lib/islamic-data.ts`,
  `src/lib/teacher-profile-helper.ts`, `src/lib/teacher-salary-calculator.ts`, `src/lib/teacher-salary-lock.ts`,
  `src/lib/teacher-assignment-periods.ts`, `src/lib/teacher-today.ts`, `src/lib/teacher-leaderboard.ts`,
  `src/lib/gem-rules.ts`, `src/config/community-links.ts`,
  `src/lib/student-feedback.ts`, `src/config/teacher-onboarding.ts`, `src/lib/trial-config.ts` (the website's
  `lib/trial/config.ts`; when re-copying, keep the `typeof process` guard on `ADMISSION_WHATSAPP`).
  `islamic-data.ts` differs from the website on purpose: the app works out Asr by the Hanafi school (shadow factor 2, the
  website uses 1.5). Keep that line when re-copying.
- On screen the teaching staff are called "Teacher", as on the website.
- Answers are cached in memory only, for up to 10 minutes, and forgotten after any change is saved and on sign-in or
  sign-out. Pass `{ cache: false }` to `useFetch` for forms and amounts to pay.
- Sign-in: the server sets an `auth_token` cookie valid for 7 days. The app stores it encrypted on the phone
  and sends it with each request. When it expires the app returns to the login screen.
- Notifications: the bell shows the same inbox as the website. The website's browser push does not reach a
  phone app (that needs Google's push service); instead the app can set its own reminder 15 minutes before
  each class in the weekly routine (Settings → Notifications).
- Class times, "today" and "this month" follow Bangladesh time (UTC+6) on every phone.
- Trial students sign in with their Trial ID, phone number or email. Paying admission from the trial home screen
  opens SSLCommerz in an in-app browser tab; back in the app, the payment is checked with
  `/api/payment/admission/verify`. Once the student account exists, that reply carries the new student session
  and the app switches straight to the student portal (no second sign-in).
