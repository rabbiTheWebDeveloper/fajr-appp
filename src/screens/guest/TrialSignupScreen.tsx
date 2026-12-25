import React, { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { StackActions, useNavigation } from "@react-navigation/native";

import { errorMessage } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { openInApp, openWhatsApp, successFeedback, warningFeedback } from "@/lib/device";
import { DIAL_CODES, fullPhoneNumber } from "@/lib/dial-codes";
import { academyDateKey, formatDate, formatTime12, shiftDateKey } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { dhakaInputToDate } from "@/lib/trial-config";
import { useRouteParams } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { POLICY_URLS, TRIAL_WHATSAPP, WEBSITE_BOOKING_URL, openCourses, signUp, signupState, type PublicCourse, type SignupMode, type SignupResult, type SignupState } from "@/screens/guest/trial-signup";
import { localPreview } from "@/screens/trial/shared";
import { LEAD_MINUTES, MAX_DAYS_AHEAD } from "@/screens/trial/TrialSheets";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, Checkbox, DateField, ErrorState, FadeIn, Field, IconChip, Input, LoadingView, Row, Screen, Segmented, Select, T, TimeField, toast } from "@/ui";

const MIN_PASSWORD = 6;
const AGE_MIN = 3;
const AGE_MAX = 90;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY = {
  fullName: "",
  guardianName: "",
  age: "",
  gender: "" as "" | "male" | "female",
  iso: "BD",
  phone: "",
  email: "",
  courseId: "",
  date: "",
  time: "",
  language: "bangla" as "bangla" | "english",
  teacherGender: "any" as "any" | "male" | "female",
  note: "",
  password: "",
  agree: false,
};
type Form = typeof EMPTY;
type Errors = Partial<Record<keyof Form, string>>;

/** Go to the login page: back to it when it is underneath, otherwise in place of this one, so the two never pile up */
function useOpenLogin() {
  const navigation = useNavigation();
  return useCallback(() => navigation.dispatch(StackActions.popTo("GuestLogin")), [navigation]);
}

/** The server does not take sign-ups from the app: the website's booking form and WhatsApp do the same job */
function OtherWays() {
  const { tr } = useGuestLang();
  const openLogin = useOpenLogin();
  return (
    <Screen>
      <Card padding={20}>
        <View style={{ gap: 14 }}>
          <IconChip icon="calendar" tone="success" size={48} />
          <View style={{ gap: 6 }}>
            <T variant="h2" style={{ lineHeight: 30, letterSpacing: 0 }}>
              {tr("ফ্রি ট্রায়াল ক্লাস বুক করুন", "Book your free trial class")}
            </T>
            <T color="muted" style={{ lineHeight: 23 }}>
              {tr(
                "ওয়েবসাইটের ফর্মে এক মিনিটেই বুক করা যায়। এরপর আমাদের টিম হোয়াটসঅ্যাপে সময় নিশ্চিত করে আপনার ট্রায়াল আইডি ও পাসওয়ার্ড দেবে।",
                "Booking on our website takes about a minute. Our team then confirms the time on WhatsApp and gives you your Trial ID and password."
              )}
            </T>
          </View>
          <Button title={tr("ওয়েবসাইটে বুক করুন", "Book on the website")} icon="calendar" variant="navy" size="lg" block onPress={() => void openInApp(WEBSITE_BOOKING_URL)} />
          <Button
            title={tr("হোয়াটসঅ্যাপে বুক করুন", "Book on WhatsApp")}
            icon="message-circle"
            variant="success"
            size="lg"
            block
            onPress={() => void openWhatsApp(TRIAL_WHATSAPP, "Assalamu Alaikum, I would like to book a free trial class at Fajr Academy.")}
          />
          <Button title={tr("ট্রায়াল আইডি আছে? লগইন করুন", "Have a Trial ID? Sign in")} variant="ghost" block onPress={openLogin} />
        </View>
      </Card>
    </Screen>
  );
}

