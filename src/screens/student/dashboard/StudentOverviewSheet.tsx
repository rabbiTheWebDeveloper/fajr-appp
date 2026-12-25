import React from "react";
import { View } from "react-native";

import { copyText, openExternal } from "@/lib/device";
import { formatMoney } from "@/lib/format";
import type { DashboardStats } from "@/lib/student-dashboard-shared";
import { minsToDisplay } from "@/lib/teacher-slot-shared";
import { useNav } from "@/navigation/nav";
import type { RouteName } from "@/navigation/routes";
import type { StudentProfile } from "@/screens/student/StudentContext";
import { useTheme } from "@/theme/ThemeContext";
import { gradients } from "@/theme/palette";
import { Avatar, Button, Card, GradientCard, Icon, Row, Sheet, T, type IconName } from "@/ui";

interface StudentOverviewSheetProps {
  visible: boolean;
  onClose: () => void;
  student: StudentProfile | null;
  stats: DashboardStats | null;
}

const HERO_GRADIENT = [gradients.navyDeep[0], "#1e3a8a"] as const;

/**
 * The student's whole picture on one sheet: ID (with copy), account status, weekly classes, attendance, streak,
 * profile details, today's classes, the week's routine and the fee. The phone version of the website's
 * "Student Full Overview" modal on the dashboard.
 */
