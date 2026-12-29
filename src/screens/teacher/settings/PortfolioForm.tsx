import React, { useState } from "react";
import { View } from "react-native";

import { openExternal, openInApp } from "@/lib/device";
import { academyClock } from "@/lib/format";
import { SUGGESTED_EXPERTISE } from "@/lib/teacher-profile-helper";
import type { Achievement, Experience, Qualification } from "@/screens/teacher/settings/types";
import type { SettingsProfile } from "@/screens/teacher/settings/useSettingsProfile";
import { useTheme } from "@/theme/ThemeContext";
import { Button, Card, Field, IconButton, Input, PressScale, Row, Section, T, TextLink, Icon } from "@/ui";

/** What the public page shows: one line about the teacher, a link, skills, experience, qualifications, achievements and results */
export function PortfolioForm({ settings }: { settings: SettingsProfile }) {
  const { profile, updatePortfolio, setPortfolioList } = settings;
  const [newSkill, setNewSkill] = useState("");

  const expertise = profile?.keyExpertise || [];
  const experiences = profile?.experiences || [];
  const qualifications = profile?.qualifications || [];
  const achievements = profile?.achievements || [];
  const portfolioUrl = (profile?.portfolioUrl || "").trim();

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (!expertise.includes(trimmed)) setPortfolioList("keyExpertise", [...expertise, trimmed]);
    setNewSkill("");
  };
  const removeSkill = (skill: string) => setPortfolioList("keyExpertise", expertise.filter((t) => t !== skill));

  const updateExperience = (index: number, field: keyof Experience, value: string) => setPortfolioList("experiences", experiences.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const updateQualification = (index: number, field: keyof Qualification, value: string | number) => setPortfolioList("qualifications", qualifications.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const updateAchievement = (index: number, field: keyof Achievement, value: string) => setPortfolioList("achievements", achievements.map((item, i) => (i === index ? { ...item, [field]: value } : item)));

  return (
    <>
      <Section title="In one line" gap={14}>
        <Input
          label="Under your name"
          value={profile?.portfolioHeadline || ""}
          onChangeText={(text) => updatePortfolio("portfolioHeadline", text)}
          placeholder="Tajweed teacher with an Ijazah, 7 years with children"
        />
        <Input
          label="Your website or channel"
          icon="globe"
          value={profile?.portfolioUrl || ""}
          onChangeText={(text) => updatePortfolio("portfolioUrl", text)}
          placeholder="Website, LinkedIn or YouTube link"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Row gap={18}>
          {portfolioUrl ? <TextLink title="Open the link" onPress={() => void openExternal(portfolioUrl.startsWith("http") ? portfolioUrl : `https://${portfolioUrl}`)} style={{ paddingVertical: 0 }} /> : null}
          <TextLink title="See your public page" onPress={() => void openInApp("/teacher-portfolio")} style={{ paddingVertical: 0 }} />
        </Row>
      </Section>

      <Section title="What you teach best" gap={14}>
        {expertise.length ? (
          <Row gap={8} wrap>
            {expertise.map((skill, index) => (
              <SkillChip key={`${skill}-${index}`} label={skill} icon="x" on accessibilityLabel={`Remove ${skill}`} onPress={() => removeSkill(skill)} />
            ))}
          </Row>
        ) : null}
        <Row gap={10}>
          <Input
            containerStyle={{ flex: 1 }}
            value={newSkill}
            onChangeText={setNewSkill}
            placeholder="Add a skill"
            returnKeyType="done"
            submitBehavior="submit"
            onSubmitEditing={() => addSkill(newSkill)}
            accessibilityLabel="New skill"
          />
          <Button title="Add" variant="soft" disabled={!newSkill.trim()} onPress={() => addSkill(newSkill)} />
        </Row>
        <Field label="Often chosen">
          <Row gap={8} wrap>
            {SUGGESTED_EXPERTISE.filter((skill) => !expertise.includes(skill)).map((skill) => (
              <SkillChip key={skill} label={skill} icon="plus" accessibilityLabel={`Add ${skill}`} onPress={() => addSkill(skill)} />
            ))}
          </Row>
        </Field>
      </Section>

      <EntryList title="Teaching experience" empty="Where you taught before, and for how long." addLabel="Add a place" onAdd={() => setPortfolioList("experiences", [...experiences, { institute: "", position: "", time: "", description: "" }])}>
        {experiences.map((item, index) => (
          <Entry key={index} title={item.institute?.trim() || `Place ${index + 1}`} onRemove={() => setPortfolioList("experiences", experiences.filter((_, i) => i !== index))}>
            <Input label="Academy, school or madrasah" required value={item.institute || ""} onChangeText={(text) => updateExperience(index, "institute", text)} placeholder="Al-Madinah Qur'an Academy" />
            <Input label="Your role" required value={item.position || ""} onChangeText={(text) => updateExperience(index, "position", text)} placeholder="Tajweed teacher" />
            <Input label="When" required value={item.time || ""} onChangeText={(text) => updateExperience(index, "time", text)} placeholder="2020 to 2023, or 3 years" />
            <Input label="What you did" value={item.description || ""} onChangeText={(text) => updateExperience(index, "description", text)} placeholder="Taught 80 hifz students" />
          </Entry>
        ))}
      </EntryList>

      <EntryList
        title="Sanad and degrees"
        empty="Your degrees, certificates and sanad."
        addLabel="Add a degree"
        // A new row starts on the current year, as on the website
        onAdd={() => setPortfolioList("qualifications", [...qualifications, { degree: "", institute: "", passingYear: academyClock().getUTCFullYear() }])}
      >
        {qualifications.map((item, index) => (
          <Entry key={index} title={item.degree?.trim() || `Degree ${index + 1}`} onRemove={() => setPortfolioList("qualifications", qualifications.filter((_, i) => i !== index))}>
            <Input label="Degree or sanad" value={item.degree || ""} onChangeText={(text) => updateQualification(index, "degree", text)} placeholder="Dawra-e-Hadith" />
            <Input label="Madrasah or university" value={item.institute || ""} onChangeText={(text) => updateQualification(index, "institute", text)} placeholder="Name of the institute" />
            <Input
              label="Year"
              value={item.passingYear ? String(item.passingYear) : ""}
              onChangeText={(text) => updateQualification(index, "passingYear", parseInt(text.replace(/\D/g, ""), 10) || "")}
              placeholder="2018"
              keyboardType="number-pad"
              maxLength={4}
            />
          </Entry>
        ))}
      </EntryList>

      <EntryList title="Achievements" empty="Ijazahs, awards and recitation prizes." addLabel="Add an achievement" onAdd={() => setPortfolioList("achievements", [...achievements, { title: "", year: "", description: "" }])}>
        {achievements.map((item, index) => (
          <Entry key={index} title={item.title?.trim() || `Achievement ${index + 1}`} onRemove={() => setPortfolioList("achievements", achievements.filter((_, i) => i !== index))}>
            <Input label="What it is" required value={item.title || ""} onChangeText={(text) => updateAchievement(index, "title", text)} placeholder="Ijazah in Hafs from Asim" />
            <Input label="Year" value={item.year || ""} onChangeText={(text) => updateAchievement(index, "year", text)} placeholder="2023" />
            <Input label="Who gave it" value={item.description || ""} onChangeText={(text) => updateAchievement(index, "description", text)} placeholder="Name of the institute or teacher" />
          </Entry>
        ))}
      </EntryList>

      <Section title="Your students' results" gap={14}>
        <Input
          multiline
          value={profile?.impact || ""}
          onChangeText={(text) => updatePortfolio("impact", text)}
          placeholder="How many students you taught, who finished hifz, how their tajweed improved"
          hint="Numbers help: students taught, hifz completed, tajweed, adab."
          accessibilityLabel="Your students' results"
        />
      </Section>
    </>
  );
}

function SkillChip({ label, icon, on, accessibilityLabel, onPress }: { label: string; icon: "x" | "plus"; on?: boolean; accessibilityLabel: string; onPress: () => void }) {
  const { c } = useTheme();
  const fg = on ? c.primaryText : c.textMuted;
  return (
    <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={{ flexDirection: "row", alignItems: "center", gap: 7, minHeight: 38, maxWidth: "100%", paddingHorizontal: 13, borderRadius: 11, backgroundColor: on ? c.primarySoft : c.surface }}>
      {on ? null : <Icon name={icon} size={13} color={fg} />}
      <T variant="smallStrong" color={fg} style={{ flexShrink: 1 }}>
        {label}
      </T>
      {on ? <Icon name={icon} size={13} color={fg} /> : null}
    </PressScale>
  );
}

/** A list the teacher builds: its entries, then a button for one more */
function EntryList({ title, empty, addLabel, onAdd, children }: { title: string; empty: string; addLabel: string; onAdd: () => void; children: React.ReactNode[] }) {
  return (
    <Section title={title} gap={12}>
      {children.length ? (
        children
      ) : (
        <T variant="small" color="muted" style={{ marginHorizontal: 2, marginTop: -6 }}>
          {empty}
        </T>
      )}
      <Button title={addLabel} icon="plus" variant="soft" block onPress={onAdd} />
    </Section>
  );
}

function Entry({ title, onRemove, children }: { title: string; onRemove: () => void; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <Card style={{ gap: 12 }}>
      <Row gap={10}>
        <View style={{ flex: 1 }}>
          <T variant="bodyStrong" numberOfLines={2}>
            {title}
          </T>
        </View>
        <IconButton icon="trash-2" size={40} color={c.dangerText} accessibilityLabel={`Remove ${title}`} onPress={onRemove} style={{ marginRight: -8, marginVertical: -6 }} />
      </Row>
      {children}
    </Card>
  );
}
