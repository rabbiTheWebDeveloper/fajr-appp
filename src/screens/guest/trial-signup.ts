import { apiRaw } from "@/api/client";
import { ADMISSION_WHATSAPP } from "@/lib/trial-config";

/**
 * Making a trial account from the app, without the office: POST /api/public/trial-signup.
 * The server side of this route is described in docs/trial-signup-api.md. Until the server has it, the sign-up page
 * offers the website's booking form and WhatsApp instead.
 */
const SIGNUP_PATH = "/api/public/trial-signup";

/** The website's free trial form, which needs no account */
export const WEBSITE_BOOKING_URL = "https://fajracademy.io/book-trial";
export const POLICY_URLS = {
  terms: "https://fajracademy.io/terms-of-service",
  privacy: "https://fajracademy.io/privacy-policy",
  refund: "https://fajracademy.io/refund-policy",
} as const;
export const TRIAL_WHATSAPP = ADMISSION_WHATSAPP;

export type SignupMode = "book" | "account";

/** GET /api/courses → courses (public) */
export interface PublicCourse {
  _id: string;
  title: string;
  level?: string;
  status?: string;
  isActive?: boolean;
}

export const openCourses = (courses: PublicCourse[] | undefined) => (courses ?? []).filter((c) => c.status === "published" && c.isActive !== false);

export interface SignupInput {
  fullName: string;
  guardianName: string;
  /** With the country code: "+8801712345678" */
  phone: string;
  email: string;
  password: string;
  gender: "male" | "female";
  age: number;
  country: string;
  preferredCourse?: string;
  preferredLanguage: "" | "bangla" | "english";
  preferredTeacherGender: "any" | "male" | "female";
  /** Bangladesh time, "YYYY-MM-DDTHH:mm": also ask for a trial class at this time */
  preferredAt?: string;
  note?: string;
  agree: true;
}

export type SignupState = "open" | "closed" | "unreachable";

/** Whether the server takes sign-ups from the app right now */
export async function signupState(): Promise<SignupState> {
  try {
    const reply = await apiRaw<{ success?: boolean; open?: boolean }>(SIGNUP_PATH, { keepSessionOn401: true, timeoutMs: 12_000 });
    if (reply.ok) return reply.data?.open === true ? "open" : "closed";
    // 4xx: this server does not have the route (yet). 429 and 5xx pass by themselves, so those can be retried.
    return reply.status >= 500 || reply.status === 429 ? "unreachable" : "closed";
  } catch {
    return "unreachable";
  }
}

export interface SignupResult {
  trialUserId: string;
  /** False when a time was asked for but the request could not be saved (the account was still made) */
  requested: boolean;
}

/** Makes the account; throws an Error whose message is fit to show */
export async function signUp(input: SignupInput): Promise<SignupResult> {
  const reply = await apiRaw<{ success?: boolean; message?: string; data?: { trialUserId?: string }; requested?: boolean }>(SIGNUP_PATH, {
    method: "POST",
    body: input,
    keepSessionOn401: true,
  });
  const trialUserId = reply.data?.data?.trialUserId;
  if (!reply.ok || !reply.data?.success || !trialUserId) {
    throw new Error(reply.data?.message || "Could not create your account. Please try again, or message us on WhatsApp.");
  }
  return { trialUserId, requested: reply.data.requested === true };
}
