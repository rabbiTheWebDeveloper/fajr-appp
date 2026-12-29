import React from "react";

import { tapFeedback } from "@/lib/device";
import { SALARY_LOCK_MESSAGE, SALARY_LOCK_THRESHOLD } from "@/lib/teacher-salary-lock";
import { useNav } from "@/navigation/nav";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { radius } from "@/theme/palette";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, PAGE, PressScale, T } from "@/ui";

/**
 * Sits under the warning strip on every teacher page while any salary month is locked for being under the
 * class-percentage threshold, as on the website. It disappears by itself once the office releases the lock or the
 * salary is paid. Tapping it opens the Salary tab.
 */
export function SalaryLockBanner({ onSalaryPage, inPage }: { onSalaryPage?: boolean; inPage?: boolean }) {
  const { c } = useTheme();
  const nav = useNav();
  const { salaryLocks } = useTeacher();

  if (salaryLocks.length === 0) return null;

  const months = salaryLocks.map((lock) => `${lock.month}${lock.classPercentage !== null ? ` (${lock.classPercentage}%)` : ""}`).join(", ");
  const message = `${months} মাসের ক্লাস পার্সেন্টেজ ${SALARY_LOCK_THRESHOLD}%-এর নিচে হওয়ায় স্যালারি ইনভয়েস লক করা হয়েছে। ${SALARY_LOCK_MESSAGE}`;

  return (
    <PressScale
      accessibilityRole={onSalaryPage ? "alert" : "button"}
      accessibilityLabel={onSalaryPage ? message : `${message} Opens the Salary page.`}
      onPress={
        onSalaryPage
          ? undefined
          : () => {
              tapFeedback();
              nav.go("TeacherSalary");
            }
      }
      scaleTo={0.985}
      style={[{ flexDirection: "row", gap: 11, paddingVertical: 13, paddingHorizontal: 15, borderRadius: radius.md, backgroundColor: c.warningSoft }, inPage ? null : { marginHorizontal: PAGE, marginBottom: 10 }]}
    >
      <Icon name="lock" size={20} color={c.warningText} weight="fill" />
      <T variant="small" style={{ flex: 1 }}>
        {message}
        {onSalaryPage ? null : (
          <T variant="smallStrong" color="warning">
            {" বিস্তারিত দেখুন"}
          </T>
        )}
      </T>
    </PressScale>
  );
}
