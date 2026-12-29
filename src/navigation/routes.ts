/**
 * Every screen in the app, by name, and how the website's page addresses map onto them
 * (notifications and dashboard shortcuts arrive as website paths such as "/student/classes").
 */

export const STUDENT_TABS = ["StudentDashboard", "StudentClasses", "StudentSchedule", "StudentTools", "StudentMore"] as const;
export const STUDENT_PAGES = ["StudentPayments", "StudentCertificate", "StudentFeedback", "StudentLeaderboard", "StudentSettings", "StudentQuran", "StudentDuas"] as const;

export const TEACHER_TABS = ["TeacherDashboard", "TeacherClasses", "TeacherSchedule", "TeacherSalary", "TeacherMore"] as const;
export const TEACHER_PAGES = [
  "TeacherSlots",
  "TeacherMonthlyReport",
  "TeacherStudents",
  "TeacherTrials",
  "TeacherLearningMaterials",
  "TeacherHelpdesk",
  "TeacherCeoRequest",
  "TeacherFeedback",
  "TeacherLeaderboard",
  "TeacherAnnouncements",
  "TeacherSettings",
] as const;

/** The trial portal (people taking a free trial class): five tabs and the admission page */
export const TRIAL_TABS = ["TrialHome", "TrialTrials", "TrialCourses", "TrialReviews", "TrialProfile"] as const;
export const TRIAL_PAGES = ["TrialAdmission"] as const;

/** What anyone can use without signing in: four tabs, plus the pages around signing in, the teachers and the ID check */
export const GUEST_TABS = ["GuestHome", "GuestPrayer", "GuestQuran", "GuestDuas"] as const;
export const GUEST_PAGES = ["GuestWelcome", "GuestTrial", "GuestLogin", "GuestReset", "GuestVerify", "GuestTeachers"] as const;

export type StudentTabName = (typeof STUDENT_TABS)[number];
export type StudentPageName = (typeof STUDENT_PAGES)[number];
export type TeacherTabName = (typeof TEACHER_TABS)[number];
export type TeacherPageName = (typeof TEACHER_PAGES)[number];
export type TrialTabName = (typeof TRIAL_TABS)[number];
export type TrialPageName = (typeof TRIAL_PAGES)[number];
export type GuestRouteName = (typeof GUEST_TABS)[number] | (typeof GUEST_PAGES)[number];

/** Any screen that can be opened with useNav().go(...) */
export type RouteName = StudentTabName | StudentPageName | TeacherTabName | TeacherPageName | TrialTabName | TrialPageName | GuestRouteName | "Notifications";

export type RouteParams = Record<string, unknown> | undefined;

/** The navigator that holds the bottom tabs, inside each portal's stack */
export const STUDENT_TABS_HOST = "StudentTabs";
export const TEACHER_TABS_HOST = "TeacherTabs";
export const TRIAL_TABS_HOST = "TrialTabs";
export const GUEST_TABS_HOST = "GuestTabs";

export function tabsHostFor(name: RouteName): string | null {
  if ((STUDENT_TABS as readonly string[]).includes(name)) return STUDENT_TABS_HOST;
  if ((TEACHER_TABS as readonly string[]).includes(name)) return TEACHER_TABS_HOST;
  if ((TRIAL_TABS as readonly string[]).includes(name)) return TRIAL_TABS_HOST;
  if ((GUEST_TABS as readonly string[]).includes(name)) return GUEST_TABS_HOST;
  return null;
}

/** Which kind of account a screen belongs to ("Notifications" is in every portal) */
export function roleOfRoute(name: RouteName): "student" | "teacher" | "trial" | null {
  if (name.startsWith("Student")) return "student";
  if (name.startsWith("Teacher")) return "teacher";
  if (name.startsWith("Trial")) return "trial";
  return null;
}

export const ROUTE_TITLES: Record<RouteName, string> = {
  StudentDashboard: "Home",
  StudentClasses: "My classes",
  StudentTools: "Ibadah",
  StudentSchedule: "Schedule",
  StudentMore: "More",
  StudentPayments: "Payments",
  StudentCertificate: "Certificate",
  StudentFeedback: "Feedback",
  StudentLeaderboard: "Leaderboard",
  StudentSettings: "Settings",
  StudentQuran: "Qur'an practice",
  StudentDuas: "Daily du'as",
  TeacherDashboard: "Home",
  TeacherClasses: "Classes",
  TeacherSchedule: "Schedule",
  TeacherSlots: "আগ্রহী স্লট",
  TeacherSalary: "Salary",
  TeacherMore: "More",
  TeacherMonthlyReport: "Monthly report",
  TeacherStudents: "My students",
  TeacherTrials: "Trial classes",
  TeacherLearningMaterials: "Learning materials",
  TeacherHelpdesk: "Helpdesk",
  TeacherCeoRequest: "CEO direct line",
  TeacherFeedback: "Student feedback",
  TeacherLeaderboard: "Leaderboard",
  TeacherAnnouncements: "Announcements",
  TeacherSettings: "Settings",
  TrialHome: "Home",
  TrialTrials: "My trials",
  TrialCourses: "Courses",
  TrialReviews: "Reviews",
  TrialProfile: "Profile",
  TrialAdmission: "Admission",
  GuestHome: "Fajr Academy",
  GuestPrayer: "Prayer times",
  GuestQuran: "Qur'an",
  GuestDuas: "Du'a and masala",
  GuestWelcome: "Welcome",
  GuestTrial: "Free trial",
  GuestLogin: "Log in",
  GuestReset: "New password",
  GuestVerify: "Check an ID",
  GuestTeachers: "Our teachers",
  Notifications: "Notifications",
};