export default function StudentOverviewSheet({ visible, onClose, student, stats }: StudentOverviewSheetProps) {
  const { c } = useTheme();
  const nav = useNav();

  const open = (route: RouteName) => {
    onClose();
    nav.go(route);
  };

  const todayClasses = stats?.todayClasses ?? [];
  const weekDays = stats?.week ?? [];
  const scheduledDays = weekDays.filter((d) => d.planned > 0).length;
  const weeklyClasses = stats?.weeklyClasses ?? weekDays.reduce((sum, d) => sum + d.planned, 0);
  const attendancePct = stats?.monthlyAttendance?.percentage;
  const parents = [student?.fatherName, student?.motherName].filter(Boolean).join(" / ");
  const ageGender = [student?.age ? `${student.age} yrs` : null, student?.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : null].filter(Boolean).join(" · ");
  const showFee = !!(stats?.fee || student?.monthlyFee || student?.admissionFee);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      full
      title="Student Full Overview"
      subtitle="Your ID, details, classes and fees in one place"
      footer={
        <Row gap={10}>
          <Button title="My Classes" variant="secondary" style={{ flex: 1 }} block onPress={() => open("StudentClasses")} />
          <Button title="Full Schedule" variant="secondary" style={{ flex: 1 }} block onPress={() => open("StudentSchedule")} />
        </Row>
      }
    >
      {/* ── Who: avatar, name and the copyable student ID ── */}
      <GradientCard gradient={HERO_GRADIENT} padding={16}>
        <Row gap={14}>
          <View style={{ padding: 2, borderRadius: 16, backgroundColor: c.gold }}>
            <Avatar uri={student?.avatar} name={student?.fullName} size={60} square />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <T variant="h2" color="#ffffff" numberOfLines={2}>
              {student?.fullName || "Student Profile"}
            </T>
            <Row gap={6} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(52,211,153,0.3)" }}>
              <Icon name="hash" size={13} color="#34d399" />
              <T variant="mono" color="#6ee7b7" weight="800" selectable>
                {student?.studentId || "Generating..."}
              </T>
            </Row>
          </View>
        </Row>
        {student?.studentId ? (
          <Button title="Copy Student ID" icon="copy" variant="secondary" size="sm" style={{ marginTop: 12, alignSelf: "flex-start" }} onPress={() => void copyText(student.studentId, "Student ID copied")} />
        ) : null}
      </GradientCard>

      {/* ── Quick numbers ── */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        <MiniStat label="Account Status" value={titleOf(student?.status) || "Active"} icon="check-circle" color={c.successText} />
        <MiniStat label="Weekly Classes" value={`${weeklyClasses} / wk`} icon="calendar" color={c.primaryText} />
        <MiniStat label="Attendance" value={attendancePct !== null && attendancePct !== undefined ? `${attendancePct}%` : "New"} icon="award" color={c.infoText} />
        <MiniStat label="Streak" value={`${stats?.streakCount ?? 0} days`} icon="zap" color={c.warningText} />
      </View>

      {/* ── Student information ── */}
      <Card padding={0}>
        <SectionBar title="Student Information" icon="user" action="Edit Profile" onAction={() => open("StudentSettings")} />
        <View style={{ padding: 12, gap: 8 }}>
          <InfoRow icon="user" label="Full Name" value={student?.fullName} />
          <InfoRow icon="book" label="Enrolled Course" value={student?.course || "Assigned shortly"} />
          <InfoRow icon="book-open" label="Assigned Instructor" value={student?.teacherName || "Will be assigned shortly"} />
          <InfoRow icon="mail" label="Email" value={student?.email} />
          <InfoRow icon="phone" label="Phone" value={student?.phone} />
          <InfoRow icon="message-circle" label="WhatsApp" value={student?.whatsappNumber} />
          <InfoRow icon="users" label="Parents" value={parents} />
          <InfoRow icon="star" label="Age / Gender" value={ageGender} />
        </View>
      </Card>

      {/* ── Classes and the week's routine ── */}
      <Card padding={0}>
        <SectionBar title="My Classes & Schedule" icon="video" action="All Classes" onAction={() => open("StudentClasses")} />
        <View style={{ padding: 12, gap: 12 }}>
          {todayClasses.length > 0 ? (
            <View style={{ gap: 8 }}>
              <T variant="label" color="faint">
                Today's Classes ({todayClasses.length})
              </T>
              {todayClasses.map((cls) => (
                <View key={cls.key} style={{ gap: 6, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.primarySoft }}>
                  <T variant="bodyStrong" numberOfLines={1}>
                    {cls.courseTitle || student?.course || "Live Class"}
                  </T>
                  <T variant="small" color="muted" numberOfLines={1}>
                    Instructor: {cls.teacherName || student?.teacherName || "Instructor"}
                  </T>
                  <Row gap={8} justify="space-between">
                    <Row gap={5}>
                      <Icon name="clock" size={13} color={c.primaryText} />
                      <T variant="smallStrong" color="primary">
                        {minsToDisplay(cls.startMins)} – {minsToDisplay(cls.endMins)}
                      </T>
                    </Row>
                    {cls.meetLink && cls.state === "live" ? <Button title="Join Live" variant="success" size="sm" onPress={() => void openExternal(cls.meetLink)} /> : null}
                  </Row>
                </View>
              ))}
            </View>
          ) : (
            <View style={{ alignItems: "center", gap: 4, padding: 14, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: c.borderStrong, backgroundColor: c.surfaceAlt }}>
              <Icon name="calendar" size={24} color={c.primary} />
              <T variant="smallStrong" center>
                {weeklyClasses > 0 ? "No classes scheduled for today" : "Your class schedule is being arranged"}
              </T>
              <T variant="caption" color="muted" center>
                {weeklyClasses > 0
                  ? `You have ${weeklyClasses} class${weeklyClasses === 1 ? "" : "es"} across ${scheduledDays} day${scheduledDays === 1 ? "" : "s"} this week.`
                  : "Our academic team will assign your instructor and weekly class times shortly. Your live class links will appear right here automatically."}
              </T>
            </View>
          )}

          {weekDays.length > 0 ? (
            <View style={{ gap: 8 }}>
              <T variant="label" color="faint">
                Weekly Routine Snapshot
              </T>
              <View style={{ flexDirection: "row", gap: 5 }}>
                {weekDays.map((d) => {
                  const hasClass = d.planned > 0 || d.held > 0;
                  const count = d.planned || d.held;
                  const bg = d.isToday ? c.primary : hasClass ? c.successSoft : c.surfaceAlt;
                  const fg = d.isToday ? "#ffffff" : hasClass ? c.successText : c.textFaint;
                  return (
                    <View
                      key={d.dateKey}
                      accessibilityLabel={`${d.label}${d.isToday ? ", today" : ""}: ${hasClass ? `${count} class${count === 1 ? "" : "es"}` : "no class"}`}
                      style={{ flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 10, backgroundColor: bg, borderWidth: 1, borderColor: d.isToday ? c.primary : c.border }}
                    >
                      <T variant="caption" color={fg} weight="800">
                        {d.label}
                      </T>
                      <T variant="smallStrong" color={fg} style={{ marginTop: 2 }}>
                        {hasClass ? `${count}` : "—"}
                      </T>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </Card>

      {/* ── Fee summary ── */}
      {showFee ? (
        <Card onPress={() => open("StudentPayments")} padding={14}>
          <Row gap={12}>
            <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: c.successSoft }}>
              <Icon name="credit-card" size={19} color={c.successText} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="bodyStrong">Tuition & Fee Status</T>
              <T variant="small" color="muted">
                {student?.monthlyFee ? `Monthly Fee: ${formatMoney(student.monthlyFee)}` : "Fee details in Payments"}
                {student?.admissionFee ? ` · Admission: ${formatMoney(student.admissionFee)}` : ""}
              </T>
            </View>
            <Icon name="chevron-right" size={18} color={c.textFaint} />
          </Row>
        </Card>
      ) : null}
    </Sheet>
  );
}

function titleOf(value?: string | null): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function MiniStat({ label, value, icon, color }: { label: string; value: string; icon: IconName; color: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexBasis: "47%", flexGrow: 1, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceAlt, gap: 4 }}>
      <T variant="label" color="faint" numberOfLines={1}>
        {label}
      </T>
      <Row gap={6}>
        <Icon name={icon} size={15} color={color} />
        <T variant="bodyStrong" color={color} weight="800" numberOfLines={1} style={{ flexShrink: 1 }}>
          {value}
        </T>
      </Row>
    </View>
  );
}

function SectionBar({ title, icon, action, onAction }: { title: string; icon: IconName; action: string; onAction: () => void }) {
  const { c } = useTheme();
  return (
    <Row justify="space-between" style={{ paddingLeft: 14, paddingRight: 6, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: c.border, backgroundColor: c.surfaceAlt, borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
      <Row gap={6} style={{ flexShrink: 1 }}>
        <Icon name={icon} size={14} color={c.primary} />
        <T variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
          {title}
        </T>
      </Row>
      <Button title={action} variant="ghost" size="sm" onPress={onAction} />
    </Row>
  );
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value?: string | null }) {
  const { c } = useTheme();
  if (!value) return null;
  return (
    <Row gap={10} align="flex-start" style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: c.surfaceAlt }}>
      <Icon name={icon} size={14} color={c.textFaint} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T variant="caption" color="faint">
          {label}
        </T>
        <T variant="smallStrong" selectable>
          {value}
        </T>
      </View>
    </Row>
  );
}
