# Trial sign-up from the app: the server route it needs

The app's "Free trial" page (`src/screens/guest/TrialSignupScreen.tsx`) lets a visitor make a trial account without the
office, and ask for a first trial class in the same step. The website server (`fajracademyerp`) has everything this
needs except one public route.

**Until the route is live the app still works:** the page asks `GET /api/public/trial-signup` first, and when the server
does not answer `{ "open": true }` it shows the website's booking form and WhatsApp instead. No app update is needed when
the route goes live.

## Before adding it

The route uses the trial system (`src/lib/trial/*`, `src/model/trial-*`), which is on the branch
`revert-35-revert-34-feat/trial-user-system`. That branch has to be merged and deployed first; the trial portal in the
app needs it too.

`/api/public` is already open in `src/proxy.ts`, so the proxy needs no change.

## The contract

| | |
|---|---|
| `GET` | `{ success, open }`. Return `open: false` to switch app sign-ups off. |
| `POST` | Makes the account; with `preferredAt` it also makes a trial request. `201 { success, data: { trialUserId }, requested, message }` |
| Errors | `400` a field is wrong, `409` the number or email already has an account, `429` too many tries; `message` is shown as it is |

The reply carries no session: the app signs in afterwards through the normal `/api/auth/login`.

## `src/app/api/public/trial-signup/route.ts`

```ts
import { dbConnect } from "@/service/mongo";
import { recordAuditLog } from "@/lib/audit-logger";
import { leadPhoneKey } from "@/lib/lead-phone";
import { clientIp, withinRateLimit } from "@/lib/rate-limit-store";
import { TrialSessionModel } from "@/model/trial-session-model";
import { CourseModel } from "@/model/course-model";
import { getUserByEmail } from "@/queries/user-queries";
import { MAX_NOTE, dhakaInputToDate } from "@/lib/trial/config";
import { cleanText, fail, isObjectId, ok, readBody } from "@/lib/trial/server";
import { createTrialUser } from "@/lib/trial/service";

export const dynamic = "force-dynamic";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const IN_USE = "This number already has a Fajr Academy account. Please sign in, or contact us on WhatsApp.";

/** GET: whether visitors may make their own trial account from the app. Set TRIAL_SIGNUP_CLOSED=1 to switch it off. */
export async function GET() {
  return ok({ open: process.env.TRIAL_SIGNUP_CLOSED !== "1" });
}

/**
 * POST { fullName, phone, password, gender, age, agree: true, guardianName?, email?, country?, preferredCourse?,
 *        preferredLanguage?, preferredTeacherGender?, preferredAt?: "YYYY-MM-DDTHH:mm" (Bangladesh time), note? }
 * A visitor makes their own trial account and, with `preferredAt`, asks for a first trial class.
 * Only the fields named here are read, so a visitor can never set the office's own (notes, source, fees, in charge).
 */
export async function POST(request: Request) {
  if (process.env.TRIAL_SIGNUP_CLOSED === "1") return fail("Sign-up is closed right now. Please contact us on WhatsApp.", 403);
  const body = await readBody(request);
  if (!body) return fail("Invalid request body.");
  if (body.agree !== true) return fail("Please agree to the policies to continue.");

  // Everything is checked before the account is made, so a mistake never leaves half a sign-up behind
  let preferredAt: Date | null = null;
  if (body.preferredAt) {
    preferredAt = dhakaInputToDate(body.preferredAt);
    if (!preferredAt) return fail("Choose the day and time you would like your trial.");
    const ahead = preferredAt.getTime() - Date.now();
    if (ahead < HOUR) return fail("Choose a time at least one hour from now.");
    if (ahead > 60 * DAY) return fail("Choose a time within the next two months.");
  }
  const phone = cleanText(body.phone, 30);
  if (!/^\+\d{8,15}$/.test(phone)) return fail("Enter a valid phone number.");

  try {
    if (!(await withinRateLimit(`trial-signup-ip:${clientIp(request)}`, 10, HOUR))) return fail("Too many sign-ups. Please try again in an hour.", 429);
    if (!(await withinRateLimit(`trial-signup-phone:${leadPhoneKey(phone)}`, 5, DAY))) return fail("Too many tries with this number. Please contact us on WhatsApp.", 429);

    await dbConnect();
    let course: string | null = null;
    if (body.preferredCourse) {
      if (!isObjectId(body.preferredCourse) || !(await CourseModel.exists({ _id: body.preferredCourse, status: "published" }))) return fail("Choose a course from the list.");
      course = body.preferredCourse;
    }
    // Stricter than the office: one number, one account. Sign-in by phone opens the newest trial account on a number,
    // so a stranger's sign-up with someone's number would otherwise stand in the way of that person's own sign-in.
    if (await getUserByEmail(phone)) return fail(IN_USE, 409);

    const created = await createTrialUser(
      {
        fullName: body.fullName,
        guardianName: body.guardianName,
        phone,
        whatsappNumber: phone,
        email: body.email,
        password: body.password,
        gender: body.gender,
        age: body.age,
        country: body.country,
        preferredCourse: course,
        preferredLanguage: body.preferredLanguage,
        preferredTeacherGender: body.preferredTeacherGender,
        source: "other",
        notes: "Signed up in the phone app. The phone number has not been verified.",
      },
      null
    );
    // The office's 409 messages name the existing account; a visitor is told only that there is one
    if (!created.ok) return fail(created.detail || /already a student/i.test(created.message) ? IN_USE : created.message, created.status);
    const user = created.user;

    let requested = false;
    if (preferredAt) {
      try {
        await TrialSessionModel.create({
          trialUser: user._id,
          course,
          preferredAt,
          requestNote: cleanText(body.note, MAX_NOTE),
          status: "requested",
          createdVia: "portal",
        });
        requested = true;
      } catch (error) {
        // The account stays; the app says the time was not saved and it can be asked for again in the portal
        console.error("[public/trial-signup] trial request failed:", error);
      }
    }

    await recordAuditLog(request, {
      action: "CREATE",
      resource: "TrialUser",
      resourceId: String(user._id),
      description: `${user.fullName} (${user.trialUserId}) signed up for a trial in the phone app${requested ? " and asked for a trial class" : ""}`,
      actorOverride: { _id: user._id, fullName: user.fullName, email: user.email, role: "trial" },
    });

    return ok({ data: { trialUserId: user.trialUserId }, requested, message: "Your trial account is ready." }, 201);
  } catch (error) {
    console.error("[public/trial-signup] POST failed:", error);
    return fail("Could not create your account. Please try again.", 500, error);
  }
}
```

## Known limits

- The phone number is not verified (there is no OTP), which the note on the account says. The office should confirm it on
  WhatsApp before scheduling.
- `createTrialUser` moves an open CRM lead with the same number to "trial", as it does for the office.
