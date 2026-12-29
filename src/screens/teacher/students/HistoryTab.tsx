import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFetch } from "@/lib/hooks";
import { formatHistoryDate, photoUrl, type HistoryEvent, type HistoryReply } from "@/screens/teacher/students/shared";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, EmptyState, ErrorState, GroupRow, PAGE, Row, SearchBar, SkeletonList, T } from "@/ui";

function HistoryRow({ event }: { event: HistoryEvent }) {
  const { student } = event;
  return (
    <Row gap={14} align="flex-start" style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
      <Avatar uri={photoUrl(student?.avatar)} name={student?.fullName || "S"} size={44} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <T variant="bodyStrong" numberOfLines={1}>
          {student?.fullName || "Student"}
        </T>
        <T variant="small" color="muted" selectable>
          {[student?.course?.title, student?.studentId].filter(Boolean).join(", ")}
        </T>
        <T variant="small" color="faint">
          Assigned {formatHistoryDate(event.assignedAt)}
        </T>
        {event.unassignedAt ? (
          <T variant="small" color="warning">
            Unassigned {formatHistoryDate(event.unassignedAt)}
          </T>
        ) : event.isActive ? (
          <T variant="small" color="success">
            Still with you
          </T>
        ) : null}
        {event.note ? (
          <T variant="small" color="muted">
            “{event.note}”
          </T>
        ) : null}
      </View>
    </Row>
  );
}

/** Every period a student was assigned to this teacher, newest change first */
export function HistoryTab({ switcher }: { switcher: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading, refreshing, error, refresh, retry } = useFetch<HistoryReply>("/api/teacher-portal/student-history");
  const [search, setSearch] = useState("");

  const failed = !loading && (!!error || data?.success === false);
  const history = useMemo(() => (data?.success ? (data.history ?? []) : []), [data]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return history.filter((ev) => ev.student?.fullName?.toLowerCase().includes(query) || ev.student?.studentId?.toLowerCase().includes(query) || ev.student?.phone?.includes(query));
  }, [history, search]);
  const rows = loading || failed ? [] : filtered;

  return (
    <FlatList
      data={rows}
      keyExtractor={(item, index) => `${item.student?._id ?? "s"}-${item.assignedAt ?? ""}-${index}`}
      renderItem={({ item, index }) => (
        <GroupRow index={index} count={rows.length} inset={74}>
          <HistoryRow event={item} />
        </GroupRow>
      )}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, paddingBottom: 40 + insets.bottom }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
      ListHeaderComponentStyle={{ marginBottom: 16 }}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search by name, ID or phone" />
          {switcher}
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <SkeletonList count={4} lines={3} />
        ) : failed ? (
          <ErrorState message={error || data?.message} onRetry={retry} />
        ) : search && history.length ? (
          <EmptyState icon="search" title="Nobody found" message="Try another name, ID or number." />
        ) : (
          <EmptyState icon="clock" title="No history yet" message="Students you were given, and those who left your list, show here with the dates." />
        )
      }
    />
  );
}
