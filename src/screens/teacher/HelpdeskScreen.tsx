import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, ScrollView, View } from "react-native";

import { api } from "@/api/client";
import { useFetch } from "@/lib/hooks";
import { useNav } from "@/navigation/nav";
import { CreateTicketSheet } from "@/screens/teacher/helpdesk/CreateTicketSheet";
import { TicketDetailSheet, type SheetNotice } from "@/screens/teacher/helpdesk/TicketDetailSheet";
import {
  CATEGORIES,
  EMPTY_COUNTS,
  FAQ_ITEMS,
  PAGE_SIZE,
  STATUS_TABS,
  TICKETS_PATH,
  isActiveStatus,
  mergeTicket,
  type StatusTab,
  type TicketItem,
  type TicketStatus,
  type TicketsReply,
} from "@/screens/teacher/helpdesk/helpdesk-utils";
import { OpenTicketCard, TicketRow } from "@/screens/teacher/helpdesk/parts";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Card, Chip, EmptyState, ErrorState, Icon, ListGroup, ListItem, PAGE, Pagination, Screen, SearchBar, Section, Select, SkeletonList, SwitchView, T, toast } from "@/ui";

const CATEGORY_FILTER_OPTIONS = [{ value: "all", label: "All topics" }, ...CATEGORIES.map((cat) => ({ value: cat.label, label: cat.short }))];

