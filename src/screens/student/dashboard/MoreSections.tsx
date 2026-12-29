import React from "react";

import { useNav } from "@/navigation/nav";
import { Card, ListGroup, ListItem, Section, T } from "@/ui";

/** The verse or hadith of the day. (It is not always a hadith, so it is not labelled as one.) */
export function InspirationCard({ inspiration }: { inspiration: { arabic: string; english: string; source: string } }) {
  return (
    <Section title="A reminder for today">
      <Card style={{ gap: 8 }}>
        <T center style={{ fontSize: 23, lineHeight: 44, writingDirection: "rtl" }}>
          {inspiration.arabic}
        </T>
        <T center>{inspiration.english}</T>
        <T variant="small" color="faint" center>
          {inspiration.source}
        </T>
      </Card>
    </Section>
  );
}

/** The way to the Qur'an practice player */
export function PracticeRow() {
  const nav = useNav();
  return (
    <ListGroup>
      <ListItem icon="book-open" title="Practise the Qur'an" subtitle="Listen verse by verse with Mishary Rashid Alafasy and repeat after him" subtitleLines={2} onPress={() => nav.go("StudentQuran")} />
    </ListGroup>
  );
}
