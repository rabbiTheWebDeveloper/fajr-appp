import React, { useState } from "react";

import { errorMessage } from "@/api/client";
import { successFeedback } from "@/lib/device";
import { shareHtmlAsPdf } from "@/lib/files";
import { useFetch } from "@/lib/hooks";
import { CertificatePreview, LockedCertificate } from "@/screens/student/certificate/CertificatePreview";
import { buildCertificate } from "@/screens/student/certificate/certificateHtml";
import { CERTIFICATE_PATH, type CertificateReply } from "@/screens/student/certificate/helpers";
import { Button, EmptyState, ErrorState, ListGroup, ListItem, Screen, Skeleton, toast } from "@/ui";

/**
 * Student > Certificate: the course completion certificate. It is generated for every student but stays
 * locked (no preview, no download) until an admin approves it.
 */
export default function StudentCertificateScreen() {
  const { data, loading, refreshing, error, refresh, retry } = useFetch<CertificateReply>(CERTIFICATE_PATH);
  const [downloading, setDownloading] = useState(false);

  const cert = data?.success ? (data.certificate ?? null) : null;
  const approved = Boolean(cert?.certificateApproved);

  const download = async () => {
    if (!cert || downloading) return;
    if (!approved) {
      toast.error("Certificate is currently locked awaiting Admin Approval. Please contact administration.");
      return;
    }
    setDownloading(true);
    try {
      const { html, fileName } = buildCertificate(cert);
      await shareHtmlAsPdf(html, fileName, { landscape: true });
      successFeedback();
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the certificate PDF. Please try again."));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <Skeleton height={460} rounded={18} />
        <Skeleton height={64} rounded={18} />
      </Screen>
    );
  }

  if (error && !data) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <ErrorState title="Certificate data unavailable" message={error} onRetry={retry} />
      </Screen>
    );
  }

  if (!cert) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <EmptyState icon="certificate" title="Certificate data unavailable" message="Please contact administration." actionLabel="Retry" onAction={retry} />
      </Screen>
    );
  }

  return (
    <Screen
      onRefresh={refresh}
      refreshing={refreshing}
      footer={approved ? <Button title="Download PDF" icon="download" size="lg" block loading={downloading} onPress={download} /> : undefined}
    >
      {approved ? <CertificatePreview cert={cert} /> : <LockedCertificate />}
      <ListGroup>
        {approved ? (
          <ListItem icon="seal-check" iconTone="success" iconWeight="fill" title="Approved and verified" subtitle="Anyone can check it with your Student ID" />
        ) : (
          <ListItem icon="clock" iconTone="warning" title="Waiting for the academy's approval" subtitle="Once it is approved, you can see it here and download it. Your teacher or the office can tell you more." subtitleLines={4} />
        )}
      </ListGroup>
    </Screen>
  );
}
