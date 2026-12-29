import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, FlatList, RefreshControl, ScrollView, View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { successFeedback } from "@/lib/device";
import { academyDateKey, academyMinutesNow, academyMonthKey } from "@/lib/format";
import { useAppForeground, useFetch, useNow } from "@/lib/hooks";
import { useHeaderAction } from "@/navigation/AppHeader";
import { useNav, useRouteParams } from "@/navigation/nav";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { useTheme } from "@/theme/ThemeContext";
import { Chip, confirmAsync, EmptyState, ErrorState, GroupRow, monthOrder, PAGE, Pagination, Screen, SearchBar, Segmented, SkeletonList, T, TextLink, toast, useSlideIn } from "@/ui";

import { AttendanceClassRow, AttendanceStudentRow, AttendanceSummary, type AttendanceTab } from "@/screens/teacher/classes/AttendanceView";
import { ClassCard } from "@/screens/teacher/classes/ClassCard";
import { ClassDetailsSheet } from "@/screens/teacher/classes/ClassDetailsSheet";
import { ClassTypeSheet, MeetLinkSheet } from "@/screens/teacher/classes/ClassSheets";
import { EndClassSheet } from "@/screens/teacher/classes/EndClassSheet";
import { KpiStrip } from "@/screens/teacher/classes/KpiStrip";
import { NewClassSheet } from "@/screens/teacher/classes/NewClassSheet";
import { MonthFilter, toastAfterSheet } from "@/screens/teacher/classes/parts";
import { StudentRow } from "@/screens/teacher/classes/StudentsView";
import { TodayStudentCard } from "@/screens/teacher/classes/TodayStudentCard";
import {
  BLANK_FORM,
  CLASS_TYPE_LABELS,
  LIMIT,
  bdClientTime,
  bdDayKey,
  bdTodayFormatted,
  buildStudentAttendance,
  capitalize,
  clampDuration,
  classStudent,
  classStudentId,
  normalizeMeetLink,
  normalizeTime,
  studentCourseId,
  time12,
  todayScheduleFor,
  type Attendance,
  type ClassAction,
  type ClassActionReply,
  type ClassForm,
  type ClassListReply,
  type ClassSession,
  type ClassType,
  type CoursesReply,
  type StatsReply,
  type Student,
  type StudentAttendanceRow,
  type StudentsReply,
  type Tab,
  type TodayScheduleItem,
  type TodaySessionStatus,
  type ViewMode,
} from "@/screens/teacher/classes/types";
import { useKeyedFetch } from "@/screens/teacher/classes/useKeyedFetch";
import { requestReminderSync } from "@/notifications/reminders";

const CLASS_API = "/api/teacher-portal/class";
const NO_CLASSES: ClassSession[] = [];
const NO_STUDENTS: Student[] = [];
/** In the order of their tabs on the page */
const VIEWS: ViewMode[] = ["classes", "students", "attendance"];
const TABS: Tab[] = ["scheduled", "in-progress", "completed"];

/** The page is one scrolling list; what its rows are depends on the view on show */
type RowItem =
  | { kind: "class"; key: string; cls: ClassSession }
  | { kind: "today"; key: string; item: TodayScheduleItem }
  | { kind: "student"; key: string; student: Student }
  | { kind: "attClass"; key: string; cls: ClassSession }
  | { kind: "attStudent"; key: string; row: StudentAttendanceRow };

