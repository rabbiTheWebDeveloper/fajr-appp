import React, { useEffect, useState } from "react";
import { Image, Pressable, View, useWindowDimensions } from "react-native";

import { openWhatsApp, tapFeedback } from "@/lib/device";
import { shareHtmlAsPdf } from "@/lib/files";
import { idCardPhotoForExport, idCardPhotoUrl } from "@/lib/id-card-photo";
import { Button, Card, EmptyState, Icon, PAGE, Row, Segmented, SwitchView, T, Text, toast } from "@/ui";

import {
  ACCENT_GOLD,
  CARD_BACKGROUND,
  CARD_BACK_URL,
  CARD_HEIGHT,
  CARD_TEMPLATE_URL,
  CARD_WIDTH,
  DESIGNATION_COLOR,
  DETAILS_BOTTOM,
  DETAILS_PADDING,
  DETAILS_TOP,
  idCardFields,
  idCardFileName,
  idCardHtml,
  type CardSide,
} from "@/screens/teacher/settings/id-card";
import type { TeacherProfileData } from "@/screens/teacher/settings/types";

const SIDE_OPTIONS: { value: CardSide; label: string }[] = [
  { value: "front", label: "Front" },
  { value: "back", label: "Back" },
];

/** The portrait takes the top 250 of the card's 520 */
const PORTRAIT_HEIGHT = 250;

const SUPPORT_WHATSAPP = "8801410764581";
const APPROVAL_REQUEST = "Hello Fajr Academy Support, I would like to request Teacher ID Card approval.";

