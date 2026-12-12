import React from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import { useQuery } from '@/lib/crud/useQuery';
import { UsersNameWrapperDocument } from '@/lib/generated/gql-codegen/graphql';
import { userGetProfileUrlFromSlug } from '@/lib/collections/users/helpers';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import PostsTooltip from '../posts/PostsPreviewTooltip/PostsTooltip';
import UserTooltip from '../users/UserTooltip';

// Above the row's own link, so they take the hover and the click.
const styles = defineStyles('SearchHoverLinks', () => ({
  link: {position: 'relative', zIndex: 2, color: 'inherit'},
}));

export function SearchPostTitle({postId, href, children}: {postId: string, href: string, children: React.ReactNode}) {
  const classes = useStyles(styles);
  return <PostsTooltip postId={postId} As="span">
    <Link to={href} className={classes.link}>{children}</Link>
  </PostsTooltip>;
}

/** The user loads once the row is hovered (`load`), not for every hit. */
export function SearchAuthorName({userId, slug, load, children}: {
  userId: string | null,
  slug: string,
  load: boolean,
  children: React.ReactNode,
}) {
  const classes = useStyles(styles);
  const {data} = useQuery(UsersNameWrapperDocument, {variables: {documentId: userId ?? undefined}, skip: !load || !userId});
  const user = data?.user?.result;
  const name = <Link to={userGetProfileUrlFromSlug(slug)} className={classes.link}>{children}</Link>;
  return user ? <UserTooltip user={user} inlineBlock>{name}</UserTooltip> : name;
}
