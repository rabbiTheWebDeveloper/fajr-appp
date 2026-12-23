/** Phone country codes for the trial sign-up form: the same list, in the same order, as the website's booking form */
export interface DialCode {
  iso: string;
  country: string;
  code: string;
}

export const DIAL_CODES: DialCode[] = [
  { iso: "BD", country: "Bangladesh", code: "880" },
  { iso: "GB", country: "United Kingdom", code: "44" },
  { iso: "US", country: "United States", code: "1" },
  { iso: "CA", country: "Canada", code: "1" },
  { iso: "AU", country: "Australia", code: "61" },
  { iso: "SA", country: "Saudi Arabia", code: "966" },
  { iso: "AE", country: "United Arab Emirates", code: "971" },
  { iso: "QA", country: "Qatar", code: "974" },
  { iso: "KW", country: "Kuwait", code: "965" },
  { iso: "OM", country: "Oman", code: "968" },
  { iso: "BH", country: "Bahrain", code: "973" },
  { iso: "MY", country: "Malaysia", code: "60" },
  { iso: "SG", country: "Singapore", code: "65" },
  { iso: "IN", country: "India", code: "91" },
  { iso: "PK", country: "Pakistan", code: "92" },
  { iso: "IE", country: "Ireland", code: "353" },
  { iso: "DE", country: "Germany", code: "49" },
  { iso: "FR", country: "France", code: "33" },
  { iso: "IT", country: "Italy", code: "39" },
  { iso: "NL", country: "Netherlands", code: "31" },
  { iso: "SE", country: "Sweden", code: "46" },
  { iso: "NZ", country: "New Zealand", code: "64" },
  { iso: "ZA", country: "South Africa", code: "27" },
  { iso: "NG", country: "Nigeria", code: "234" },
];

/** "+8801712345678" from a country and a number typed the local way ("01712-345678"), or null when it is not a phone number */
export function fullPhoneNumber(iso: string, typed: string): string | null {
  const dial = DIAL_CODES.find((d) => d.iso === iso);
  if (!dial) return null;
  let digits = typed.replace(/\D/g, "");
  // Typed or pasted with the country code already in front ("+880 1712…", "00880 1712…")
  if (/^\s*(\+|00)/.test(typed)) {
    digits = digits.replace(/^00/, "");
    if (!digits.startsWith(dial.code)) return null;
    digits = digits.slice(dial.code.length);
  } else if (dial.iso === "BD" && /^8801/.test(digits)) {
    digits = digits.slice(3);
  }
  const local = digits.replace(/^0+/, "");
  if (dial.iso === "BD") return /^1[3-9]\d{8}$/.test(local) ? `+880${local}` : null;
  return local.length >= 6 && dial.code.length + local.length <= 15 ? `+${dial.code}${local}` : null;
}