/** Teacher's Helpdesk: support tickets with a chat thread per ticket (the website's /teacher/teacher-helpdesk and /teacher/tickets) */
export default function TeacherHelpdeskScreen() {
  const { c } = useTheme();
  const nav = useNav();

  /* ── List state ── */
  const [page, setPage] = useState(1);
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [fetchedActive, setFetchedActive] = useState<TicketItem | null>(null);
  const [activeTick, setActiveTick] = useState(0);

  /* ── Sheets ── */
  const [createOpen, setCreateOpen] = useState(false);
  const [createSeq, setCreateSeq] = useState(0);
  const [createCategory, setCreateCategory] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailSeq, setDetailSeq] = useState(0);
  const [detailTicket, setDetailTicket] = useState<TicketItem | null>(null);
  const [notice, setNotice] = useState<SheetNotice | null>(null);

  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const noticeSeq = useRef(0);
  const detailOpenRef = useRef(false);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  /* ── Data ── */
  const list = useFetch<TicketsReply>(TICKETS_PATH, {
    page,
    limit: PAGE_SIZE,
    status: statusTab === "all" ? undefined : statusTab,
    category: categoryFilter === "all" ? undefined : categoryFilter,
    search: search || undefined,
  });
  const { setData, reload, refresh } = list;
  const loading = list.loading;
  const tickets = useMemo(() => list.data?.tickets ?? [], [list.data]);
  const totalPages = list.data?.totalPages || 1;
  const statusCounts = list.data?.statusCounts ?? EMPTY_COUNTS;

  const openCount = statusCounts.open ?? 0;
  const progressCount = statusCounts["in-progress"] ?? 0;
  const onHoldCount = statusCounts["on-hold"] ?? 0;
  const resolvedCount = statusCounts.resolved ?? 0;
  const closedCount = statusCounts.closed ?? 0;
  const lifetimeTotal = openCount + progressCount + onHoldCount + resolvedCount + closedCount;
  // Only one ticket can be open / in progress / on hold at a time (the server enforces it on create)
  const activeStatus: TicketStatus | null = progressCount > 0 ? "in-progress" : onHoldCount > 0 ? "on-hold" : openCount > 0 ? "open" : null;
  const hasActiveTicket = activeStatus !== null;

  // Active ticket: prefer the copy in the current list, otherwise fetch it independently of tab / page
  const activeInList = tickets.find((t) => isActiveStatus(t.status)) ?? null;
  const activeTicket: TicketItem | null = !activeStatus ? null : (activeInList ?? (fetchedActive && isActiveStatus(fetchedActive.status) ? fetchedActive : null));
  const needsActiveFetch = !!activeStatus && !activeInList;

  useEffect(() => {
    if (!needsActiveFetch || !activeStatus) return undefined;
    let cancelled = false;
    api
      .get<TicketsReply>(TICKETS_PATH, { status: activeStatus, limit: 1 })
      .then((d) => {
        if (!cancelled && d.success) setFetchedActive(d.tickets?.[0] ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [needsActiveFetch, activeStatus, activeTick]);

  /** Push an updated ticket into every place it is displayed */
  const syncTicket = useCallback(
    (upd: TicketItem) => {
      setData((prev) => (prev ? { ...prev, tickets: (prev.tickets ?? []).map((t) => (t._id === upd._id ? mergeTicket(t, upd) : t)) } : prev));
      setDetailTicket((prev) => (prev && prev._id === upd._id ? mergeTicket(prev, upd) : prev));
      setFetchedActive((prev) => (prev && prev._id === upd._id ? mergeTicket(prev, upd) : prev));
    },
    [setData]
  );

  // Live refresh of the open conversation (every 30s while an active ticket is open)
  const detailId = detailTicket?._id;
  const detailStatus = detailTicket?.status;
  const detailCode = detailTicket?.ticketId;
  useEffect(() => {
    if (!detailOpen || !detailId || !isActiveStatus(detailStatus)) return undefined;
    const tick = async () => {
      if (AppState.currentState !== "active") return;
      try {
        const d = await api.get<TicketsReply>(TICKETS_PATH, { search: detailCode || "", limit: 5 });
        const found = d.tickets?.find((t) => t._id === detailId);
        if (found) syncTicket(found);
      } catch {
        /* silent */
      }
    };
    const timer = setInterval(() => void tick(), 30000);
    return () => clearInterval(timer);
  }, [detailOpen, detailId, detailStatus, detailCode, syncTicket]);

  /* ── Messages: inside the ticket sheet while it is open (a toast would sit behind it), a toast otherwise ── */
  const notify = useCallback((type: "success" | "error", text: string) => {
    if (!detailOpenRef.current) {
      if (type === "success") toast.success(text);
      else toast.error(text);
      return;
    }
    noticeSeq.current += 1;
    setNotice({ id: noticeSeq.current, type, text });
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3800);
    return () => clearTimeout(timer);
  }, [notice]);

  /* ── Actions ── */
  const openDetail = (t: TicketItem) => {
    detailOpenRef.current = true;
    setNotice(null);
    setDetailTicket(t);
    setDetailSeq((n) => n + 1);
    setDetailOpen(true);
  };

  const closeDetail = () => {
    detailOpenRef.current = false;
    setDetailOpen(false);
  };

  const openCreate = (catLabel?: string) => {
    if (hasActiveTicket && activeTicket) {
      openDetail(activeTicket);
      notify("error", "This ticket is still open. Write here, or close it to start a new one.");
      return;
    }
    setCreateCategory(catLabel || "");
    setCreateSeq((n) => n + 1);
    setCreateOpen(true);
  };

  const changeTab = (key: StatusTab) => {
    setStatusTab(key);
    setPage(1);
  };
  const resetFilters = () => {
    setStatusTab("all");
    setCategoryFilter("all");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };
  const filtersActive = statusTab !== "all" || categoryFilter !== "all" || !!search;

  const onRefresh = async () => {
    setActiveTick((n) => n + 1);
    await refresh();
  };

  /* ── Derived UI ── */
  const tabCount = (k: StatusTab) => (k === "all" ? lifetimeTotal : (statusCounts[k] ?? 0));
  const visibleTabs = STATUS_TABS.filter((t) => t.key !== "on-hold" || onHoldCount > 0 || statusTab === "on-hold");
  // Search and filters are only worth their room once there is something to look through
  const showFilters = lifetimeTotal > 3 || filtersActive;

  return (
    <Screen onRefresh={onRefresh} refreshing={list.refreshing}>
      <T color="muted">Coordinators usually reply within 2 to 4 hours, Saturday to Thursday.</T>

      {activeTicket ? (
        <Section title="Your open ticket">
          <OpenTicketCard ticket={activeTicket} onPress={() => openDetail(activeTicket)} />
        </Section>
      ) : null}

      <Section title="Start a request">
        {hasActiveTicket ? <Banner tone="info" message="You can have one open ticket at a time. Add more in the one above, or close it to start a new one." /> : null}
        <ListGroup>
          {CATEGORIES.map((cat) => (
            <ListItem key={cat.label} icon={cat.icon} title={cat.short} subtitle={cat.desc} chevron onPress={() => openCreate(cat.label)} />
          ))}
        </ListGroup>
      </Section>

      <Section title="Your tickets">
        {showFilters ? (
          <View style={{ gap: 12 }}>
            <SearchBar value={searchInput} onChangeText={setSearchInput} placeholder="Search your tickets" />
            <Select
              compact
              icon="filter"
              title="What is it about?"
              value={categoryFilter}
              options={CATEGORY_FILTER_OPTIONS}
              searchable={false}
              onChange={(value) => {
                setCategoryFilter(value);
                setPage(1);
              }}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={{ marginHorizontal: -PAGE }} contentContainerStyle={{ paddingHorizontal: PAGE, gap: 8 }}>
              {visibleTabs.map((tab) => (
                <Chip key={tab.key} label={tab.label} count={tabCount(tab.key)} selected={statusTab === tab.key} onPress={() => changeTab(tab.key)} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <SwitchView index={STATUS_TABS.findIndex((t) => t.key === statusTab) * 1000 + page} style={{ gap: 14 }}>
          {loading ? (
            <SkeletonList count={3} />
          ) : list.error ? (
            <Card padding={0}>
              <ErrorState compact message={list.error} onRetry={list.retry} />
            </Card>
          ) : tickets.length === 0 ? (
            <Card padding={0}>
              {filtersActive ? (
                <EmptyState compact icon="search" title="Nothing found" actionLabel="Show all tickets" onAction={resetFilters} />
              ) : (
                <EmptyState compact icon="life-buoy" title="No tickets yet" message="What you ask above shows here, with the replies." />
              )}
            </Card>
          ) : (
            <>
              <ListGroup>
                {tickets.map((ticket) => (
                  <TicketRow key={ticket._id} ticket={ticket} onPress={() => openDetail(ticket)} />
                ))}
              </ListGroup>
              {totalPages > 1 ? <Pagination page={page} totalPages={totalPages} onChange={setPage} /> : null}
            </>
          )}
        </SwitchView>
      </Section>

      <Section title="Common questions">
        <ListGroup inset={16}>
          {FAQ_ITEMS.map((item, idx) => {
            const open = expandedFaq === idx;
            return (
              <View key={item.q}>
                <ListItem title={item.q} titleLines={3} right={<Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={c.textFaint} />} onPress={() => setExpandedFaq(open ? null : idx)} />
                {open ? (
                  <T color="muted" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                    {item.a}
                  </T>
                ) : null}
              </View>
            );
          })}
        </ListGroup>
      </Section>

      <Section title="Something sensitive?">
        <ListGroup>
          <ListItem icon="crown" title="Write to the CEO" subtitle="Ask for a meeting or report a problem" chevron onPress={() => nav.go("TeacherCeoRequest")} />
        </ListGroup>
      </Section>

      <CreateTicketSheet
        key={`create-${createSeq}`}
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        initialCategory={createCategory}
        onCreated={(ticket) => {
          if (ticket) {
            openDetail(ticket);
            notify("success", "Sent. The reply will show here.");
          } else {
            toast.success("Your ticket is sent");
          }
          // The new ticket is the newest: show it at the top of page 1
          if (page !== 1) setPage(1);
          else void reload();
        }}
      />

      <TicketDetailSheet
        key={`detail-${detailSeq}`}
        visible={detailOpen}
        onClose={closeDetail}
        ticket={detailTicket}
        notice={notice}
        onDismissNotice={() => setNotice(null)}
        notify={notify}
        onSync={syncTicket}
        onReload={() => void reload()}
      />
    </Screen>
  );
}
