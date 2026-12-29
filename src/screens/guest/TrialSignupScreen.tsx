import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, FlatList, ScrollView, View } from "react-native";
import { StackActions, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { errorMessage } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { DAY_BN_SHORT, MONTH_BN, formatDateBn, weekdayOf } from "@/lib/bangla-date";
import { copyText, openInApp, openWhatsApp, successFeedback, warningFeedback } from "@/lib/device";
import { DIAL_CODES, fullPhoneNumber } from "@/lib/dial-codes";
import { DAY_SHORT, MONTH_SHORT, academyDateKey, academyInstant, banglaDigits, formatDate, formatTime12, shiftDateKey } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { dhakaInputToDate } from "@/lib/trial-config";
import { GuestHeader } from "@/navigation/GuestHeader";
import { useNav, useRouteParams, useStepBack } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { POLICY_URLS, TRIAL_WHATSAPP, WEBSITE_BOOKING_URL, openCourses, signUp, signupState, type PublicCourse, type SignupMode, type SignupResult, type SignupState } from "@/screens/guest/trial-signup";
import { localPreview } from "@/screens/trial/shared";
import { LEAD_MINUTES, MAX_DAYS_AHEAD } from "@/screens/trial/TrialSheets";
import { LightStatusBar } from "@/sky/PageStatusBar";
import { prayerTimeText } from "@/sky/prayer-words";
import { SkyGround } from "@/sky/SkyGround";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Banner, Button, Card, Checkbox, Choices, ErrorState, FadeIn, Field, Icon, Input, ListGroup, ListItem, LoadingView, PAGE, PressScale, Row, Screen, type ScrollViewRef, Select, StepBar, T, TextLink, TimeField, useSlideIn } from "@/ui";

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

/** The title above every state of this page but the last */
function Header({ onBack }: { onBack?: () => void }) {
  const { tr } = useGuestLang();
  return <GuestHeader title={tr("ফ্রি ট্রায়াল", "Free trial")} canGoBack onBack={onBack} />;
}

/** The server does not take sign-ups from the app: the website's booking form and WhatsApp do the same job */
function OtherWays() {
  const { tr } = useGuestLang();
  const openLogin = useOpenLogin();
  return (
    <Screen header={<Header />}>
      <View style={{ gap: 3 }}>
        <T variant="h2">{tr("ফ্রি ট্রায়াল ক্লাস বুক করুন", "Book your free trial class")}</T>
        <T color="muted">
          {tr(
            "ওয়েবসাইটের ফর্মে এক মিনিটেই বুক করা যায়। এরপর আমাদের টিম হোয়াটসঅ্যাপে সময় নিশ্চিত করে আপনার ট্রায়াল আইডি ও পাসওয়ার্ড দেবে।",
            "Booking on our website takes about a minute. Our team then confirms the time on WhatsApp and gives you your Trial ID and password."
          )}
        </T>
      </View>
      <Button title={tr("ওয়েবসাইটে বুক করুন", "Book on the website")} size="lg" block onPress={() => void openInApp(WEBSITE_BOOKING_URL)} />
      <ListGroup>
        <ListItem
          icon="whatsapp"
          iconTone="success"
          iconWeight="fill"
          title={tr("হোয়াটসঅ্যাপে বুক করুন", "Book on WhatsApp")}
          subtitle={tr("আমরা ফর্মটি পূরণ করে দেব", "We fill in the form for you")}
          onPress={() => void openWhatsApp(TRIAL_WHATSAPP, "Assalamu Alaikum, I would like to book a free trial class at Fajr Academy.")}
        />
        <ListItem icon="log-in" title={tr("ট্রায়াল আইডি আছে?", "Have a Trial ID?")} subtitle={tr("লগইন করুন", "Log in")} onPress={openLogin} />
      </ListGroup>
    </Screen>
  );
}

