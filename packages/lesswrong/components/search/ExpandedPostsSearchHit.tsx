import React, { useState } from 'react';
import type { Hit } from 'react-instantsearch-core';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import FormatDate from "../common/FormatDate";
import UserNameDeleted from "../users/UserNameDeleted";
import SearchResultRow from "./SearchResultRow";
import SearchHighlight, { SearchSnippet } from "./SearchHighlight";
import { SearchAuthorName, SearchPostTitle } from "./SearchHoverLinks";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("ExpandedPostsSearchHit", (theme: ThemeType) => ({
  root: {
    maxWidth: 600,
    paddingRight: 44,
    [breakpoints.down('sm')]: {paddingRight: 0},
    paddingTop: 2,
    paddingBottom: 2,
    cursor: 'pointer',
  },
  title: {
    fontSize: theme.typography.postsItemTitle.fontSize,
    lineHeight: '24px',
    fontFamily: theme.typography.postStyle.fontFamily,
    color: theme.palette.text.normal,
    fontWeight: 400,
    marginBottom: 2
  },
  metaInfoRow: {
    display: "flex",
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 16,
    rowGap: '3px',
    color: theme.palette.grey[600],
    fontSize: 13,
    fontFamily: theme.typography.fontFamily,
  },
  metaInfo: {
    display: "flex",
    alignItems: 'center',
    columnGap: 3
  },
  snippet: {
    overflowWrap: "break-word",
    fontFamily: theme.typography.postStyle.fontFamily,
    wordBreak: "break-word",
    fontSize: 14,
    lineHeight: '22px',
    color: theme.palette.grey[700],
    marginTop: 4
  }
}))

const ExpandedPostsSearchHit = ({hit, icon, compact}: {
  hit: Hit<any>,
  icon?: React.ReactNode,
  compact?: boolean,
}) => {
  const classes = useStyles(styles);
  const post: SearchPost = hit
  const [hovered, setHovered] = useState(false);

  return <SearchResultRow href={postGetPageUrl(post)} label={post.title ?? "Post"} icon={icon} compact={compact} className={classes.root} onPointerEnter={() => setHovered(true)}>
    <div className={classes.title}>
      <SearchPostTitle postId={post._id} href={postGetPageUrl(post)}>
        <SearchHighlight hit={hit} attribute="title">{post.title}</SearchHighlight>
      </SearchPostTitle>
    </div>
    <div className={classes.metaInfoRow}>
      {post.authorSlug ? <SearchAuthorName userId={post.userId} slug={post.authorSlug} load={hovered}>
        <SearchHighlight hit={hit} attribute="authorDisplayName">{post.authorDisplayName}</SearchHighlight>
      </SearchAuthorName> : <UserNameDeleted />}
      <span>{post.baseScore ?? 0} karma</span>
      <span>{post.commentCount ?? 0} comment{post.commentCount === 1 ? "" : "s"}</span>
      <FormatDate date={post.postedAt} />
    </div>
    <div className={classes.snippet}>
      <SearchSnippet className={classes.snippet} attribute="body" hit={hit} />
    </div>
  </SearchResultRow>
}

export default ExpandedPostsSearchHit;


