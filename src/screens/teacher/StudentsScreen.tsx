import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { successFeedback } from "@/lib/device";
import { useDebounced, useFetch } from "@/lib/hooks";
import { useHeaderAction } from "@/navigation/AppHeader";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { AssignStudentSheet } from "@/screens/teacher/students/AssignStudentSheet";
import { EditScheduleSheet } from "@/screens/teacher/students/EditScheduleSheet";
import { HistoryTab } from "@/screens/teacher/students/HistoryTab";
import { StudentCard } from "@/screens/teacher/students/StudentCard";
import { StudentSheet } from "@/screens/teacher/students/StudentSheet";
import { ConfirmUnassignSheet, UnassignStatementSheet } from "@/screens/teacher/students/UnassignSheets";
import { PAGE_SIZE_OPTIONS, courseTitle, sendJson, todayLongDate, type StudentsReply, type TeacherStudent, type UnassignStatement, type UnassignTarget } from "@/screens/teacher/students/shared";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, EmptyState, ErrorState, PAGE, Pagination, Row, Screen, SearchBar, Segmented, Select, SkeletonList, SwitchView, T, toast } from "@/ui";

type Tab = "students" | "history";

/** Teacher "My Students": the assigned students with their schedules, assigning by Student ID, unassigning, and the unassign history */
export default function TeacherStudentsScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useTeacher();
  const listRef = useRef<FlatList<TeacherStudent>>(null);

  const [tab, setTab] = useState<Tab>("students");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [showAssign, setShowAssign] = useState(false);
  const [opened, setOpened] = useState<TeacherStudent | null>(null);
  const [editing, setEditing] = useState<TeacherStudent | null>(null);
  const [confirmUnassign, setConfirmUnassign] = useState<UnassignTarget | null>(null);
  const [unassigning, setUnassigning] = useState(false);
  const [statement, setStatement] = useState<UnassignStatement | null>(null);
  const [actionError, setActionError] = useState("");

  // Search, page and page size reach the server together, 300 ms after the last change
  const query = useDebounced(
    useMemo(() => ({ page, limit, search }), [page, limit, search]),
    300
  );
  const { data, loading, refreshing, error, refresh, reload, retry } = useFetch<StudentsReply>("/api/teacher-portal/students", query);

  const failed = !loading && (!!error || data?.success === false);
  const firstLoad = loading && (!data || !!error);
  const students = firstLoad || failed ? [] : (data?.students ?? []);
  const total = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const shownPage = data?.pagination?.page ?? page;
  const shownLimit = data?.pagination?.limit ?? limit;

  useHeaderAction("user-plus", "Add a student", () => setShowAssign(true));

  // Unassigning the last student of the last page would leave an empty page behind
  useEffect(() => {
    if (!loading && data?.success && (data.students?.length ?? 0) === 0 && total > 0 && page > totalPages) setPage(totalPages);
  }, [loading, data, total, totalPages, page]);

  const goToPage = (next: number) => {
    setPage(next);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const handleUnassign = async (note: string) => {
    const target = confirmUnassign;
    if (!target) return;
    setUnassigning(true);
    setActionError("");
    const result = await sendJson("PATCH", `/api/teacher-portal/students/${target._id}/unassign`, { note }, "The student could not be unassigned.", "No internet connection. Please try again.");
    setUnassigning(false);
    setConfirmUnassign(null);
    if (!result.ok) {
      setActionError(result.message);
      return;
    }
    successFeedback();
    void reload();
    // Offer the official statement to send to the student on WhatsApp
    setStatement({
      student: { fullName: target.fullName, studentId: target.studentId, phone: target.phone, course: target.course },
      note,
      teacherName: profile?.fullName || "Your Teacher",
      date: todayLongDate(),
    });
  };

  // The total of the whole list, not of a search in it
  const wholeTotal = useRef(0);
  if (data?.success && !query.search && !search) wholeTotal.current = total;

  const switcher = (
    <Segmented<Tab>
      value={tab}
      onChange={setTab}
      options={[
        { value: "students", label: wholeTotal.current ? `${wholeTotal.current} assigned` : "Assigned" },
        { value: "history", label: "History" },
      ]}
    />
  );

  return (
    <Screen scroll={false} padded={false}>
      <SwitchView index={tab === "students" ? 0 : 1} style={{ flex: 1, gap: 0 }}>
        {tab === "students" ? (
          <FlatList
            ref={listRef}
            data={students}
            keyExtractor={(item) => String(item._id)}
            renderItem={({ item }) => (
              <StudentCard
                student={item}
                onOpen={() => setOpened(item)}
                onEdit={() => setEditing(item)}
              />
            )}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={{ opacity: loading && !firstLoad ? 0.55 : 1 }}
            contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, gap: 12, paddingBottom: 40 + insets.bottom }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
            ListHeaderComponent={
              <View style={{ gap: 14, marginBottom: 4 }}>
                <SearchBar
                  value={search}
                  onChangeText={(text) => {
                    setSearch(text);
                    setPage(1);
                  }}
                  placeholder="Search by name, ID, email or phone"
                />
                {switcher}
                {search && !firstLoad && !failed && total > 0 ? (
                  <T variant="small" color="muted">
                    {total} found
                  </T>
                ) : null}
                {actionError ? <Banner tone="danger" message={actionError} onClose={() => setActionError("")} /> : null}
              </View>
            }
            ListEmptyComponent={
              firstLoad ? (
                <SkeletonList count={4} lines={4} />
              ) : failed ? (
                <ErrorState title="Could not load your students" message={error || data?.message} onRetry={retry} />
              ) : (
                <EmptyState
                  icon="student"
                  title={search ? "Nobody found" : "No students yet"}
                  message={search ? "Try another name, ID or number." : "Add a student with their student ID."}
                  actionLabel={search ? undefined : "Add a student"}
                  onAction={search ? undefined : () => setShowAssign(true)}
                />
              )
            }
            ListFooterComponent={
              total > PAGE_SIZE_OPTIONS[0] ? (
                <View style={{ gap: 12, paddingTop: 8 }}>
                  <Pagination page={shownPage} totalPages={totalPages} onChange={goToPage} />
                  <Row justify="space-between" gap={12}>
                    <T variant="small" color="muted">
                      {(shownPage - 1) * shownLimit + 1} to {Math.min(shownPage * shownLimit, total)} of {total}
                    </T>
                    <Select<number>
                      compact
                      title="Students on a page"
                      value={shownLimit}
                      options={PAGE_SIZE_OPTIONS.map((size) => ({ value: size, label: `${size} a page` }))}
                      onChange={(next) => {
                        setLimit(next);
                        goToPage(1);
                      }}
                      containerStyle={{ width: 136 }}
                    />
                  </Row>
                </View>
              ) : undefined
            }
          />
        ) : (
          <HistoryTab switcher={switcher} />
        )}
      </SwitchView>

      <StudentSheet
        student={opened}
        onClose={() => setOpened(null)}
        onEdit={setEditing}
        onUnassign={(student) => setConfirmUnassign({ _id: student._id, fullName: student.fullName ?? "", studentId: student.studentId ?? "", phone: student.phone, course: courseTitle(student.course) || undefined })}
      />
      <AssignStudentSheet visible={showAssign} onClose={() => setShowAssign(false)} onAssigned={() => void reload()} />

      <EditScheduleSheet
        student={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          toast.success("Schedule saved");
          void reload();
        }}
      />

      <ConfirmUnassignSheet student={confirmUnassign} loading={unassigning} onCancel={() => setConfirmUnassign(null)} onConfirm={(note) => void handleUnassign(note)} />

      <UnassignStatementSheet data={statement} onClose={() => setStatement(null)} />
    </Screen>
  );
}