/** The official teacher ID card once an admin approved it, and the locked notice until then */
export function IdCardTab({ profile }: { profile: TeacherProfileData | null }) {
  const { width: windowWidth } = useWindowDimensions();
  const [side, setSide] = useState<CardSide>("front");
  const [exporting, setExporting] = useState<CardSide | null>(null);

  const status = profile?.idCardStatus;
  const rejected = status === "rejected";

  /** The website saves a PNG of the card; the app shares the same card as a PDF */
  const share = async (which: CardSide) => {
    setExporting(which);
    try {
      // The face-centred photo when it loads, otherwise the original (a PDF page cannot fall back by itself)
      const photo = which === "front" ? await idCardPhotoForExport(idCardFields(profile).photoUrl) : undefined;
      await shareHtmlAsPdf(idCardHtml(profile, which, photo), idCardFileName(profile, which));
    } catch {
      toast.error("Could not prepare the ID card. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  const flip = () => {
    tapFeedback();
    setSide((current) => (current === "front" ? "back" : "front"));
  };

  if (status !== "approved") {
    return (
      <>
        <Card padding={0}>
          <EmptyState
            icon={rejected ? "alert-circle" : "id-card"}
            title={rejected ? "Your card was not approved" : "Your card is being checked"}
            message={
              rejected
                ? "Check that your photo, designation and NID are up to date, then ask the office again."
                : "The office looks at your photo and details first. Your card opens here as soon as it is approved."
            }
          />
        </Card>
        <Button title="Ask the office on WhatsApp" icon="whatsapp" variant="soft" block onPress={() => void openWhatsApp(SUPPORT_WHATSAPP, APPROVAL_REQUEST)} />
      </>
    );
  }

  // The card keeps the website's 320 x 520 shape and shrinks only when the phone is narrower than that
  const cardWidth = Math.min(CARD_WIDTH, windowWidth - 2 * PAGE);

  return (
    <>
      <Segmented value={side} onChange={setSide} options={SIDE_OPTIONS} />
      <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel={`Your ID card, ${side}`} accessibilityHint="Turns the card over" style={{ alignSelf: "center" }}>
        <SwitchView index={side === "front" ? 0 : 1}>
          <IdCardView profile={profile} side={side} width={cardWidth} />
        </SwitchView>
      </Pressable>
      <Row gap={10}>
        <Button title="Save front" icon="download" style={{ flex: 1 }} block loading={exporting === "front"} disabled={exporting !== null} onPress={() => void share("front")} />
        <Button title="Save back" icon="download" variant="outline" style={{ flex: 1 }} block loading={exporting === "back"} disabled={exporting !== null} onPress={() => void share("back")} />
      </Row>
      <T variant="small" color="muted" center>
        Tap the card to turn it over. Each side is saved as a PDF.
      </T>
    </>
  );
}

/** The card itself, drawn natively over the website's template artwork. `width` scales every measure. */
function IdCardView({ profile, side, width }: { profile: TeacherProfileData | null; side: CardSide; width: number }) {
  const k = width / CARD_WIDTH;
  const fields = idCardFields(profile);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoAspect, setPhotoAspect] = useState<number | null>(null);
  // A Cloudinary photo is first asked for as a crop centred on the face; if that cannot load, the original
  const [cropFailed, setCropFailed] = useState(false);
  const cropped = fields.photoUrl ? idCardPhotoUrl(fields.photoUrl) : "";
  const photoSource = cropped && cropped !== fields.photoUrl && !cropFailed ? cropped : fields.photoUrl;
  useEffect(() => {
    setPhotoFailed(false);
    setCropFailed(false);
    setPhotoAspect(null);
  }, [fields.photoUrl]);
  const frame = { width, height: CARD_HEIGHT * k, borderRadius: 24 * k, overflow: "hidden", backgroundColor: CARD_BACKGROUND } as const;
  const line = { color: "#ffffff", fontWeight: "700", textAlign: "center", textShadowColor: "rgba(0,0,0,0.45)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 } as const;

  if (side === "back") {
    return (
      <View style={frame}>
        <Image source={{ uri: CARD_BACK_URL }} resizeMode="cover" accessibilityLabel="ID Card Back Part" style={{ width: "100%", height: "100%" }} />
      </View>
    );
  }

  return (
    <View style={frame}>
      <Image source={{ uri: CARD_TEMPLATE_URL }} resizeMode="cover" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }} />

      {/* Portrait: fills the top of the card, cropped from the top like the website's */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: PORTRAIT_HEIGHT * k, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: "#f1f5f9" }}>
        {fields.photoUrl && !photoFailed ? (
          <Image
            source={{ uri: photoSource }}
            onError={() => {
              if (photoSource !== fields.photoUrl) {
                setPhotoAspect(null);
                setCropFailed(true);
              } else {
                setPhotoFailed(true);
              }
            }}
            onLoad={(event) => {
              const { width: w, height: h } = event.nativeEvent.source;
              if (w > 0 && h > 0) setPhotoAspect(w / h);
            }}
            resizeMode="cover"
            accessibilityLabel={fields.fullName}
            // A photo taller than the frame is pinned to its top edge so the face is not cropped away
            style={photoAspect !== null && photoAspect < CARD_WIDTH / PORTRAIT_HEIGHT ? { position: "absolute", top: 0, left: 0, width: "100%", aspectRatio: photoAspect } : { width: "100%", height: "100%" }}
          />
        ) : (
          <Icon name="user" size={112 * k} color="#94a3b8" />
        )}
      </View>

      {/* The details start 22 below the photo and stop above the template's logo, as on the website */}
      <View style={{ position: "absolute", top: DETAILS_TOP * k, left: 0, right: 0, bottom: DETAILS_BOTTOM * k, paddingHorizontal: DETAILS_PADDING * k, alignItems: "center" }}>
        {/* Shorter names get bigger type; long names step down and wrap to a second line instead of running off */}
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[line, { fontWeight: "700", fontSize: fields.nameSize * k, lineHeight: fields.nameSize * 1.15 * k, letterSpacing: fields.nameSize * 0.025 * k, alignSelf: "stretch" }]}
        >
          {fields.fullName}
        </Text>
        {/* Gold accent between the name and the designation */}
        <View style={{ width: 40 * k, height: 3 * k, borderRadius: 2 * k, backgroundColor: ACCENT_GOLD, marginTop: 10 * k }} />
        {/* The full designation is always shown: long titles get smaller, tighter type and wrap */}
        <Text
          numberOfLines={2}
          style={[
            line,
            {
              color: DESIGNATION_COLOR,
              fontSize: fields.designationSize * k,
              lineHeight: fields.designationSize * 1.35 * k,
              letterSpacing: fields.designationSize * fields.designationTracking * k,
              marginTop: 10 * k,
              alignSelf: "stretch",
            },
          ]}
        >
          {fields.designation}
        </Text>
        <Text style={[line, { fontSize: 14 * k, letterSpacing: 0.7 * k, marginTop: 16 * k }]}>ID: {fields.idNumber}</Text>
        <Text style={[line, { fontSize: 14 * k, letterSpacing: 0.7 * k, marginTop: 4 * k }]}>Blood Group: {fields.bloodGroup}</Text>
      </View>
    </View>
  );
}
