import React, { useState, useMemo } from 'react';
import classNames from 'classnames';
import { ContentItemBody } from "../../contents/ContentItemBody";
import ContentStyles from "../../common/ContentStyles";
import { extractRejectionReasonSummary } from '@/lib/rejectionReasonSummary';

const ROOT_CLASSES = "mb-[30px] max-w-[600px] cursor-pointer bg-grey-100 pt-3 pr-6 pb-1 pl-3";

const RejectionNotice = ({rejectedReason}: {rejectedReason?: string | null}) => {
  const [expanded, setExpanded] = useState(false);
  const summarySentences = useMemo(() => rejectedReason ? extractRejectionReasonSummary(rejectedReason) : [], [rejectedReason]);

  if (!rejectedReason) return <div className={classNames(ROOT_CLASSES, "type-content-notice type-comment")}>This post was rejected.</div>;
    
  if (!expanded && !summarySentences.length) return null;

  return (
    <div className={classNames(ROOT_CLASSES, "type-content-notice type-comment")} onClick={() => setExpanded(true)}>
      <p className="text-[14px] text-grey-900">Rejected for the following reason(s):</p>
      {!expanded && (
        summarySentences.length > 1 ? (
          <ul className="type-body2 type-content-numerals [&_li]:mb-0">
            {summarySentences.map((sentence, i) => <li key={i} className="type-body2!"><strong>{sentence}</strong></li>)}
          </ul>
        ) : (
          <div className="mb-4 type-body2 [&_li]:mb-0"><strong>{summarySentences[0]}</strong></div>
        )
      )}
      {expanded && (
        <ContentStyles contentType="comment" className="[&_li]:mb-4 [&_ol]:pl-5 [&_ul]:pl-5">
          <ContentItemBody dangerouslySetInnerHTML={{__html: rejectedReason}}/>
        </ContentStyles>
      )}
      <div className="-mt-2 cursor-pointer text-center text-[12px] text-primary-main" onClick={(e) => {e.stopPropagation(); setExpanded(!expanded)}}>{expanded ? 'Collapse' : `Read full explanation`}</div>
    </div>
  );
}

export default RejectionNotice;
