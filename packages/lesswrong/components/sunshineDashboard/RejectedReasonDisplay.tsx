import React from 'react';
import { Card } from "@/components/widgets/Paper";
import { htmlToText } from 'html-to-text';
import LWTooltip from "../common/LWTooltip";
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";
import MetaInfo from "../common/MetaInfo";

export const RejectedReasonDisplay = ({reason}: {
  reason: string|null
}) => {
  function getShortRejectedReason (reason: string|null|undefined) {
    const reasonSnippet = htmlToText(reason || "").split(".")[0]
    const bulletStrippedSnippet = reasonSnippet.includes(" * ") ? reasonSnippet.split(" * ")[1] : reasonSnippet
    if (bulletStrippedSnippet) return `Rejected for "${bulletStrippedSnippet}"`
    return "Rejected"
  }

  return <span className="mb-1">
    <LWTooltip placement="bottom-start" tooltip={false} clickable title={<Card>
      <ContentStyles contentType='comment'>
        <ContentItemBody className="mb-3 w-[400px] pt-1 pr-4 pb-0.5 pl-3 text-[1rem]"
          dangerouslySetInnerHTML={{__html: reason || '<ul><li>No specific reason given</li></ul>' }}
        />
      </ContentStyles>
    </Card>}>
      <MetaInfo className="max-w-[500px] overflow-hidden">
        {getShortRejectedReason(reason)}
      </MetaInfo>
    </LWTooltip>
  </span>;
}

export default RejectedReasonDisplay;