/** The account is made: its Trial ID, and the way into the trial portal */
function Booked({ result, when, password }: { result: SignupResult; when: string; password: string }) {
  const { tr } = useGuestLang();
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();
  const openLogin = useOpenLogin();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const booked = !!when && result.requested;

  // Back would lead to a form that has done its work: it goes to the login page instead
  useStepBack(true, openLogin);

  const enter = async () => {
    setBusy(true);
    try {
      // On success the app switches to the trial portal and this page goes away
      await signIn(result.trialUserId, password);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <SkyGround sky="fajr" style={{ flex: 1 }}>
      <LightStatusBar />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between", gap: 28, paddingHorizontal: PAGE, paddingTop: insets.top + 56, paddingBottom: Math.max(insets.bottom, 14) + 14 }}>
        <View style={{ alignItems: "center", gap: 10 }}>
          <Icon name="check-circle" size={76} color="#DFB76C" weight="fill" />
          <T variant="display" color="onDark" center accessibilityRole="header">
            {booked ? tr("আলহামদুলিল্লাহ,\nবুকিং হয়ে গেছে", "Alhamdulillah,\nyou are booked") : tr("আলহামদুলিল্লাহ,\nঅ্যাকাউন্ট তৈরি হয়েছে", "Alhamdulillah,\nyour account is ready")}
          </T>
          <T color="onDarkMuted" center>
            {booked
              ? tr(`${when}\nশিক্ষক ও সময় নিশ্চিত হলে অ্যাপে ও হোয়াটসঅ্যাপে জানিয়ে দেব।`, `${when}\nWe will tell you here and on WhatsApp when the teacher and time are confirmed.`)
              : when
                ? tr("ট্রায়ালের সময়টি সেভ হয়নি। পোর্টালে গিয়ে আবার সময় বেছে নিন।", "Your trial time was not saved. Please choose it again in the portal.")
                : tr("ট্রায়াল ক্লাস পোর্টাল থেকেই বুক করতে পারবেন।", "You can book a trial class from the portal.")}
          </T>
        </View>
        <View style={{ gap: 12 }}>
          <Card padding={18} style={{ borderRadius: 24, gap: 4 }}>
            <T variant="small" color="muted">
              {tr("আপনার ট্রায়াল আইডি", "Your Trial ID")}
            </T>
            <Row justify="space-between" gap={12}>
              <T variant="h1" selectable adjustsFontSizeToFit numberOfLines={1} style={{ flex: 1 }}>
                {result.trialUserId}
              </T>
              <Button title={tr("কপি", "Copy")} icon="copy" variant="soft" size="sm" onPress={() => void copyText(result.trialUserId, tr("আইডি কপি হয়েছে", "ID copied"))} />
            </Row>
            <T variant="small" color="faint">
              {tr("এই আইডি ও আপনার পাসওয়ার্ড দিয়ে লগইন করবেন।", "Log in with this ID and the password you chose.")}
            </T>
          </Card>
          {failed ? <Banner tone="warning" message={tr("এখনই লগইন করা গেল না। আইডি ও পাসওয়ার্ড দিয়ে লগইন করুন।", "We could not log you in just now. Log in with your ID and password.")} /> : null}
          <Button title={failed ? tr("লগইন পেজে যান", "Go to the login page") : tr("ট্রায়াল পোর্টালে যান", "Open the trial portal")} variant="gold" size="lg" block loading={busy} onPress={failed ? openLogin : () => void enter()} />
        </View>
      </ScrollView>
    </SkyGround>
  );
}

/** The next two months as a row of days to tap */
function DayStrip({ value, onChange, min, count }: { value: string; onChange: (dateKey: string) => void; min: string; count: number }) {
  const { c } = useTheme();
  const { lang } = useGuestLang();
  const days = Array.from({ length: count }, (_, i) => shiftDateKey(min, i));
  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={days}
      extraData={[value, lang]}
      keyExtractor={(day) => day}
      initialNumToRender={8}
      style={{ marginHorizontal: -PAGE, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: PAGE, gap: 8 }}
      renderItem={({ item: day }) => {
        const on = day === value;
        const [, month, date] = day.split("-").map(Number);
        const weekday = weekdayOf(day);
        return (
          <PressScale
            onPress={() => onChange(day)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={lang === "bn" ? formatDateBn(day) : formatDate(day, "weekday")}
            style={{ width: 66, paddingVertical: 10, borderRadius: radius.md, alignItems: "center", backgroundColor: on ? c.primary : c.surface }}
          >
            <T variant="small" color={on ? "onPrimary" : "muted"}>
              {lang === "bn" ? DAY_BN_SHORT[weekday] : DAY_SHORT[weekday]}
            </T>
            <T variant="h2" color={on ? "onPrimary" : "text"}>
              {lang === "bn" ? banglaDigits(date) : date}
            </T>
            <T variant="caption" numberOfLines={1} color={on ? "onPrimary" : "faint"}>
              {lang === "bn" ? MONTH_BN[month - 1] : MONTH_SHORT[month - 1]}
            </T>
          </PressScale>
        );
      }}
    />
  );
}

/** The hours most families ask for; any other goes through "another time" */
const TIMES = ["10:00", "16:00", "17:30", "19:00", "20:00", "21:00"];

/** Make a trial account, with or without asking for the first trial class, and go straight into the trial portal */
function SignupForm({ initialMode, initialCourse }: { initialMode: SignupMode; initialCourse: string }) {
  const { tr, lang } = useGuestLang();
  const nav = useNav();
  const { data } = useFetch<{ courses?: PublicCourse[] }>("/api/courses", { limit: 50 }, { refetchOnFocus: false });

  const [mode, setMode] = useState<SignupMode>(initialMode);
  const [step, setStep] = useState<1 | 2>(1);
  const slide = useSlideIn(step);
  const [form, setForm] = useState<Form>({ ...EMPTY, courseId: initialCourse });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SignupResult | null>(null);
  const navigation = useNavigation();
  const scrollRef = useRef<ScrollViewRef>(null);

  const booking = mode === "book";
  const courses = openCourses(data?.courses).map((course) => ({ value: course._id, label: course.title }));
  const preferredAt = form.date && form.time ? `${form.date}T${form.time}` : "";
  const preview = preferredAt ? localPreview(preferredAt) : null;
  const now = Date.now();
  const firstDay = academyDateKey(now + LEAD_MINUTES * 60_000);
  const tooSoon = (time: string) => !!form.date && academyInstant(form.date, time).getTime() < now + LEAD_MINUTES * 60_000;

  const backToStart = useCallback(() => {
    setStep(1);
    setFailure("");
  }, []);
  useStepBack(step === 2 && !result, backToStart);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFailure("");
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  };

  const validate = (): Errors => {
    const found: Errors = {};
    const age = Number(form.age);
    if (form.fullName.trim().length < 2) found.fullName = tr("শিক্ষার্থীর নাম লিখুন।", "Enter the student's name.");
    if (!/^\d+$/.test(form.age) || age < AGE_MIN || age > AGE_MAX) found.age = tr("৩ থেকে ৯০", "From 3 to 90");
    if (!form.gender) found.gender = tr("একটি বেছে নিন।", "Choose one.");
    if (!fullPhoneNumber(form.iso, form.phone)) found.phone = tr("সঠিক হোয়াটসঅ্যাপ নম্বর দিন।", "Enter a valid WhatsApp number.");
    if (step === 1) return found;
    if (booking) {
      if (!form.date) found.date = tr("দিন বেছে নিন।", "Choose a day.");
      if (!form.time) found.time = tr("সময় বেছে নিন।", "Choose a time.");
      const at = preferredAt ? dhakaInputToDate(preferredAt) : null;
      if (at && at.getTime() < Date.now() + 60 * 60_000) found.time = tr("অন্তত এক ঘণ্টা পরের সময় দিন।", "Choose a time at least one hour from now.");
    }
    if (form.email.trim() && !EMAIL.test(form.email.trim())) found.email = tr("সঠিক ইমেইল দিন, অথবা খালি রাখুন।", "Enter a valid email, or leave it empty.");
    if (form.password.length < MIN_PASSWORD) found.password = tr("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "Use at least 6 characters.");
    if (!form.agree) found.agree = tr("এগিয়ে যেতে শর্তগুলোতে সম্মতি দিন।", "Please agree to the policies to continue.");
    return found;
  };

  const next = () => {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      warningFeedback();
      setFailure(tr("লাল চিহ্নিত ঘরগুলো ঠিক করুন।", "Please check the fields marked in red."));
      return;
    }
    setFailure("");
    setStep(2);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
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
    navigation.setOptions({ gestureEnabled: false });
    setResult(made);
    setBusy(false);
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
    const when = !booking ? "" : lang === "bn" ? `${formatDateBn(form.date)}, ${prayerTimeText(form.time, "bn")}` : `${formatDate(form.date, "weekday")}, ${formatTime12(form.time)}`;
    return (
      <FadeIn style={{ flex: 1 }}>
        <Booked result={result} when={when} password={form.password} />
      </FadeIn>
    );
  }

  const trouble = failure ? (
    <Banner tone="danger" message={failure}>
      <TextLink title={tr("হোয়াটসঅ্যাপে সাহায্য নিন", "Get help on WhatsApp")} onPress={askOnWhatsApp} />
    </Banner>
  ) : null;

  return (
    <Screen
      scrollRef={scrollRef}
      header={<Header onBack={step === 2 ? backToStart : nav.back} />}
      footer={
        step === 1 ? (
          <Button title={booking ? tr("দিন ও সময় বেছে নিন", "Choose the day and time") : tr("পাসওয়ার্ড দিন", "Choose a password")} size="lg" block onPress={next} />
        ) : (
          <Button title={busy ? tr("পাঠানো হচ্ছে…", "Sending…") : booking ? tr("ট্রায়াল বুক করুন", "Book my free trial") : tr("অ্যাকাউন্ট খুলুন", "Create my account")} size="lg" block loading={busy} onPress={() => void submit()} />
        )
      }
    >
      <StepBar step={step} count={2} />
      <Animated.View style={[{ gap: 18 }, slide]}>
        {step === 1 ? (
          <>
            <View style={{ gap: 3 }}>
              <T variant="h2">{tr("কে শিখবেন?", "Who will learn?")}</T>
              <T color="muted">
                {booking
                  ? tr("এক মিনিটেই শেষ। এরপর আমরা হোয়াটসঅ্যাপে সময় নিশ্চিত করব।", "It takes a minute. Then we confirm the time on WhatsApp.")
                  : tr("এখন শুধু অ্যাকাউন্ট খুলুন। ট্রায়াল ক্লাস পরে অ্যাপ থেকেই বুক করতে পারবেন।", "Create your account now and book a trial class from the app later.")}
              </T>
            </View>
            <Input label={tr("শিক্ষার্থীর নাম", "Student's name")} required value={form.fullName} onChangeText={(v) => set("fullName", v)} error={errors.fullName} maxLength={120} autoComplete="name" icon="user" />
            <Row gap={12} align="flex-start">
              <Input label={tr("বয়স", "Age")} required value={form.age} onChangeText={(v) => set("age", v.replace(/\D/g, ""))} error={errors.age} keyboardType="number-pad" maxLength={2} containerStyle={{ width: 104 }} />
              <Field label={tr("শিক্ষার্থী", "The student is")} required error={errors.gender} style={{ flex: 1 }}>
                <Choices<Form["gender"]>
                  columns={2}
                  value={form.gender}
                  onChange={(v) => set("gender", v)}
                  options={[
                    { value: "male", label: tr("ছেলে", "Male") },
                    { value: "female", label: tr("মেয়ে", "Female") },
                  ]}
                />
              </Field>
            </Row>
            {courses.length ? (
              <Field label={tr("কোন কোর্স?", "Which course?")}>
                <Choices value={form.courseId} onChange={(v) => set("courseId", v)} options={[...courses, { value: "", label: tr("এখনো ঠিক করিনি", "Not sure yet") }]} />
              </Field>
            ) : null}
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
            <Input
              label={tr("হোয়াটসঅ্যাপ নম্বর", "WhatsApp number")}
              required
              value={form.phone}
              onChangeText={(v) => set("phone", v)}
              error={errors.phone}
              hint={tr("এই নম্বরে ক্লাসের সময় ও লিংক পাঠানো হবে", "The class time and link go to this number")}
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={24}
              placeholder={form.iso === "BD" ? "01XXXXXXXXX" : undefined}
              icon="whatsapp"
            />
            <Input label={tr("অভিভাবকের নাম (ঐচ্ছিক)", "Guardian's name (optional)")} value={form.guardianName} onChangeText={(v) => set("guardianName", v)} maxLength={120} icon="users" />
            {trouble}
            <TextLink
              title={booking ? tr("এখন শুধু অ্যাকাউন্ট খুলতে চাই", "I only want an account for now") : tr("ট্রায়াল ক্লাসও বুক করতে চাই", "I want to book a trial class too")}
              onPress={() => {
                setMode(booking ? "account" : "book");
                setFailure("");
              }}
              style={{ alignSelf: "center" }}
            />
          </>
        ) : (
          <>
            {booking ? (
              <>
                <View style={{ gap: 3 }}>
                  <T variant="h2">{tr("কখন সুবিধা হবে?", "When suits you?")}</T>
                  <T color="muted">{tr("সময় বাংলাদেশের। শিক্ষক ঠিক হলে আপনাকে জানানো হবে।", "Times are in Bangladesh time. We tell you when the teacher is set.")}</T>
                </View>
                <View style={{ gap: 6 }}>
                  <DayStrip value={form.date} min={firstDay} count={MAX_DAYS_AHEAD} onChange={(v) => set("date", v)} />
                  {errors.date ? (
                    <T variant="small" color="danger">
                      {errors.date}
                    </T>
                  ) : null}
                </View>
                <Choices columns={2} value={form.time} onChange={(v) => set("time", v)} options={TIMES.map((time) => ({ value: time, label: prayerTimeText(time, lang), disabled: tooSoon(time) }))} accessibilityLabel={tr("সময়", "Time")} />
                <View style={{ gap: 6 }}>
                  <TimeField label={tr("অন্য সময় চাইলে", "Or another time")} value={TIMES.includes(form.time) ? "" : form.time} onChange={(v) => set("time", v)} error={errors.time} placeholder={tr("সময় বাছুন", "Choose a time")} />
                  {preview ? (
                    <T variant="small" color="muted">
                      {tr(`আপনার ওখানে তখন ${preview}`, `That is ${preview} where you are`)}
                    </T>
                  ) : null}
                </View>
                <Field label={tr("পছন্দের শিক্ষক", "Preferred teacher")}>
                  <Choices<Form["teacherGender"]>
                    value={form.teacherGender}
                    onChange={(v) => set("teacherGender", v)}
                    options={[
                      { value: "any", label: tr("যেকোনো", "Any") },
                      { value: "female", label: tr("মহিলা শিক্ষক", "Female") },
                      { value: "male", label: tr("পুরুষ শিক্ষক", "Male") },
                    ]}
                  />
                </Field>
                <Field label={tr("ক্লাসের ভাষা", "Teaching language")}>
                  <Choices<Form["language"]>
                    value={form.language}
                    onChange={(v) => set("language", v)}
                    options={[
                      { value: "bangla", label: "বাংলা" },
                      { value: "english", label: "English" },
                    ]}
                  />
                </Field>
                <Input label={tr("কিছু জানাতে চান? (ঐচ্ছিক)", "Anything we should know? (optional)")} value={form.note} onChangeText={(v) => set("note", v)} multiline maxLength={500} />
              </>
            ) : (
              <View style={{ gap: 3 }}>
                <T variant="h2">{tr("লগইনের তথ্য", "How you will log in")}</T>
                <T color="muted">{tr("ট্রায়াল আইডি আমরা দেব। পাসওয়ার্ডটি আপনি ঠিক করুন।", "We give you a Trial ID. You choose the password.")}</T>
              </View>
            )}
            <Input
              label={tr("পাসওয়ার্ড দিন", "Choose a password")}
              required
              secure
              value={form.password}
              onChangeText={(v) => set("password", v)}
              error={errors.password}
              hint={tr("কমপক্ষে ৬ অক্ষর। ট্রায়াল আইডির সাথে এটি দিয়ে লগইন করবেন।", "At least 6 characters. You log in with your Trial ID and this password.")}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              maxLength={64}
              icon="lock"
            />
            <Input label={tr("ইমেইল (ঐচ্ছিক)", "Email (optional)")} value={form.email} onChangeText={(v) => set("email", v)} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={160} icon="mail" />
            <View style={{ gap: 6 }}>
              <Checkbox checked={form.agree} onChange={(v) => set("agree", v)} label={tr("আমি একাডেমির শর্তাবলি, প্রাইভেসি পলিসি ও রিফান্ড পলিসিতে সম্মত", "I agree to the Terms & Conditions, Privacy Policy and Refund Policy")} />
              <Row gap={14} wrap style={{ paddingLeft: 34 }}>
                {(
                  [
                    [tr("শর্তাবলি", "Terms"), POLICY_URLS.terms],
                    [tr("প্রাইভেসি", "Privacy"), POLICY_URLS.privacy],
                    [tr("রিফান্ড", "Refunds"), POLICY_URLS.refund],
                  ] as const
                ).map(([label, url]) => (
                  <TextLink key={url} title={label} onPress={() => void openInApp(url)} />
                ))}
              </Row>
              {errors.agree ? (
                <T variant="small" color="danger">
                  {errors.agree}
                </T>
              ) : null}
            </View>
            {trouble}
          </>
        )}
      </Animated.View>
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
      <Screen header={<Header />}>
        <LoadingView />
      </Screen>
    );
  }
  if (state === "unreachable") {
    return (
      <Screen header={<Header />}>
        <ErrorState title={tr("সংযোগ পাওয়া যাচ্ছে না", "Could not connect")} message={tr("ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "Check your internet connection and try again.")} onRetry={() => setAttempt((n) => n + 1)} />
      </Screen>
    );
  }
  if (state === "closed") return <OtherWays />;
  return <SignupForm initialMode={params.mode ?? "book"} initialCourse={params.courseId ?? ""} />;
}
