import React, { useState } from "react";
import { View } from "react-native";

import { apiRaw, errorMessage } from "@/api/client";
import { formatDate, titleCase } from "@/lib/format";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Button, Card, EmptyState, FadeIn, Icon, InfoRow, Input, ListGroup, Row, Screen, T } from "@/ui";

/** GET /api/verify/[id] → data */
interface Member {
  userType: "Student" | "Teacher" | "Staff" | "User";
  idCode: string;
  fullName: string;
  avatar?: string;
  gender?: string;
  status?: string;
  course?: string;
  designation?: string;
  department?: string;
  joinedDate?: string | null;
  verificationId?: string;
}

const KINDS: Record<Member["userType"], [bn: string, en: string]> = {
  Student: ["শিক্ষার্থী", "Student"],
  Teacher: ["শিক্ষক", "Teacher"],
  Staff: ["স্টাফ", "Staff"],
  User: ["একাডেমির সদস্য", "Academy member"],
};

type Answer = { member: Member } | { none: string } | null;

/** Is an ID card genuine? The number on it is looked up in the academy's own records. */
export default function VerifyScreen() {
  const { c } = useTheme();
  const { tr } = useGuestLang();
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<Answer>(null);

  const check = async () => {
    const code = id.trim();
    if (busy) return;
    if (code.length < 4) {
      setError(tr("আইডি কার্ডের পুরো নম্বরটি লিখুন।", "Enter the whole number from the ID card."));
      return;
    }
    setBusy(true);
    setError("");
    setAnswer(null);
    try {
      const reply = await apiRaw<{ verified?: boolean; message?: string; data?: Member }>(`/api/verify/${encodeURIComponent(code)}`, { keepSessionOn401: true });
      if (reply.ok && reply.data?.verified && reply.data.data) setAnswer({ member: reply.data.data });
      else if (reply.status === 404) setAnswer({ none: code });
      else setError(reply.data?.message || tr("যাচাই করা যায়নি। একটু পরে আবার চেষ্টা করুন।", "Could not check it. Please try again in a moment."));
    } catch (e) {
      setError(errorMessage(e, tr("যাচাই করা যায়নি। একটু পরে আবার চেষ্টা করুন।", "Could not check it. Please try again in a moment.")));
    } finally {
      setBusy(false);
    }
  };

  const member = answer && "member" in answer ? answer.member : null;
  const active = (member?.status || "active").toLowerCase() === "active";
  // As everywhere in the app: no photos of women
  const photo = member && member.gender?.toLowerCase() === "male" ? member.avatar || null : null;

  return (
    <Screen>
      <T color="muted">{tr("ফজর একাডেমির আইডি কার্ডে যে নম্বর আছে সেটি লিখুন। কার্ডটি আসল কি না, সঙ্গে সঙ্গে জানতে পারবেন।", "Enter the number on a Fajr Academy ID card to see at once whether it is genuine.")}</T>
      <Input
        label={tr("আইডি নম্বর", "ID number")}
        icon="id-card"
        value={id}
        onChangeText={(text) => {
          setId(text);
          setError("");
        }}
        error={error || undefined}
        placeholder="STUM08202600127"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={60}
        returnKeyType="search"
        editable={!busy}
        onSubmitEditing={() => void check()}
      />
      <Button title={busy ? tr("যাচাই হচ্ছে…", "Checking…") : tr("যাচাই করুন", "Check")} size="lg" block loading={busy} onPress={() => void check()} />

      {member ? (
        <FadeIn style={{ gap: 14 }}>
          <Card padding={18} style={{ borderRadius: 24, gap: 14 }}>
            <Row gap={10}>
              <Icon name={active ? "seal-check" : "alert-circle"} size={26} weight="fill" color={active ? c.success : c.warning} />
              <T variant="title" color={active ? "success" : "warning"} style={{ flex: 1 }}>
                {active ? tr("আসল আইডি, এখন সক্রিয়", "Genuine, and active now") : tr("আসল আইডি, তবে এখন সক্রিয় নয়", "Genuine, but not active now")}
              </T>
            </Row>
            <Row gap={13}>
              <Avatar uri={photo} name={member.fullName} size={56} />
              <View style={{ flex: 1 }}>
                <T variant="h2">{member.fullName}</T>
                <T color="muted">{tr(...KINDS[member.userType] ?? KINDS.User)}</T>
              </View>
            </Row>
          </Card>
          <ListGroup inset={16}>
            <InfoRow label={tr("আইডি", "ID")} value={member.idCode} />
            {member.course ? <InfoRow label={tr("কোর্স", "Course")} value={member.course} /> : null}
            {member.designation ? <InfoRow label={tr("পদ", "Position")} value={member.designation} /> : null}
            {member.department ? <InfoRow label={tr("বিভাগ", "Department")} value={member.department} /> : null}
            {member.joinedDate ? <InfoRow label={tr("যোগ দিয়েছেন", "Joined")} value={formatDate(member.joinedDate, "short")} /> : null}
            {member.status && !active ? <InfoRow label={tr("অবস্থা", "Status")} value={titleCase(member.status)} /> : null}
          </ListGroup>
        </FadeIn>
      ) : answer ? (
        <FadeIn>
          <EmptyState compact icon="x-circle" title={tr("এই আইডি পাওয়া যায়নি", "This ID is not in our records")} message={tr("নম্বরটি ঠিকভাবে লেখা হয়েছে কি না দেখুন। ঠিক থাকলে কার্ডটি ফজর একাডেমির নয়।", "Check that the number is typed correctly. If it is, the card is not from Fajr Academy.")} />
        </FadeIn>
      ) : null}
    </Screen>
  );
}
