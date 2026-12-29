import type { SlotDay } from "@/lib/teacher-slot-shared";

/** A class a student already has with the teacher: its time cannot be offered again */
export interface BookedClass {
  startMins: number;
  endMins: number;
  startTime: string;
  endTime: string;
  duration: number;
  durationLabel: string;
  studentName: string;
  studentCode: string;
  courseTitle: string;
  source: string;
}

/** A time the teacher offered for new students */
export interface InterestedSlot {
  _id: string;
  day: SlotDay;
  startTime: string;
  endTime: string;
  startMins: number;
  endMins: number;
  duration: number;
  courses?: { _id: string; title: string }[];
  targetAudience?: "any" | "kids" | "adults" | "female" | "male";
  status: "open" | "assigned" | "cancelled";
  /** Who got the slot, once the office gave it to a student */
  assignedStudent?: { fullName?: string; studentId?: string } | null;
  note?: string;
  createdAt?: string;
}

/** GET /api/teacher-portal/slots/interested */
export interface SlotsReply {
  success?: boolean;
  message?: string;
  bookedByDay?: Record<string, BookedClass[]>;
  interestedSlots?: InterestedSlot[];
  courses?: { _id: string; title: string }[];
}

export type Audience = NonNullable<InterestedSlot["targetAudience"]>;

export const AUDIENCES: { value: Audience; label: string }[] = [
  { value: "any", label: "যে কেউ" },
  { value: "kids", label: "শিশু" },
  { value: "adults", label: "প্রাপ্তবয়স্ক" },
  { value: "female", label: "মহিলা" },
  { value: "male", label: "পুরুষ" },
];
