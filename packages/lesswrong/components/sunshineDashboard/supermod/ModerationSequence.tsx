import React from 'react';
import ContentStyles from '@/components/common/ContentStyles';
import FormatDate from '@/components/common/FormatDate';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { sequenceGetPageUrl } from '@/lib/collections/sequences/helpers';
import { truncate } from '@/lib/editor/ellipsize';
import ModerationContentListRow from './ModerationContentListRow';

const styles = defineStyles('ModerationSequenceDetail', (theme: ThemeType) => ({
  root: {
    padding: 24,
    ...theme.typography.commentStyle,
  },
  label: {
    color: theme.palette.grey[600],
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    display: 'block',
    ...theme.typography.headerStyle,
    fontSize: 28,
    marginBottom: 8,
  },
  metadata: {
    color: theme.palette.grey[700],
    fontSize: 14,
    paddingBottom: 24,
    marginBottom: 24,
    borderBottom: theme.palette.border.normal,
  },
  section: {
    marginBottom: 24,
  },
  empty: {
    color: theme.palette.grey[600],
    fontStyle: 'italic',
  },
  chapterTitle: {
    fontSize: 15,
    fontWeight: 600,
    marginTop: 12,
  },
  post: {
    display: 'block',
    fontSize: 15,
    color: theme.palette.primary.main,
    marginTop: 4,
  },
}));

function getPostCount(sequence: SunshineSequencesList): number {
  return sequence.chapters.reduce((count, chapter) => count + chapter.posts.length, 0);
}

function getPostCountLabel(sequence: SunshineSequencesList): string {
  const postCount = getPostCount(sequence);
  return `${postCount} ${postCount === 1 ? 'post' : 'posts'}`;
}

function getSequencePreview(sequence: SunshineSequencesList): string {
  return truncate(
    [getPostCountLabel(sequence), sequence.contents?.plaintextDescription].filter(Boolean).join(' — '),
    100,
    'characters',
  );
}

export const ModerationSequenceListItem = ({ sequence, isFocused, onOpen }: {
  sequence: SunshineSequencesList;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  return <ModerationContentListRow
    icon="Book"
    date={sequence.createdAt}
    title={sequence.title}
    text={getSequencePreview(sequence)}
    status="Sequence"
    isFocused={isFocused}
    onOpen={onOpen}
  />;
};

export const ModerationSequenceDetail = ({ sequence }: { sequence: SunshineSequencesList }) => {
  const classes = useStyles(styles);
  const descriptionHtml = sequence.contents?.html;

  return <div className={classes.root}>
    <div className={classes.label}>Sequence</div>
    <Link to={sequenceGetPageUrl(sequence)} className={classes.title}>{sequence.title}</Link>
    <div className={classes.metadata}>
      Created <FormatDate date={sequence.createdAt} />
      {sequence.hidden && " · Hidden (not listed or searchable)"}
      {sequence.hideFromAuthorPage && " · Hidden from the author's profile"}
    </div>
    <div className={classes.section}>
      <div className={classes.label}>Description</div>
      {descriptionHtml
        ? <ContentStyles contentType="postHighlight">
          <ContentItemBody dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
        </ContentStyles>
        : <div className={classes.empty}>No description</div>}
    </div>
    <div className={classes.label}>{getPostCountLabel(sequence)}</div>
    {sequence.chapters.map(chapter => <div key={chapter._id}>
      {chapter.title && <div className={classes.chapterTitle}>{chapter.title}</div>}
      {chapter.posts.map(post => <Link key={post._id} to={postGetPageUrl(post)} className={classes.post}>
        {post.title}
      </Link>)}
    </div>)}
  </div>;
};