/** The account exists but signing in to it failed (the connection dropped at that moment): never offer the form again */
function AccountReady({ result, booked }: { result: SignupResult; booked: boolean }) {
  const { tr } = useGuestLang();
  const openLogin = useOpenLogin();
  return (
    <Screen>
      <Card padding={20}>
        <View style={{ gap: 14 }}>
          <IconChip icon="check" tone="success" size={48} />
          <T variant="h2" style={{ lineHeight: 30, letterSpacing: 0 }}>
            {tr("আপনার অ্যাকাউন্ট তৈরি হয়েছে", "Your account is ready")}
          </T>
          <T style={{ lineHeight: 23 }}>
            {tr("আপনার ট্রায়াল আইডি", "Your Trial ID is")}{" "}
            <T variant="bodyStrong" selectable>
              {result.trialUserId}
            </T>
            {tr("। এই আইডি ও আপনার পাসওয়ার্ড দিয়ে লগইন করুন।", ". Sign in with it and the password you chose.")}
          </T>
          {booked && !result.requested ? (
            <Banner tone="warning" message={tr("ট্রায়ালের সময়টি সেভ হয়নি। লগইন করে আবার সময় বেছে নিন।", "Your trial time was not saved. Please choose it again after signing in.")} />
          ) : null}
          <Button title={tr("লগইন করুন", "Sign in")} icon="log-in" variant="navy" size="lg" block onPress={openLogin} />
        </View>
      </Card>
    </Screen>
  );
}

