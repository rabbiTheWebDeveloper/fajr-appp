import React, { useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatDateTime, timeAgo } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { useTheme } from "@/theme/ThemeContext";
import { Badge, Card, EmptyState, ErrorState, Icon, PAGE, Pagination, Row, Screen, Sheet, SkeletonList, T } from "@/ui";

/** One notice, as GET /api/teacher-portal/notices?page=&limit= returns it in `notices` */
interface Notice {
  _id: string;
  title: string;
  content: string[];
  bottomQuote?: string;
  signOff?: string;
  createdAt: string;
  isActive: boolean;
}

interface NoticesReply {
  success?: boolean;
  message?: string;
  notices?: Notice[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

const LIMIT = 10;
const READ_KEY = "fajr.teacherNoticesRead";
/** Older notices are not marked as new, whether this phone has opened them or not */
const NEW_DAYS = 14;

const paragraphsOf = (notice: Notice): string[] => (Array.isArray(notice.content) ? notice.content : [String(notice.content ?? "")]).filter((text) => text.trim());

/** The notices opened on this phone: the server does not keep who has read what */
function useReadNotices() {
  const [read, setRead] = useState<string[] | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(READ_KEY)
      .then((text) => setRead(text ? (JSON.parse(text) as string[]) : []))
      .catch(() => setRead([]));
  }, []);
  const markRead = (id: string) =>
    setRead((prev) => {
      if (prev?.includes(id)) return prev;
      const next = [id, ...(prev ?? [])].slice(0, 100);
      AsyncStorage.setItem(READ_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  const isNew = (notice: Notice) => read !== null && notice.isActive && !read.includes(notice._id) && Date.now() - new Date(notice.createdAt).getTime() < NEW_DAYS * 86_400_000;
  return { isNew, markRead };
}

/** Every notice sent to teachers, ten to a page; tap one to read it in full */
export default function TeacherAnnouncementsScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef<React.ComponentRef<typeof FlatList<Notice>>>(null);
  const { isNew, markRead } = useReadNotices();

  const [page, setPage] = useState(1);
  // Which page the list on screen belongs to
  const [loadedPage, setLoadedPage] = useState<number | null>(null);
  // Kept after closing so the sheet does not empty while it slides away
  const [openNotice, setOpenNotice] = useState<Notice | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data, loading, refreshing, error, refresh, retry } = useFetch<NoticesReply>("/api/teacher-portal/notices", { page, limit: LIMIT }, { onData: () => setLoadedPage(page) });

  const ready = !!data?.success && loadedPage === page && !loading;
  const notices = ready ? (data?.notices ?? []) : [];
  const totalPages = data?.pagination?.totalPages || 1;

  const changePage = (next: number) => {
    setPage(next);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const open = (notice: Notice) => {
    markRead(notice._id);
    setOpenNotice(notice);
    setSheetOpen(true);
  };

  return (
    <Screen scroll={false} padded={false}>
      <FlatList
        ref={listRef}
        data={notices}
        extraData={isNew}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, gap: 12, paddingBottom: 40 + insets.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
        ListEmptyComponent={
          loading || (!ready && !error && data?.success !== false) ? (
            <SkeletonList count={5} lines={3} />
          ) : !ready ? (
            <ErrorState message={error || data?.message} onRetry={retry} />
          ) : (
            <EmptyState icon="megaphone" title="No announcements yet" message="What the academy writes to its teachers shows here." />
          )
        }
        ListFooterComponent={ready && totalPages > 1 ? <Pagination page={page} totalPages={totalPages} onChange={changePage} style={{ marginTop: 4 }} /> : undefined}
        renderItem={({ item }) => {
          const fresh = isNew(item);
          const first = paragraphsOf(item)[0];
          return (
            <Card onPress={() => open(item)} style={{ gap: 9 }}>
              <Row gap={12} align="flex-start">
                <Icon name="megaphone" size={24} color={item.isActive ? c.primary : c.textFaint} weight={fresh ? "fill" : "regular"} />
                <T variant="title" numberOfLines={2} style={{ flex: 1 }}>
                  {item.title}
                </T>
                {fresh ? <View accessible accessibilityLabel="New" style={{ width: 10, height: 10, borderRadius: 5, marginTop: 8, backgroundColor: c.primary }} /> : null}
              </Row>
              {first ? (
                <T color="muted" numberOfLines={3}>
                  {first}
                </T>
              ) : null}
              <Row justify="space-between" gap={12}>
                <T variant="small" color="faint">
                  {timeAgo(item.createdAt)}
                </T>
                {item.isActive ? null : <Badge label="Past" />}
              </Row>
            </Card>
          );
        }}
      />

      <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={openNotice?.title} subtitle={openNotice ? formatDateTime(openNotice.createdAt) : undefined}>
        {openNotice ? (
          <>
            {paragraphsOf(openNotice).map((paragraph, i) => (
              <T key={i} selectable style={{ fontSize: 16.5, lineHeight: 27 }}>
                {paragraph}
              </T>
            ))}
            {openNotice.bottomQuote ? (
              <Card>
                <T variant="bodyStrong" selectable>
                  {openNotice.bottomQuote}
                </T>
              </Card>
            ) : null}
            {openNotice.signOff ? (
              <T color="muted" selectable>
                {openNotice.signOff
                  .split(",")
                  .map((part) => part.trim())
                  .filter(Boolean)
                  .join(",\n")}
              </T>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
