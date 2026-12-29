import React from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { formatDate, formatMoney } from "@/lib/format";
import { IdCardPhotoGuide } from "@/screens/shared/IdCardPhotoGuide";
import { courseNameOf, type PageMessage, type ProfileForm, type StudentRecord } from "@/screens/student/settings/types";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Banner, Button, InfoRow, Input, ListGroup, type Option, Row, Section, Select, T } from "@/ui";

const GENDER_OPTIONS: Option[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export interface ProfileErrors {
  fullName?: string;
  age?: string;
}

interface ProfileTabProps {
  profile: StudentRecord;
  form: ProfileForm;
  errors: ProfileErrors;
  message: PageMessage | null;
  saving: boolean;
  uploading: boolean;
  onChange: (patch: Partial<ProfileForm>) => void;
  onPickPhoto: () => void;
  onSave: () => void;
}

/** The editable student and guardian details, and the read-only academic record */
export function ProfileTab({ profile, form, errors, message, saving, uploading, onChange, onPickPhoto, onSave }: ProfileTabProps) {
  const { c } = useTheme();
  const course = courseNameOf(profile);
  const admission = profile.admissionDate ? formatDate(profile.admissionDate, "long", "") : "";
  const monthlyFee = Number(profile.monthlyFee) || 0;

  return (
    <>
      <View style={{ alignItems: "center", gap: 4 }}>
        <Pressable onPress={uploading ? undefined : onPickPhoto} accessibilityRole="button" accessibilityLabel="Change profile photo" accessibilityState={{ busy: uploading }} style={{ alignItems: "center" }}>
          <View>
            <Avatar uri={form.avatar || null} name={form.fullName || "S"} size={92} />
            {uploading ? (
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 46, alignItems: "center", justifyContent: "center", backgroundColor: c.overlay }}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            ) : null}
          </View>
          <T variant="h2" center style={{ marginTop: 8 }}>
            {profile.fullName || "Student"}
          </T>
          <T variant="smallStrong" color="primary" style={{ paddingVertical: 4 }}>
            {uploading ? "Uploading…" : "Change photo"}
          </T>
        </Pressable>
        <IdCardPhotoGuide />
      </View>

      {message ? <Banner tone={message.ok ? "success" : "danger"} message={message.text} /> : null}

      <Section title="Student" gap={14}>
        <Input label="Full name" required value={form.fullName} onChangeText={(fullName) => onChange({ fullName })} placeholder="Student's full name" error={errors.fullName} autoCapitalize="words" />
        <Row gap={12} align="flex-start">
          <Input label="Age" value={form.age} onChangeText={(age) => onChange({ age: age.replace(/[^0-9]/g, "") })} placeholder="10" keyboardType="number-pad" maxLength={3} error={errors.age} containerStyle={{ flex: 1 }} />
          <Select label="Gender" required title="Gender" value={form.gender} options={GENDER_OPTIONS} onChange={(gender) => onChange({ gender })} containerStyle={{ flex: 1.4 }} />
        </Row>
        <Input label="Phone" icon="phone" value={form.phone} onChangeText={(phone) => onChange({ phone })} placeholder="+880 1800 000000" keyboardType="phone-pad" />
        <Input label="WhatsApp, for updates" icon="whatsapp" value={form.whatsappNumber} onChangeText={(whatsappNumber) => onChange({ whatsappNumber })} placeholder="WhatsApp number" keyboardType="phone-pad" />
      </Section>

      <Section title="Parents" gap={14}>
        <Input label="Father or guardian" value={form.fatherName} onChangeText={(fatherName) => onChange({ fatherName })} placeholder="Name" autoCapitalize="words" />
        <Input label="Mother" value={form.motherName} onChangeText={(motherName) => onChange({ motherName })} placeholder="Name" autoCapitalize="words" />
      </Section>

      <Button title={saving ? "Saving…" : "Save changes"} size="lg" block loading={saving} disabled={uploading} onPress={onSave} />

      <Section title="Set by the academy">
        <ListGroup inset={16}>
          <InfoRow label="Student ID" value={profile.studentId || "—"} />
          <InfoRow label="Login email" value={profile.email || "—"} />
          <InfoRow label="Course" value={course || "Not assigned yet"} />
          <InfoRow label="Teacher" value={profile.teacherName || "Not assigned yet"} />
          {admission ? <InfoRow label="Admission date" value={admission} /> : null}
          {monthlyFee > 0 ? <InfoRow label="Monthly fee" value={formatMoney(monthlyFee)} /> : null}
        </ListGroup>
      </Section>
    </>
  );
}
