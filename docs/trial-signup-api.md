# Trial sign-up from the app: its server route

The app's "Free trial" page (`src/screens/guest/TrialSignupScreen.tsx`) lets a visitor make a trial account without the
office, and ask for a first trial class in the same step. Its route is in the website project (`fajracademyerp`), in
`src/app/api/public/trial-signup/route.ts`. It goes live when that project is deployed.

**Until the route is live the app still works:** the page asks `GET /api/public/trial-signup` first, and when the server
does not answer `{ "open": true }` it shows the website's booking form and WhatsApp instead. No app update is needed when
the route goes live.

## Switching it off

Set `TRIAL_SIGNUP_CLOSED=1` in the website's environment. The app then offers the website's booking form and WhatsApp again.

## The contract

| | |
|---|---|
| `GET` | `{ success, open }`. `open` is false while sign-up is switched off. |
| `POST` | Makes the account; with `preferredAt` it also makes a trial request. `201 { success, data: { trialUserId }, requested, message }` |
| Errors | `400` a field is wrong, `403` switched off, `409` the number or email already has an account, `429` too many tries; `message` is shown as it is |

The reply carries no session: the app signs in afterwards through the normal `/api/auth/login`.

## Known limits

- The phone number is not verified (there is no OTP), which the note on the account says. The office should confirm it on
  WhatsApp before scheduling.
- `createTrialUser` moves an open CRM lead with the same number to "trial", as it does for the office.