/** Make a trial account, with or without asking for the first trial class, and go straight into the trial portal */
function SignupForm({ initialMode, initialCourse }: { initialMode: SignupMode; initialCourse: string }) {
  const { c } = useTheme();
  const { tr } = useGuestLang();
  const { signIn } = useAuth();
  const openLogin = useOpenLogin();
  const { data } = useFetch<{ courses?: PublicCourse[] }>("/api/courses", { limit: 50 }, { refetchOnFocus: false });

  const [mode, setMode] = useState<SignupMode>(initialMode);
  const [form, setForm] = useState<Form>({ ...EMPTY, courseId: initialCourse });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SignupResult | null>(null);

  const booking = mode === "book";
  const courses = openCourses(data?.courses).map((course) => ({ value: course._id, label: course.title }));
  const preferredAt = form.date && form.time ? `${form.date}T${form.time}` : "";
  const preview = preferredAt ? localPreview(preferredAt) : null;
  const now = Date.now();

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFailure("");
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  };

  const validate = (): Errors => {
    const found: Errors = {};
    const age = Number(form.age);
    if (form.fullName.trim().length < 2) found.fullName = tr("শিক্ষার্থীর নাম লিখুন।", "Enter the student's name.");
    if (!/^\d+$/.test(form.age) || age < AGE_MIN || age > AGE_MAX) found.age = tr("বয়স ৩ থেকে ৯০-এর মধ্যে দিন।", "Enter an age from 3 to 90.");
    if (!form.gender) found.gender = tr("একটি বেছে নিন।", "Choose one.");
    if (!fullPhoneNumber(form.iso, form.phone)) found.phone = tr("সঠিক হোয়াটসঅ্যাপ নম্বর দিন।", "Enter a valid WhatsApp number.");
    if (form.email.trim() && !EMAIL.test(form.email.trim())) found.email = tr("সঠিক ইমেইল দিন, অথবা খালি রাখুন।", "Enter a valid email, or leave it empty.");
    if (form.password.length < MIN_PASSWORD) found.password = tr("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "Use at least 6 characters.");
    if (!form.agree) found.agree = tr("এগিয়ে যেতে শর্তগুলোতে সম্মতি দিন।", "Please agree to the policies to continue.");
    if (booking) {
      if (!form.date) found.date = tr("দিন বেছে নিন।", "Choose a day.");
      if (!form.time) found.time = tr("সময় বেছে নিন।", "Choose a time.");
      const at = preferredAt ? dhakaInputToDate(preferredAt) : null;
      if (at && at.getTime() < Date.now() + 60 * 60_000) found.time = tr("অন্তত এক ঘণ্টা পরের সময় দিন।", "Choose a time at least one hour from now.");
    }
    return found;
  };

  const submit = async () => {
    if (busy) return;
    setFailure("");
    const found = validate();
    setErrors(found);
    const phone = fullPhoneNumber(form.iso, form.phone);
    if (Object.keys(found).length || !phone || !form.gender) {
      warningFeedback();
      setFailure(tr("লাল চিহ্নিত ঘরগুলো ঠিক করুন।", "Please check the fields marked in red."));
      return;
    }
    setBusy(true);
    let made: SignupResult;
    try {
      made = await signUp({
        fullName: form.fullName.trim(),
        guardianName: form.guardianName.trim(),
        phone,
        email: form.email.trim(),
        password: form.password,
        gender: form.gender,
        age: Number(form.age),
        country: DIAL_CODES.find((d) => d.iso === form.iso)?.country ?? "",
        preferredCourse: form.courseId || undefined,
        // Asked only when booking: without a trial time these were never on screen
        preferredLanguage: booking ? form.language : "",
        preferredTeacherGender: booking ? form.teacherGender : "any",
        ...(booking ? { preferredAt, note: form.note.trim() } : {}),
        agree: true,
      });
    } catch (e) {
      setFailure(errorMessage(e));
      setBusy(false);
      return;
    }
    successFeedback();
    try {
      // On success the app switches to the trial portal and this screen goes away
      await signIn(made.trialUserId, form.password);
      if (booking && !made.requested) toast.error(tr("অ্যাকাউন্ট হয়েছে, তবে ট্রায়ালের সময় সেভ হয়নি। আবার সময় বেছে নিন।", "Your account is ready, but the trial time was not saved. Please request it again."));
      else toast.success(tr(`স্বাগতম! আপনার ট্রায়াল আইডি ${made.trialUserId}`, `Welcome! Your Trial ID is ${made.trialUserId}`));
    } catch {
      setResult(made);
      setBusy(false);
    }
  };

  const askOnWhatsApp = () => {
    const course = courses.find((item) => item.value === form.courseId)?.label;
    // Everything but the password
    const lines = [
      "Assalamu Alaikum, I would like to take a free trial class at Fajr Academy.",
      form.fullName.trim() && `Student: ${form.fullName.trim()}`,
      form.age && `Age: ${form.age}`,
      course && `Course: ${course}`,
      booking && preferredAt && `Preferred time (Bangladesh): ${formatDate(form.date, "weekday")}, ${formatTime12(form.time)}`,
    ];
    void openWhatsApp(TRIAL_WHATSAPP, lines.filter(Boolean).join("\n"));
  };

  if (result) {
    return (
      <FadeIn style={{ flex: 1 }}>
        <AccountReady result={result} booked={booking} />
      </FadeIn>
    );
  }

  return (
    <Screen>
      <Segmented<SignupMode>
        value={mode}
        onChange={(next) => {
          if (busy) return;
          setMode(next);
          setFailure("");
        }}
        options={[
          { value: "book", label: tr("ফ্রি ট্রায়াল বুকিং", "Book a trial"), icon: "calendar" },
          { value: "account", label: tr("শুধু অ্যাকাউন্ট", "Account only"), icon: "user-plus" },
        ]}
      />
      <T variant="small" color="muted" style={{ lineHeight: 20 }}>
        {booking
          ? tr("আপনার অ্যাকাউন্ট খুলে ট্রায়াল ক্লাসের অনুরোধ পাঠানো হবে। শিক্ষক ও সময় আমরা নিশ্চিত করব।", "We will create your account and send your trial request. Our team confirms the instructor and time.")
          : tr("এখন অ্যাকাউন্ট খুলুন; ট্রায়াল ক্লাস পরে অ্যাপ থেকেই বুক করতে পারবেন।", "Create your account now and book a trial class from the app later.")}
      </T>

      <Card>
        <View style={{ gap: 14 }}>
          <T variant="title">{tr("শিক্ষার্থীর তথ্য", "Student")}</T>
          <Input label={tr("শিক্ষার্থীর নাম", "Student's name")} required value={form.fullName} onChangeText={(v) => set("fullName", v)} error={errors.fullName} maxLength={120} autoComplete="name" icon="user" />
          <Row gap={10} align="flex-start">
            <Input label={tr("বয়স", "Age")} required value={form.age} onChangeText={(v) => set("age", v.replace(/\D/g, ""))} error={errors.age} keyboardType="number-pad" maxLength={2} containerStyle={{ flex: 2 }} />
            <Field label={tr("ছেলে না মেয়ে", "Gender")} required error={errors.gender} style={{ flex: 3 }}>
              <Segmented<Form["gender"]>
                value={form.gender}
                onChange={(v) => set("gender", v)}
                options={[
                  { value: "male", label: tr("ছেলে", "Male") },
                  { value: "female", label: tr("মেয়ে", "Female") },
                ]}
              />
            </Field>
          </Row>
          <Input label={tr("অভিভাবকের নাম (ঐচ্ছিক)", "Guardian's name (optional)")} value={form.guardianName} onChangeText={(v) => set("guardianName", v)} maxLength={120} icon="users" />
          <Select label={tr("কোর্স", "Course")} value={form.courseId} options={courses} onChange={(v) => set("courseId", v)} placeholder={tr("এখনো ঠিক করিনি", "Not sure yet")} clearValue="" icon="book-open" />
        </View>
      </Card>

      {booking ? (
        <Card>
          <View style={{ gap: 14 }}>
            <T variant="title">{tr("পছন্দের দিন ও সময়", "Preferred day and time")}</T>
            <View style={{ gap: 6 }}>
              <Row gap={10} align="flex-start">
                <DateField
                  label={tr("দিন", "Day")}
                  required
                  value={form.date}
                  onChange={(v) => set("date", v)}
                  error={errors.date}
                  min={academyDateKey(now + LEAD_MINUTES * 60_000)}
                  max={shiftDateKey(academyDateKey(now), MAX_DAYS_AHEAD - 1)}
                  placeholder={tr("দিন বাছুন", "Choose a day")}
                  containerStyle={{ flex: 1 }}
                />
                <TimeField label={tr("সময়", "Time")} required value={form.time} onChange={(v) => set("time", v)} error={errors.time} placeholder={tr("সময় বাছুন", "Choose a time")} containerStyle={{ flex: 1 }} />
              </Row>
              <T variant="caption" color="muted">
                {tr("বাংলাদেশ সময় (GMT+6)", "Bangladesh time (GMT+6)")}
                {preview ? tr(` · আপনার ওখানে ${preview}`, ` · that is ${preview} where you are`) : ""}
              </T>
            </View>
            <Field label={tr("ক্লাসের ভাষা", "Teaching language")}>
              <Segmented<Form["language"]>
                value={form.language}
                onChange={(v) => set("language", v)}
                options={[
                  { value: "bangla", label: "বাংলা" },
                  { value: "english", label: "English" },
                ]}
              />
            </Field>
            <Field label={tr("শিক্ষক", "Instructor")}>
              <Segmented<Form["teacherGender"]>
                value={form.teacherGender}
                onChange={(v) => set("teacherGender", v)}
                options={[
                  { value: "any", label: tr("যেকোনো", "Any") },
                  { value: "male", label: tr("পুরুষ", "Male") },
                  { value: "female", label: tr("মহিলা", "Female") },
                ]}
              />
            </Field>
            <Input label={tr("কিছু জানাতে চান? (ঐচ্ছিক)", "Anything we should know? (optional)")} value={form.note} onChangeText={(v) => set("note", v)} multiline maxLength={500} />
          </View>
        </Card>
      ) : null}

      <Card>
        <View style={{ gap: 14 }}>
          <T variant="title">{tr("যোগাযোগ ও লগইন", "Contact and sign-in")}</T>
          <Select
            label={tr("দেশ", "Country")}
            value={form.iso}
            options={DIAL_CODES.map((d) => ({ value: d.iso, label: `${d.country} (+${d.code})` }))}
            onChange={(v) => {
              set("iso", v);
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
            icon="globe"
          />
          <Input label={tr("হোয়াটসঅ্যাপ নম্বর", "WhatsApp number")} required value={form.phone} onChangeText={(v) => set("phone", v)} error={errors.phone} keyboardType="phone-pad" autoComplete="tel" maxLength={24} placeholder={form.iso === "BD" ? "01XXXXXXXXX" : undefined} icon="phone" />
          <Input label={tr("ইমেইল (ঐচ্ছিক)", "Email (optional)")} value={form.email} onChangeText={(v) => set("email", v)} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={160} icon="mail" />
          <Input
            label={tr("পাসওয়ার্ড", "Password")}
            required
            secure
            value={form.password}
            onChangeText={(v) => set("password", v)}
            error={errors.password}
            hint={tr("কমপক্ষে ৬ অক্ষর। পরে লগইন করতে লাগবে।", "At least 6 characters. You will need it to sign in later.")}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            maxLength={64}
            icon="lock"
          />
        </View>
      </Card>

      <View style={{ gap: 6 }}>
        <Checkbox checked={form.agree} onChange={(v) => set("agree", v)} label={tr("আমি একাডেমির শর্তাবলি, প্রাইভেসি পলিসি ও রিফান্ড পলিসিতে সম্মত", "I agree to the Terms & Conditions, Privacy Policy and Refund Policy")} />
        <Row gap={14} wrap style={{ paddingLeft: 32 }}>
          {(
            [
              [tr("শর্তাবলি", "Terms"), POLICY_URLS.terms],
              [tr("প্রাইভেসি", "Privacy"), POLICY_URLS.privacy],
              [tr("রিফান্ড", "Refunds"), POLICY_URLS.refund],
            ] as const
          ).map(([label, url]) => (
            <Pressable key={url} onPress={() => void openInApp(url)} accessibilityRole="link" hitSlop={8}>
              <T variant="smallStrong" color="primary" style={{ textDecorationLine: "underline", lineHeight: 20 }}>
                {label}
              </T>
            </Pressable>
          ))}
        </Row>
        {errors.agree ? (
          <T variant="caption" color="danger">
            {errors.agree}
          </T>
        ) : null}
      </View>

      {failure ? (
        <Banner tone="danger" message={failure}>
          <Button title={tr("হোয়াটসঅ্যাপে সাহায্য নিন", "Get help on WhatsApp")} icon="message-circle" variant="success" size="sm" style={{ marginTop: 8 }} onPress={askOnWhatsApp} />
        </Banner>
      ) : null}
      <Button title={booking ? tr("ট্রায়াল বুক করুন", "Book my free trial") : tr("অ্যাকাউন্ট খুলুন", "Create my account")} icon={booking ? "calendar" : "user-plus"} variant="navy" size="lg" block loading={busy} onPress={() => void submit()} style={{ borderWidth: 1, borderColor: c.border }} />
      <Button title={tr("অ্যাকাউন্ট আছে? লগইন করুন", "Have an account? Sign in")} variant="ghost" block disabled={busy} onPress={openLogin} />
    </Screen>
  );
}

/** Free trial for visitors: opened as { mode: "book" | "account", courseId? } */
export default function TrialSignupScreen() {
  const { tr } = useGuestLang();
  const params = useRouteParams<{ mode: SignupMode; courseId: string }>();
  const [state, setState] = useState<SignupState | "checking">("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState("checking");
    void signupState().then((next) => {
      if (alive) setState(next);
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (state === "checking") {
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  }
  if (state === "unreachable") {
    return (
      <Screen>
        <ErrorState title={tr("সংযোগ পাওয়া যাচ্ছে না", "Could not connect")} message={tr("ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "Check your internet connection and try again.")} onRetry={() => setAttempt((n) => n + 1)} />
      </Screen>
    );
  }
  if (state === "closed") return <OtherWays />;
  return <SignupForm initialMode={params.mode ?? "book"} initialCourse={params.courseId ?? ""} />;
}
