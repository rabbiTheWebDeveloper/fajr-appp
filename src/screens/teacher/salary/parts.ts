import { banglaDigits } from "@/lib/format";
import type { PaymentWindow } from "@/screens/teacher/salary/payment-info";

/** Whether the account can be changed now, and until or from when: the days are the academy's */
export function paymentWindowText({ isOpen, days, hours, minutes }: PaymentWindow): string {
  const left = banglaDigits(days > 0 ? `${days} দিন ${hours} ঘণ্টা` : hours > 0 ? `${hours} ঘণ্টা ${minutes} মিনিট` : `${minutes} মিনিট`);
  return isOpen ? `পেমেন্ট তথ্য প্রতি মাসের ১৫ থেকে ০২ তারিখ রাত ১১:৫৯ পর্যন্ত বদলানো যায়। আর ${left} খোলা আছে।` : `পেমেন্ট তথ্য এখন বদলানো যাবে না, ১৫ তারিখে আবার খুলবে। আর ${left} বাকি।`;
}
