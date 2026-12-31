'use client';

import React from 'react';
import { truncateAiDigestText } from '@/lib/aiDigest/aiDigestDisplay';

const AI_NOTE_PREVIEW_MAX_CHARS = 600;

function aiNoteParagraphs(extraData: NotificationsList["extraData"]): string[] {
  const paragraphs: unknown = extraData?.aiNote;
  return Array.isArray(paragraphs)
    ? paragraphs.filter((paragraph): paragraph is string => typeof paragraph === "string")
    : [];
}

function previewParagraphs(paragraphs: string[], maxChars: number): string[] {
  const preview: string[] = [];
  let remaining = maxChars;
  for (const paragraph of paragraphs) {
    if (remaining <= 0) {
      break;
    }
    const shown = truncateAiDigestText(paragraph, remaining);
    preview.push(shown);
    remaining -= shown.length;
  }
  return preview;
}

const AiDigestReadyNotificationHover = ({notification}: {
  notification: NotificationsList,
}) => {
  const subject: unknown = notification.extraData?.subject;
  const paragraphs = previewParagraphs(aiNoteParagraphs(notification.extraData), AI_NOTE_PREVIEW_MAX_CHARS);
  return <div className="max-w-[480px] p-4 type-body2">
    <div className="mb-2 font-semibold">
      {typeof subject === "string" && subject ? subject : "Your tailored recommendations are ready"}
    </div>
    {paragraphs.map((paragraph, index) => (
      <p key={index} className="m-0 [&+&]:mt-2">{paragraph}</p>
    ))}
  </div>;
};

export default AiDigestReadyNotificationHover;
