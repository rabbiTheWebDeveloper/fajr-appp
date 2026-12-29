import React, { useMemo, useState } from "react";
import { Pressable, useWindowDimensions } from "react-native";

import { errorMessage } from "@/api/client";
import { tapFeedback } from "@/lib/device";
import { printHtml, shareHtmlAsPdf } from "@/lib/files";
import { idCardPhotoForExport } from "@/lib/id-card-photo";
import { IdCardBack, IdCardFront } from "@/screens/student/settings/IdCard";
import { CARD_WIDTH, idCardFileName, idCardHtml, idCardModel, type CardSide } from "@/screens/student/settings/id-card";
import type { StudentRecord } from "@/screens/student/settings/types";
import { Button, PAGE, Row, Segmented, SwitchView, T, toast } from "@/ui";

type Job = CardSide | "print";

/** The student's ID card, front and back, with download (as a PDF to save or share) and print */
export function IdCardTab({ profile }: { profile: StudentRecord }) {
  const { width: windowWidth } = useWindowDimensions();
  const [side, setSide] = useState<CardSide>("front");
  const [busy, setBusy] = useState<Job | null>(null);

  const model = useMemo(() => idCardModel(profile), [profile]);
  // The design is 320 wide; on a narrower phone the whole card scales down with it (page padding 20)
  const cardWidth = Math.min(CARD_WIDTH, windowWidth - 2 * PAGE);

  const flip = () => {
    tapFeedback();
    setSide((current) => (current === "front" ? "back" : "front"));
  };

  const run = async (job: Job) => {
    if (busy) return;
    setBusy(job);
    try {
      // The face-centred photo when it loads, otherwise the original (a PDF page cannot fall back by itself)
      const card = { ...model, photoUrl: await idCardPhotoForExport(model.photoUrl) };
      if (job === "print") await printHtml(idCardHtml(card, ["front", "back"]));
      else await shareHtmlAsPdf(idCardHtml(card, [job]), idCardFileName(card, job));
    } catch (e) {
      toast.error(errorMessage(e, job === "print" ? "Failed to print ID card. Please try again." : "Failed to download ID card. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Segmented
        value={side}
        onChange={setSide}
        options={[
          { value: "front", label: "Front" },
          { value: "back", label: "Back" },
        ]}
      />
      <Pressable onPress={flip} accessibilityRole="button" accessibilityHint="Turns the card over" style={{ alignSelf: "center" }}>
        <SwitchView index={side === "front" ? 0 : 1}>{side === "front" ? <IdCardFront model={model} width={cardWidth} /> : <IdCardBack width={cardWidth} />}</SwitchView>
      </Pressable>
      <Row gap={10}>
        <Button title="Download" icon="download" style={{ flex: 1 }} block loading={busy === side} disabled={busy !== null} onPress={() => void run(side)} accessibilityLabel={`Download the ${side} as a PDF`} />
        <Button title="Print" icon="printer" variant="outline" style={{ flex: 1 }} block loading={busy === "print"} disabled={busy !== null} onPress={() => void run("print")} />
      </Row>
      <T variant="small" color="muted" center>
        Tap the card to turn it over. Download saves the side you see as a PDF; Print prints both.
      </T>
    </>
  );
}
