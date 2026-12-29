import React, { useState, useMemo } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { ContentItemBody } from "../../contents/ContentItemBody";
import ContentStyles from "../../common/ContentStyles";
import { extractRejectionReasonSummary } from '@/lib/rejectionReasonSummary';

const styles = defineStyles('RejectionNotice', (theme: ThemeType) => ({
  root: {
    padding: 12,
    paddingBottom: 4,
    paddingRight: 24,
    maxWidth: 600,
    marginBottom: 30,
    backgroundColor: theme.palette.grey[100],
    cursor: 'pointer',
  },
  headerText: {
    fontSize: 14,
    color: theme.palette.grey[900],
  },
  summaryContent: {
    '& li': {
      fontFamily: theme.typography.body2.fontFamily,
      fontWeight: theme.typography.body2.fontWeight,
      fontSize: theme.typography.body2.fontSize,
      lineHeight: theme.typography.body2.lineHeight,
      color: theme.typography.body2.color,
      marginBottom: 0,
    },
  },
  singleSummary: {
    marginBottom: 16,
  },
  expandedReason: {
    '& ul, & ol': { paddingLeft: 20 },
    '& li': { marginBottom: 16 },
  },
  collapseButton: {
    marginTop: -8,
    fontSize: 12,
    color: theme.palette.primary.main,
    cursor: 'pointer',
    textAlign: 'center',
  },
}));

const RejectionNotice = ({rejectedReason}: {rejectedReason?: string | null}) => {
  const classes = useStyles(styles);
  const [expanded, setExpanded] = useState(false);
  const summarySentences = useMemo(() => rejectedReason ? extractRejectionReasonSummary(rejectedReason) : [], [rejectedReason]);

  if (!rejectedReason) return <div className={classNames("type-content-notice type-comment", classes.root)}>This post was rejected.</div>;
    
  if (!expanded && !summarySentences.length) return null;

  return (
    <div className={classNames("type-content-notice type-comment", classes.root)} onClick={() => setExpanded(true)}>
      <p className={classes.headerText}>Rejected for the following reason(s):</p>
      {!expanded && (
        summarySentences.length > 1 ? (
          <ul className={classNames("type-body2 type-content-numerals", classes.summaryContent)}>
            {summarySentences.map((sentence, i) => <li key={i}><strong>{sentence}</strong></li>)}
          </ul>
        ) : (
          <div className={classNames("type-body2", classes.summaryContent, classes.singleSummary)}><strong>{summarySentences[0]}</strong></div>
        )
      )}
      {expanded && (
        <ContentStyles contentType="comment" className={classes.expandedReason}>
          <ContentItemBody dangerouslySetInnerHTML={{__html: rejectedReason}}/>
        </ContentStyles>
      )}
      <div className={classes.collapseButton} onClick={(e) => {e.stopPropagation(); setExpanded(!expanded)}}>{expanded ? 'Collapse' : `Read full explanation`}</div>
    </div>
  );
}

export default RejectionNotice;
