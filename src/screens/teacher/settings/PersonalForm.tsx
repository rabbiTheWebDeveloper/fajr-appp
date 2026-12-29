import React from "react";

import { openExternal } from "@/lib/device";
import { JoinDateField } from "@/screens/teacher/settings/JoinDateField";
import { getJoinDateInputValue, getServiceDuration } from "@/screens/teacher/settings/types";
import type { SettingsProfile } from "@/screens/teacher/settings/useSettingsProfile";
import { Banner, Button, Choices, Field, InfoRow, Input, ListGroup, Row, Section, TextLink } from "@/ui";

const GENDERS = [
  { value: "male", label: "Male, Ustadh" },
  { value: "female", label: "Female, Ustadha" },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => ({ value: group, label: group }));

/** Identity, contact numbers, addresses, the NID or birth certificate and the words about the teacher */
export function PersonalForm({ settings, onVerifyEmail }: { settings: SettingsProfile; onVerifyEmail: () => void }) {
  const { profile, updatePersonal, uploadingNID } = settings;
  const nidValue = profile?.nidOrBirthCertificatePicture || "";
  // A typed NID number is not a file: only an uploaded or pasted link can be opened
  const nidIsLink = /^https?:\/\//i.test(nidValue.trim());
  const service = getServiceDuration(profile?.joinDate);

  return (
    <>
      <Section title="About you" gap={14}>
        <Input label="Full name" required value={profile?.fullName || ""} onChangeText={(text) => updatePersonal("fullName", text)} autoCapitalize="words" />
        <Field label="Gender">
          <Choices columns={2} accessibilityLabel="Gender" value={profile?.gender || "male"} options={GENDERS} onChange={(value) => updatePersonal("gender", value)} />
        </Field>
        <Field label="Blood group" required>
          <Choices columns={4} accessibilityLabel="Blood group" value={profile?.bloodGroup || "A+"} options={BLOOD_GROUPS} onChange={(value) => updatePersonal("bloodGroup", value)} />
        </Field>
        <Input
          label="About your teaching"
          multiline
          value={profile?.bio || ""}
          onChangeText={(text) => updatePersonal("bio", text)}
          placeholder="Where you studied, how you teach, and what you want for your students"
        />
      </Section>

      <Section title="Contact" gap={14}>
        <Input label="Phone" icon="phone" value={profile?.phone || ""} onChangeText={(text) => updatePersonal("phone", text)} placeholder="+880 1800 000000" keyboardType="phone-pad" />
        <Input
          label="Emergency contact"
          required
          icon="phone"
          value={profile?.emergencyContactNumber || ""}
          onChangeText={(text) => updatePersonal("emergencyContactNumber", text)}
          placeholder="Someone we can call for you"
          keyboardType="phone-pad"
        />
        <Input label="Present address" required multiline value={profile?.presentAddress || ""} onChangeText={(text) => updatePersonal("presentAddress", text)} placeholder="House, road, area, city" />
        <Input label="Permanent address" required multiline value={profile?.permanentAddress || ""} onChangeText={(text) => updatePersonal("permanentAddress", text)} placeholder="Village, police station, district" />
      </Section>

      <Section title="At Fajr Academy" gap={14}>
        <JoinDateField
          label="Joining date"
          required
          value={getJoinDateInputValue(profile?.joinDate)}
          onChange={(dateKey) => updatePersonal("joinDate", dateKey)}
          hint={service ? `${service} with the academy` : undefined}
        />
        <Input label="Department and role" value={profile?.currentService || ""} onChangeText={(text) => updatePersonal("currentService", text)} placeholder="Senior teacher, Qur'an and Tajweed" />
      </Section>

      <Section title="NID or birth certificate" gap={14}>
        <Input value={nidValue} onChangeText={(text) => updatePersonal("nidOrBirthCertificatePicture", text)} accessibilityLabel="NID number or a link to the document" placeholder="NID number, or a link to the document" autoCapitalize="none" autoCorrect={false} />
        <Row gap={10}>
          <Button title={uploadingNID ? "Uploading…" : nidValue ? "Replace the file" : "Upload a photo or PDF"} icon="upload-cloud" variant="soft" block style={{ flex: 1 }} loading={uploadingNID} onPress={() => void settings.uploadNid()} />
          {nidIsLink ? <Button title="Open" icon="eye" variant="secondary" onPress={() => void openExternal(nidValue.trim())} /> : null}
        </Row>
      </Section>

      <Section title="Set by the academy">
        <ListGroup inset={16}>
          <InfoRow label="Teacher ID" value={profile?.teacherId || "—"} />
          <InfoRow label="Designation" value={profile?.designation || "—"} />
          <InfoRow label="Email" value={profile?.email || "—"} />
        </ListGroup>
        {profile?.email && !profile.emailVerified ? (
          <Banner tone="warning" message="This email is not verified yet.">
            <TextLink title="Verify it" onPress={onVerifyEmail} style={{ alignSelf: "flex-start", paddingVertical: 0 }} />
          </Banner>
        ) : null}
      </Section>
    </>
  );
}
