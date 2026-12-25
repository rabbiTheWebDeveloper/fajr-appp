import React from "react";
import { Pressable, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";

import { tapFeedback } from "@/lib/device";
import { SALARY_LOCK_MESSAGE, SALARY_LOCK_THRESHOLD } from "@/lib/teacher-salary-lock";
import { useNav } from "@/navigation/nav";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { useTheme } from "@/theme/ThemeContext";

/**
 * Sits under the warning strip on every teacher page while any salary month is locked for being under the
 * class-percentage threshold, as on the website. It disappears by itself once the office releases the lock or the
 * salary is paid. Tapping it opens the Salary tab.
 */
export function SalaryLockBanner({ onSalaryPage }: { onSalaryPage?: boolean }) {
  const { c } = useTheme();
  const nav = useNav();
  const { salaryLocks } = useTeacher();

  if (salaryLocks.length === 0) return null;

  const months = salaryLocks.map((lock) => `${lock.month}${lock.classPercentage !== null ? ` (${lock.classPercentage}%)` : ""}`).join(", ");
  const message = `${months} মাসের ক্লাস পার্সেন্টেজ ${SALARY_LOCK_THRESHOLD}%-এর নিচে হওয়ায় স্যালারি ইনভয়েস লক করা হয়েছে। ${SALARY_LOCK_MESSAGE}`;

  return (
    <Pressable
      accessibilityRole={onSalaryPage ? "alert" : "button"}
      accessibilityLabel={onSalaryPage ? message : `${message} Opens the Salary page.`}
      disabled={onSalaryPage}
      onPress={() => {
        tapFeedback();
        nav.go("TeacherSalary");
      }}
      android_ripple={{ color: c.border }}
      style={{ marginTop: 8, flexDirection: "row", alignItems: "flex-start", gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 2, borderColor: c.warning, backgroundColor: c.warningSoft }}
    >
      <Feather name="lock" size={18} color={c.warning} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: c.warningText, fontSize: 13, lineHeight: 19, fontWeight: "700" }}>
          {message}
          {onSalaryPage ? null : <Text style={{ textDecorationLine: "underline" }}>{" বিস্তারিত দেখুন"}</Text>}
        </Text>
      </View>
    </Pressable>
  );
}