/** The website path each screen stands for (used by the teacher onboarding lock, which is defined on paths) */
export const ROUTE_PATHS: Record<RouteName, string> = {
  StudentDashboard: "/student",
  StudentClasses: "/student/classes",
  StudentTools: "/student/daily-tools",
  StudentSchedule: "/student/schedule",
  StudentMore: "/student",
  StudentPayments: "/student/payments",
  StudentCertificate: "/student/certificate",
  StudentFeedback: "/student/feedback",
  StudentLeaderboard: "/student/leaderboard",
  StudentSettings: "/student/settings",
  StudentQuran: "/student/daily-tools",
  StudentDuas: "/student/daily-tools",
  TeacherDashboard: "/teacher",
  TeacherClasses: "/teacher/class",
  TeacherSchedule: "/teacher/schedule",
  TeacherSlots: "/teacher/schedule",
  TeacherSalary: "/teacher/salary",
  TeacherMore: "/teacher",
  TeacherMonthlyReport: "/teacher/class/monthly",
  TeacherStudents: "/teacher/student",
  TeacherTrials: "/teacher/trials",
  TeacherLearningMaterials: "/teacher/learning-materials",
  TeacherHelpdesk: "/teacher/teacher-helpdesk",
  TeacherCeoRequest: "/teacher/ceo-request",
  TeacherFeedback: "/teacher/feedback",
  TeacherLeaderboard: "/teacher/leaderboard",
  TeacherAnnouncements: "/teacher/announcements",
  TeacherSettings: "/teacher/settings",
  TrialHome: "/trial",
  TrialTrials: "/trial/trials",
  TrialCourses: "/trial/courses",
  TrialReviews: "/trial/reviews",
  TrialProfile: "/trial/profile",
  TrialAdmission: "/payment/admission",
  // Only in the app: the website has no pages for these
  GuestHome: "",
  GuestPrayer: "",
  GuestQuran: "",
  GuestDuas: "",
  GuestWelcome: "",
  GuestTrial: "",
  GuestLogin: "",
  GuestReset: "",
  GuestVerify: "",
  GuestTeachers: "",
  Notifications: "",
};

/** Longest paths first, so "/teacher/class/monthly" wins over "/teacher/class" */
const PATH_TABLE: [string, RouteName][] = [
  ["/student/daily-tools", "StudentTools"],
  ["/student/leaderboard", "StudentLeaderboard"],
  ["/student/certificate", "StudentCertificate"],
  ["/student/payments", "StudentPayments"],
  ["/student/feedback", "StudentFeedback"],
  ["/student/settings", "StudentSettings"],
  ["/student/schedule", "StudentSchedule"],
  ["/student/classes", "StudentClasses"],
  ["/student", "StudentDashboard"],
  ["/teacher/learning-materials", "TeacherLearningMaterials"],
  ["/teacher/teacher-helpdesk", "TeacherHelpdesk"],
  ["/teacher/class/monthly", "TeacherMonthlyReport"],
  ["/teacher/announcements", "TeacherAnnouncements"],
  ["/teacher/ceo-request", "TeacherCeoRequest"],
  ["/teacher/leaderboard", "TeacherLeaderboard"],
  ["/teacher/settings", "TeacherSettings"],
  ["/teacher/schedule", "TeacherSchedule"],
  ["/teacher/feedback", "TeacherFeedback"],
  ["/teacher/tickets", "TeacherHelpdesk"],
  ["/teacher/student", "TeacherStudents"],
  ["/teacher/trials", "TeacherTrials"],
  ["/teacher/salary", "TeacherSalary"],
  ["/teacher/class", "TeacherClasses"],
  ["/teacher", "TeacherDashboard"],
  ["/trial/courses", "TrialCourses"],
  ["/trial/reviews", "TrialReviews"],
  ["/trial/profile", "TrialProfile"],
  ["/trial/trials", "TrialTrials"],
  ["/trial", "TrialHome"],
  // The website's admission result page: in the app the admission page shows how that payment went
  ["/payment/admission", "TrialAdmission"],
];

/**
 * Finds the screen for a website path. Query parameters become route params
 * ("/student/settings?tab=notifications" -> StudentSettings { tab: "notifications" }).
 * Returns null for anything that is not a portal page.
 */
export function routeForPath(url: string | null | undefined): { name: RouteName; params: RouteParams } | null {
  if (!url) return null;
  let path = String(url).trim();
  const absolute = path.match(/^https?:\/\/[^/]+(\/.*)?$/i);
  if (absolute) {
    if (!/^https?:\/\/(app\.)?fajracademy\.io(\/|$)/i.test(path)) return null;
    path = absolute[1] || "/";
  }
  if (!path.startsWith("/")) return null;
  const [bare, query = ""] = path.split("#")[0].split("?");
  const clean = bare.length > 1 ? bare.replace(/\/+$/, "") : bare;
  const match = PATH_TABLE.find(([prefix]) => clean === prefix || clean.startsWith(`${prefix}/`));
  if (!match) return null;
  const params: Record<string, unknown> = {};
  for (const pair of query.split("&")) {
    if (!pair) continue;
    const [key, value = ""] = pair.split("=");
    try {
      params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, " "));
    } catch {
      params[key] = value;
    }
  }
  return { name: match[1], params: Object.keys(params).length ? params : undefined };
}
