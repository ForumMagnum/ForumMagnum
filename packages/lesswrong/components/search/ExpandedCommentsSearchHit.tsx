import React, { useState } from 'react';
import type { Hit } from 'react-instantsearch-core';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { tagGetCommentLink } from '../../lib/collections/tags/helpers';
import TagIcon from '@/lib/vendor/@material-ui/icons/src/LocalOffer';
import FormatDate from "../common/FormatDate";
import UserNameDeleted from "../users/UserNameDeleted";
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";
import { SearchAuthorName, SearchPostTitle } from "./SearchHoverLinks";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("ExpandedCommentsSearchHit", (theme: ThemeType) => ({
  root: {
    maxWidth: 600,
    paddingRight: 44,
    paddingTop: 2,
    paddingBottom: 2,
    cursor: 'pointer',
  },
  authorRow: {
    display: "flex",
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 16,
    rowGap: '3px',
    color: theme.palette.grey[600],
    fontSize: 13,
    fontFamily: theme.typography.fontFamily,
    marginTop: 2
  },
  metaInfo: {
    display: "flex",
    alignItems: 'center',
    columnGap: 3
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    columnGap: 6,
    fontSize: theme.typography.postsItemTitle.fontSize,
    lineHeight: '24px',
    fontFamily: theme.typography.postStyle.fontFamily,
    color: theme.palette.text.normal,
    fontWeight: 400,
  },
  tagIcon: {
    fontSize: 14,
    color: theme.palette.grey[600],
  },
  snippet: {
    overflowWrap: "break-word",
    fontFamily: theme.typography.commentStyle.fontFamily,
    wordBreak: "break-word",
    fontSize: 14,
    lineHeight: '21px',
    color: theme.palette.grey[700],
    marginTop: 5
  }
}))

const ExpandedCommentsSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const classes = useStyles(styles);
  const comment: SearchComment = hit
  const [hovered, setHovered] = useState(false);
  
  let url = "";
  if (comment.postId && comment.postSlug) {
    url = `${postGetPageUrl({
      _id: comment.postId ?? "",
      slug: comment.postSlug ?? "",
      isEvent: comment.postIsEvent,
      groupId: comment.postGroupId,
    })}#${comment._id}`
  } else if (comment.tagSlug && comment.tagCommentType) {
    url = tagGetCommentLink({tagSlug: comment.tagSlug, commentId: comment._id, tagCommentType: comment.tagCommentType})
  }

  return <SearchResultRow href={url} label={comment.postTitle ?? comment.tagName ?? "Comment"} icon={icon} compact={compact} className={classes.root} onPointerEnter={() => setHovered(true)}>
    <div>
      {comment.postTitle && <div className={classes.title}>
        {comment.postId ? <SearchPostTitle postId={comment.postId} href={url}>{comment.postTitle}</SearchPostTitle> : comment.postTitle}
      </div>}
      {!comment.postTitle && comment.tagName && <div className={classes.title}>
        <TagIcon className={classes.tagIcon} />
        {comment.tagName}
      </div>}
      <div className={classes.authorRow}>
        {comment.authorSlug ? <SearchAuthorName userId={comment.userId} slug={comment.authorSlug} load={hovered}>
          <SearchHighlight hit={hit} attribute="authorDisplayName">{comment.authorDisplayName}</SearchHighlight>
        </SearchAuthorName> : <UserNameDeleted />}
        {comment.baseScore != null && <span>{comment.baseScore} karma</span>}
        <FormatDate date={comment.createdAt} />
      </div>
      <div className={classes.snippet}>
        <SearchSnippet className={classes.snippet} attribute="body" hit={hit} />
      </div>
    </div>
  </SearchResultRow>
}

export default ExpandedCommentsSearchHit;