/** Teacher "Classes": today's classes, starting / pausing / ending them, scheduling new ones, students and attendance */
export default function TeacherClassesScreen() {
  const { c } = useTheme();
  const nav = useNav();
  const { refreshGems } = useTeacher();

  // "Today", the weekday and the clock are Bangladesh time whatever the phone's zone; re-read twice a minute
  const now = useNow(30_000);
  const todayIso = academyDateKey(now);
  const todayDayKey = bdDayKey(now);
  const nowMinutes = academyMinutesNow(now);

  /* ── What is on show ── */
  const [viewMode, setViewMode] = useState<ViewMode>("classes");
  const [tab, setTab] = useState<Tab>("scheduled");
  const [scheduledFilter, setScheduledFilter] = useState<"today" | "all">("today");
  const [filterMonth, setFilterMonth] = useState(() => academyMonthKey());
  const [pages, setPages] = useState<Record<Tab, number>>({ scheduled: 1, "in-progress": 1, completed: 1 });
  const [search, setSearch] = useState("");
  const [attTab, setAttTab] = useState<AttendanceTab>("students");

  /* ── Sheets and in-flight actions ── */
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ClassForm>(BLANK_FORM);
  const [studentHasSchedule, setStudentHasSchedule] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [endTarget, setEndTarget] = useState<ClassSession | null>(null);
  const [endError, setEndError] = useState("");
  const [moreTarget, setMoreTarget] = useState<ClassSession | null>(null);
  const [linkTarget, setLinkTarget] = useState<ClassSession | null>(null);
  const [typeTarget, setTypeTarget] = useState<ClassSession | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  /* ── Server data ── */
  // Today's scheduled classes are a small set: asked for by weekday, all at once. Everything else is paged.
  const todayOnly = tab === "scheduled" && scheduledFilter === "today";
  const page = pages[tab];
  const list = useKeyedFetch<ClassListReply>(CLASS_API, todayOnly ? { status: tab, month: academyMonthKey(now), dayOfWeek: todayDayKey, all: true } : { status: tab, month: filterMonth, page, limit: LIMIT });
  const stats = useFetch<StatsReply>(`${CLASS_API}/stats`, { month: filterMonth });
  const studentsQ = useFetch<StudentsReply>("/api/teacher-portal/students", { all: true });
  const coursesQ = useFetch<CoursesReply>("/api/teacher-portal/courses");
  // Re-read every minute so a class created elsewhere shows up in the today panel
  const today = useFetch<ClassListReply>(CLASS_API, { all: true, date: todayIso }, { pollMs: 60_000 });
  const attendance = useKeyedFetch<ClassListReply>(CLASS_API, { status: "completed", month: filterMonth, all: true }, { enabled: viewMode === "attendance" });

  const kpiStats = stats.data?.success ? (stats.data.stats ?? null) : null;
  const students = useMemo(() => (studentsQ.data?.success ? studentsQ.data.allStudents || studentsQ.data.students || NO_STUDENTS : NO_STUDENTS), [studentsQ.data]);
  const courses = coursesQ.data?.success ? (coursesQ.data.courses ?? []) : [];
  const todayClasses = today.data?.success ? (today.data.classes ?? NO_CLASSES) : NO_CLASSES;

  const listReady = !list.pending && !list.error;
  const classes = listReady && list.data?.success ? (list.data.classes ?? NO_CLASSES) : NO_CLASSES;
  const total = listReady ? (list.data?.pagination?.total ?? classes.length) : 0;
  const totalPages = listReady ? (list.data?.pagination?.totalPages ?? 1) : 1;

  const attendanceReady = !attendance.pending && !attendance.error;
  const completed = attendanceReady && attendance.data?.success ? (attendance.data.classes ?? NO_CLASSES) : NO_CLASSES;
  const studentAttendance = useMemo(() => buildStudentAttendance(completed), [completed]);
  const totalPresent = completed.filter((cl) => cl.studentAttendance === "present").length;
  const totalAbsent = completed.filter((cl) => cl.studentAttendance === "absent").length;
  const attendancePct = completed.length > 0 ? Math.round((totalPresent / completed.length) * 100) : 0;

  // Tab counts come from the month figures; until those arrive only the open tab knows its own total
  const countFor = (key: Tab, fromStats: number | undefined) => fromStats ?? (tab === key ? total : 0);
  const scheduledCount = countFor("scheduled", kpiStats?.scheduled);
  const inProgressCount = countFor("in-progress", kpiStats?.inProgress);
  const completedCount = countFor("completed", kpiStats?.completed);

  /* ── Today's schedule panel: students with a class today × the classes created today ── */
  const todayItems = useMemo<TodayScheduleItem[]>(() => {
    const items: TodayScheduleItem[] = [];
    const minutesOf = (item: TodayScheduleItem) => {
      const time = normalizeTime(item.slot.startTime);
      return time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : 1440;
    };
    for (const student of students) {
      const slot = todayScheduleFor(student, todayDayKey);
      if (!slot) continue;
      const todayClass = todayClasses.find((cl) => classStudentId(cl) === String(student._id));
      items.push({ student, todayClass, status: (todayClass?.status as TodaySessionStatus | undefined) ?? "uncreated", slot });
    }
    // The running class first, then what is still to come, then what is done; each by its time
    const place = (item: TodayScheduleItem) => (item.status === "in-progress" || item.status === "paused" ? 0 : item.status === "completed" || item.status === "cancelled" ? 2 : 1);
    return items.sort((a, b) => place(a) - place(b) || minutesOf(a) - minutesOf(b));
  }, [students, todayClasses, todayDayKey]);

  const filteredStudents = useMemo(() => {
    if (!search) return students;
    const q = search.toLowerCase();
    return students.filter((s) => s.fullName?.toLowerCase().includes(q) || s.studentId?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q) || (s.phone || "").includes(search));
  }, [students, search]);

  /* ── Reloading ── */
  // Coming back to the app: the students' schedules and today's classes may have changed meanwhile
  useAppForeground(() => {
    void studentsQ.reload();
    void today.reload();
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([studentsQ.reload(), coursesQ.reload(), stats.reload(), today.reload(), list.reload(), attendance.reload()]);
    setRefreshing(false);
  };

  /* ── Motion ── */
  // Each part of the page follows what it depends on: the controls of a view, the parts of a tab, the rows of a page
  const viewIndex = VIEWS.indexOf(viewMode);
  const tabIndex = viewIndex * 10 + (viewMode === "classes" ? TABS.indexOf(tab) : viewMode === "attendance" && attTab !== "classes" ? 1 : 0);
  const viewSlide = useSlideIn(viewIndex);
  const tabSlide = useSlideIn(tabIndex);
  // Rows move for the month first (a later one lies forward), then the tab, then the page
  const monthIndex = filterMonth ? monthOrder(filterMonth) : 0;
  const rowSlide = useSlideIn((monthIndex * 100 + tabIndex) * 1000 + (viewMode === "classes" && !todayOnly ? page : 0));

  const setPage = (key: Tab, next: number) => setPages((prev) => ({ ...prev, [key]: next }));
  const resetPages = () => setPages({ scheduled: 1, "in-progress": 1, completed: 1 });

  /** Show a tab; when it is already open its list is re-read instead. The list of today shows a class in every state, so it stays. */
  const openTab = (target: Tab) => {
    if (target === tab || todayOnly) void list.reload();
    else setTab(target);
  };

  /** Changes a class on screen straight away, in the list and among today's classes */
  const patchClass = (classId: string, patch: (cls: ClassSession) => ClassSession) => {
    const patched = (prev: ClassListReply | null) => (prev ? { ...prev, classes: (prev.classes ?? []).map((cl) => (cl._id === classId ? patch(cl) : cl)) } : prev);
    list.setData(patched);
    today.setData(patched);
  };

  const openEnd = (cls: ClassSession) => {
    setEndError("");
    setEndTarget(cls);
  };

  // "End class" on the home page opens the page with this: the class that is running is asked about straight away
  const { end } = useRouteParams<{ end?: number }>();
  const answered = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!end || answered.current === end || !today.data) return;
    answered.current = end;
    setViewMode("classes");
    setTab("scheduled");
    setScheduledFilter("today");
    const running = todayClasses.filter((cl) => cl.status === "in-progress" || cl.status === "paused");
    if (running.length === 1) openEnd(running[0]);
  }, [end, today.data, todayClasses]);

  /* ── Create ── */
  const openBlankForm = () => {
    setForm({ ...BLANK_FORM, dayOfWeek: todayDayKey });
    setStudentHasSchedule(false);
    setFormError("");
    setShowForm(true);
  };

  /** Choosing a student fills course, day, time, duration and meeting link from their schedule */
  const handleStudentChange = (studentId: string) => {
    const student = students.find((s) => s._id === studentId);
    if (!studentId || !student) {
      setForm((prev) => ({ ...prev, studentId }));
      setStudentHasSchedule(false);
      return;
    }

    const updates: Partial<ClassForm> = {};
    const courseId = studentCourseId(student);
    if (courseId) updates.courseId = courseId;

    const rawDay = student.schedule?.dayOfWeek || student.schedule?.weekly_days_list?.[0] || null;
    const dur = student.schedule?.duration || student.schedule?.classDuration || null;
    const day = rawDay ? String(rawDay).toLowerCase().trim() : null;
    const startTime = normalizeTime(student.schedule?.startTime);

    if (day) updates.dayOfWeek = day;
    if (startTime) updates.startTime = startTime;
    if (dur) updates.duration = String(dur);
    // The topic is never auto-filled: the teacher types it for each class
    const meetLink = student.meetLink || student.schedule?.meetLink;
    if (meetLink) updates.meetLink = meetLink;

    setStudentHasSchedule(!!(day && startTime));
    setForm((prev) => ({ ...prev, studentId, ...updates }));
  };

  /** "+ Create" on a student in the today panel: the form opens filled in for today's slot */
  const handleQuickCreate = (student: Student) => {
    const todaySch = todayScheduleFor(student, todayDayKey);
    const rawDay = todaySch ? todayDayKey : student.schedule?.dayOfWeek || student.schedule?.weekly_days_list?.[0] || null;
    const rawStart = todaySch?.startTime || student.schedule?.startTime || null;
    const dur = todaySch?.duration || student.schedule?.duration || student.schedule?.classDuration || null;

    setForm({
      ...BLANK_FORM,
      studentId: student._id,
      courseId: studentCourseId(student),
      dayOfWeek: rawDay ? String(rawDay).toLowerCase().trim() : todayDayKey,
      startTime: normalizeTime(rawStart) || "10:00",
      duration: dur ? String(dur) : "45",
      meetLink: student.meetLink || student.schedule?.meetLink || "",
    });
    setStudentHasSchedule(!!(rawDay && rawStart));
    setFormError("");
    setShowForm(true);
  };

  useHeaderAction("plus", "New class", openBlankForm);

  const handleCreate = async () => {
    const missing: string[] = [];
    if (!form.studentId) missing.push("Student");
    if (!form.courseId) missing.push("Course");
    if (!form.dayOfWeek) missing.push("Day");
    if (!form.startTime) missing.push("Start Time");
    if (!form.topic.trim()) missing.push("Topic");
    if (!form.meetLink.trim()) missing.push("Meeting Link");
    if (form.startTime && !/^\d{2}:\d{2}$/.test(form.startTime)) missing.push("Start Time (must be HH:MM)");

    let meetLink = form.meetLink.trim();
    if (meetLink) {
      const normalized = normalizeMeetLink(meetLink);
      if (normalized) meetLink = normalized;
      else missing.push("Valid Meeting Link URL");
    }

    if (missing.length > 0) {
      setFormError(`Please fill in: ${missing.join(", ")}.`);
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      const json = await api.post<ClassActionReply>(CLASS_API, { ...form, duration: String(clampDuration(form.duration)), meetLink });
      if (!json.success) {
        setFormError(json.message || "The class could not be scheduled.");
        return;
      }

      setShowForm(false);
      setViewMode("classes");
      setForm((prev) => ({ ...prev, studentId: "", courseId: "", duration: "45", notes: "", meetLink: "", topic: "", classType: "regular" }));
      toastAfterSheet("success", "Class scheduled");
      // Its 30 / 10 / 5-minute "create the class" reminders are no longer needed
      requestReminderSync();
      successFeedback();

      // Show the new class straight away; the quiet reloads below then bring the server's view
      const created = json.class;
      if (created) {
        const withCreated = (prev: ClassListReply | null) => (prev ? { ...prev, classes: [created, ...(prev.classes ?? []).filter((cl) => cl._id !== created._id)] } : prev);
        today.setData(withCreated);
        if (tab === "scheduled") list.setData(withCreated);
      }
      openTab("scheduled");
      void stats.reload();
      void today.reload();
      void refreshGems();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Start / pause / resume / reset / end ── */
  const handleAction = async (classId: string, action: ClassAction, attendanceMark?: Attendance, topic?: string) => {
    setActing(classId);
    if (action === "end") setEndError("");
    try {
      // clientTime is the Bangladesh wall clock ("HH:MM"): the server uses it for the early-start check
      const json = await api.patch<ClassActionReply>(CLASS_API, { classId, action, attendance: attendanceMark, topic, clientTime: bdClientTime() });
      if (!json.success) throw new Error(json.message || "The class could not be updated.");

      if (action === "start") {
        patchClass(classId, (cl) => ({ ...cl, status: "in-progress", startedAt: json.class?.startedAt ?? new Date().toISOString() }));
        openTab("in-progress");
        const penalty = json.earlyStartPenalty?.applied ? json.earlyStartPenalty : null;
        toast.success(penalty ? `Class started\n${penalty.gems} gems: it began ${penalty.earlyByMinutes} minutes early` : "Class started");
      } else if (action === "end") {
        setEndTarget(null);
        patchClass(classId, (cl) => ({ ...cl, status: "completed", studentAttendance: attendanceMark ?? cl.studentAttendance, topic: topic || cl.topic, actualDuration: json.class?.actualDuration ?? cl.actualDuration }));
        openTab("completed");
        // Summed from the breakdown, which already holds the streak bonus
        const earned = json.gems?.breakdown?.reduce((sum, item) => sum + (Number(item.gems) || 0), 0);
        if (json.gems?.tooShort) toastAfterSheet("info", `Class saved. No gems: it ended before ${json.gems.minMinutes} minutes.`);
        else toastAfterSheet("success", typeof earned === "number" && earned !== 0 ? `Class saved\n${earned > 0 ? `+${earned}` : earned} gems` : "Class saved");
        successFeedback();
      } else if (action === "reset") {
        patchClass(classId, (cl) => ({ ...cl, status: "scheduled", startedAt: null }));
        openTab("scheduled");
        toast.info("The class is back in Scheduled");
      } else {
        // Pause / resume: the card changes in place
        const updated = json.class;
        if (updated) patchClass(classId, () => updated);
      }
      void stats.reload();
      void today.reload();
      if (action === "start" || action === "end" || action === "reset") void refreshGems();
    } catch (e) {
      // A failed "End & Save" stays on show in the end sheet, beside the button to try again
      if (action === "end") setEndError(errorMessage(e));
      else toast.error(errorMessage(e));
    } finally {
      setActing(null);
    }
  };

  const handleUpdateTopic = async (classId: string, topic: string): Promise<boolean> => {
    setEndError("");
    try {
      const json = await api.patch<ClassActionReply>(CLASS_API, { classId, action: "updateTopic", topic });
      if (!json.success) {
        setEndError(json.message || "Failed to update topic");
        return false;
      }
      toast.success("Topic saved");
      patchClass(classId, (cl) => ({ ...cl, topic }));
      setEndTarget((prev) => (prev && prev._id === classId ? { ...prev, topic } : prev));
      void today.reload();
      return true;
    } catch (e) {
      setEndError(errorMessage(e, "Failed to update topic"));
      return false;
    }
  };

  const handleUpdateClassType = async (cls: ClassSession, classType: ClassType) => {
    setTypeTarget(null);
    if ((cls.classType || "regular") === classType) return;
    try {
      const json = await api.patch<ClassActionReply>(CLASS_API, { classId: cls._id, action: "updateClassType", classType });
      if (!json.success) {
        toast.error(json.message || "Failed to update class type");
        return;
      }
      toast.success(`Now a ${CLASS_TYPE_LABELS[classType].toLowerCase()}`);
      patchClass(cls._id, (cl) => ({ ...cl, classType }));
      void today.reload();
    } catch (e) {
      toast.error(errorMessage(e, "Failed to update class type"));
    }
  };

  /** Resolves "" when the link was saved, else the message for the sheet */
  const handleUpdateMeetLink = async (cls: ClassSession, rawLink: string): Promise<string> => {
    if (!rawLink.trim()) return "Meeting link is required.";
    const meetLink = normalizeMeetLink(rawLink);
    if (!meetLink) return "Invalid meeting link URL.";
    try {
      const json = await api.patch<ClassActionReply>(CLASS_API, { classId: cls._id, action: "updateMeetLink", meetLink });
      if (!json.success) return json.message || "Failed to update meeting link";
      setLinkTarget(null);
      toastAfterSheet("success", "Meeting link saved");
      patchClass(cls._id, (cl) => ({ ...cl, meetLink }));
      void today.reload();
      return "";
    } catch (e) {
      return errorMessage(e, "Failed to update meeting link");
    }
  };

  /* ── Delete ── */
  const handleDelete = async (cls: ClassSession) => {
    const confirmed = await confirmAsync({
      title: "Delete this class?",
      message: `${classStudent(cls)?.fullName || "Student not found"}, ${capitalize(cls.dayOfWeek)} at ${time12(cls.startTime)}${cls.classId ? ` (${cls.classId})` : ""}`,
      confirmText: "Delete",
      destructive: true,
    });
    if (!confirmed) return;

    setActing(cls._id);
    try {
      const json = await api.delete<{ success: boolean; message?: string }>(CLASS_API, { id: cls._id });
      if (!json.success) {
        toast.error(json.message || "Delete failed");
        return;
      }
      // A deleted class of today gets its reminders back
      requestReminderSync();
      // Back to the first page of this tab
      if (!todayOnly && page !== 1) setPage(tab, 1);
      else void list.reload();
      void stats.reload();
      void today.reload();
      void refreshGems();
    } catch (e) {
      toast.error(errorMessage(e, "Delete failed"));
    } finally {
      setActing(null);
    }
  };

  /* ── Rows and states of the list ── */
  let rows: RowItem[];
  let emptyState: React.ReactElement;

  if (viewMode === "classes") {
    // Today: every student with a class today in whatever state it is, then the other classes scheduled for the weekday
    const known = new Set(todayItems.map((item) => item.todayClass?._id));
    const extra = todayClasses.filter((cl) => (cl.status === "in-progress" || cl.status === "paused") && !known.has(cl._id));
    extra.forEach((cl) => known.add(cl._id));
    rows = todayOnly
      ? [
          ...extra.map<RowItem>((cls) => ({ kind: "class", key: cls._id, cls })),
          ...todayItems.map<RowItem>((item) => (item.todayClass ? { kind: "class", key: item.todayClass._id, cls: item.todayClass } : { kind: "today", key: item.student._id, item })),
          ...classes.filter((cl) => !known.has(cl._id)).map<RowItem>((cls) => ({ kind: "class", key: cls._id, cls })),
        ]
      : classes.map<RowItem>((cls) => ({ kind: "class", key: cls._id, cls }));
    if (list.pending || (todayOnly && studentsQ.loading)) {
      emptyState = <SkeletonList count={3} lines={3} />;
    } else if (list.error) {
      emptyState = <ErrorState message={list.error} onRetry={list.retry} />;
    } else if (tab === "scheduled") {
      const offerAll = scheduledFilter === "today" && (kpiStats?.scheduled ?? 0) > 0;
      emptyState = (
        <EmptyState
          icon="calendar"
          title={scheduledFilter === "today" ? "No classes today" : "No scheduled classes"}
          message={scheduledFilter === "today" ? bdTodayFormatted(now) : "Tap the plus above to schedule one."}
          actionLabel={offerAll ? `See all ${kpiStats?.scheduled} scheduled` : undefined}
          onAction={offerAll ? () => setScheduledFilter("all") : undefined}
        />
      );
    } else if (tab === "in-progress") {
      emptyState = <EmptyState icon="video" title="No class in progress" message="A class shows here from the moment you start it." />;
    } else {
      emptyState = <EmptyState icon="check-circle" title="No completed classes yet" message="Classes you have ended show here with their attendance." />;
    }
  } else if (viewMode === "students") {
    const studentsFailed = !!studentsQ.error && !studentsQ.data;
    rows = studentsQ.loading || studentsFailed ? [] : filteredStudents.map<RowItem>((student) => ({ kind: "student", key: student._id, student }));
    if (studentsQ.loading) {
      emptyState = <SkeletonList count={4} lines={3} />;
    } else if (studentsFailed) {
      emptyState = <ErrorState message={studentsQ.error} onRetry={studentsQ.retry} />;
    } else {
      emptyState = <EmptyState icon="student" title={search ? "Nobody found" : "No students yet"} message={search ? "Try another name, ID or number." : "Students the office gives you show here."} />;
    }
  } else {
    rows = attTab === "classes" ? completed.map<RowItem>((cls) => ({ kind: "attClass", key: cls._id, cls })) : studentAttendance.map<RowItem>((row) => ({ kind: "attStudent", key: row.key, row }));
    if (attendance.pending) {
      emptyState = <SkeletonList count={4} lines={3} />;
    } else if (attendance.error) {
      emptyState = <ErrorState message={attendance.error} onRetry={attendance.retry} />;
    } else {
      emptyState = <EmptyState icon="clipboard" title="No attendance yet" message="It shows here once you have ended a class." />;
    }
  }

  const showPagination = viewMode === "classes" && !todayOnly && listReady && totalPages > 1;
  const from = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const to = Math.min(page * LIMIT, total);

  const monthFilter = (
    <MonthFilter
      value={filterMonth}
      onChange={(month) => {
        setFilterMonth(month);
        resetPages();
      }}
    />
  );

  const filters: { key: string; label: string; count?: number; on: boolean; open: () => void }[] = [
    { key: "today", label: "Today", on: todayOnly, open: () => (setTab("scheduled"), setScheduledFilter("today")) },
    { key: "scheduled", label: "Scheduled", count: scheduledCount, on: tab === "scheduled" && !todayOnly, open: () => (setTab("scheduled"), setScheduledFilter("all"), setPage("scheduled", 1)) },
    { key: "in-progress", label: "In progress", count: inProgressCount, on: tab === "in-progress", open: () => setTab("in-progress") },
    { key: "completed", label: "Completed", count: completedCount, on: tab === "completed", open: () => setTab("completed") },
  ];

  const header = (
    <View style={{ gap: 16 }}>
      <Segmented<ViewMode>
        value={viewMode}
        onChange={setViewMode}
        options={[
          { value: "classes", label: "Classes" },
          { value: "students", label: "Students" },
          { value: "attendance", label: "Attendance" },
        ]}
      />

      {viewMode === "classes" ? (
        <Animated.View style={[{ gap: 16 }, viewSlide]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAGE }} contentContainerStyle={{ paddingHorizontal: PAGE, gap: 8 }}>
            {filters.map((filter) => (
              <Chip key={filter.key} label={filter.label} count={filter.count || undefined} selected={filter.on} onPress={filter.open} />
            ))}
          </ScrollView>
          {todayOnly ? null : (
            <Animated.View style={[{ gap: 14 }, tabSlide]}>
              {monthFilter}
              {tab === "completed" ? (
                <View>
                  <KpiStrip stats={kpiStats} loading={stats.loading} error={stats.error} onRetry={stats.retry} />
                  <TextLink title="Open the monthly report" onPress={() => nav.go("TeacherMonthlyReport")} style={{ alignSelf: "flex-start", marginTop: 4 }} />
                </View>
              ) : null}
            </Animated.View>
          )}
        </Animated.View>
      ) : null}

      {viewMode === "students" ? (
        <Animated.View style={viewSlide}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search by name, ID, email or phone" />
        </Animated.View>
      ) : null}

      {viewMode === "attendance" ? (
        <Animated.View style={[{ gap: 14 }, viewSlide]}>
          {monthFilter}
          {attendanceReady ? <AttendanceSummary totalDone={completed.length} totalPresent={totalPresent} totalAbsent={totalAbsent} attendancePct={attendancePct} tab={attTab} onTabChange={setAttTab} /> : null}
        </Animated.View>
      ) : null}
    </View>
  );

  const renderRow = (item: RowItem, index: number) => {
    switch (item.kind) {
      case "class":
        return (
          <ClassCard
            cls={item.cls}
            today={todayOnly}
            busy={acting === item.cls._id}
            onAction={(action) => void handleAction(item.cls._id, action)}
            onEndRequest={() => openEnd(item.cls)}
            onEditLink={() => setLinkTarget(item.cls)}
            onMore={() => setMoreTarget(item.cls)}
          />
        );
      case "today":
        return <TodayStudentCard item={item.item} nowMinutes={nowMinutes} onCreate={handleQuickCreate} />;
      default:
        return (
          <GroupRow index={index} count={rows.length} inset={72}>
            {item.kind === "student" ? <StudentRow student={item.student} /> : item.kind === "attClass" ? <AttendanceClassRow cls={item.cls} /> : <AttendanceStudentRow row={item.row} />}
          </GroupRow>
        );
    }
  };

  return (
    <Screen scroll={false} padded={false}>
      <FlatList
        data={rows}
        keyExtractor={(item) => `${item.kind}-${item.key}`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ marginBottom: 16 }}
        ListEmptyComponent={<Animated.View style={rowSlide}>{emptyState}</Animated.View>}
        ListFooterComponent={
          showPagination ? (
            <View style={{ gap: 10, paddingTop: 16 }}>
              <T variant="small" color="muted" center>
                {from} to {to} of {total}
              </T>
              <Pagination page={page} totalPages={totalPages} onChange={(next) => setPage(tab, next)} />
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => <Animated.View style={[rowSlide, index > 0 && (item.kind === "class" || item.kind === "today") ? { marginTop: 12 } : null]}>{renderRow(item, index)}</Animated.View>}
      />

      <NewClassSheet
        visible={showForm}
        onClose={() => setShowForm(false)}
        form={form}
        onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
        students={students}
        courses={courses}
        studentHasSchedule={studentHasSchedule}
        onStudentChange={handleStudentChange}
        onSubmit={() => void handleCreate()}
        submitting={submitting}
        error={formError}
        todayDayKey={todayDayKey}
        nowMinutes={nowMinutes}
      />

      <EndClassSheet
        cls={endTarget}
        acting={!!acting}
        error={endError}
        onClose={() => setEndTarget(null)}
        onConfirm={(attendanceMark, topic) => {
          if (endTarget) void handleAction(endTarget._id, "end", attendanceMark, topic);
        }}
        onUpdateTopic={handleUpdateTopic}
      />

      <ClassDetailsSheet
        cls={moreTarget}
        onClose={() => setMoreTarget(null)}
        onChangeType={setTypeTarget}
        onEditLink={setLinkTarget}
        onReset={(cls) => void handleAction(cls._id, "reset")}
        onDelete={(cls) => void handleDelete(cls)}
      />
      <MeetLinkSheet cls={linkTarget} onClose={() => setLinkTarget(null)} onSave={handleUpdateMeetLink} />
      <ClassTypeSheet cls={typeTarget} onClose={() => setTypeTarget(null)} onPick={(cls, classType) => void handleUpdateClassType(cls, classType)} />
    </Screen>
  );
}
