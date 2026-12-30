import React from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import { useQuery } from '@/lib/crud/useQuery';
import { userGetProfileUrlFromSlug } from '@/lib/collections/users/helpers';
import PostsTooltip from '../posts/PostsPreviewTooltip/PostsTooltip';
import UserTooltip from '../users/UserTooltip';
import { UsersMinimumInfoQuery } from '../users/UsersNameWrapper';

// Above the row's own link, so they take the hover and the click.
const LINK_CLASSES = "relative z-2 text-inherit";

export function SearchPostTitle({postId, href, children}: {postId: string, href: string, children: React.ReactNode}) {
  return <PostsTooltip postId={postId} As="span">
    <Link to={href} className={LINK_CLASSES}>{children}</Link>
  </PostsTooltip>;
}

/** The user loads once the row is hovered (`load`), not for every hit. */
export function SearchAuthorName({userId, slug, load, children}: {
  userId: string | null,
  slug: string,
  load: boolean,
  children: React.ReactNode,
}) {
  const {data} = useQuery(UsersMinimumInfoQuery, {variables: {documentId: userId ?? undefined}, skip: !load || !userId});
  const user = data?.user?.result;
  const name = <Link to={userGetProfileUrlFromSlug(slug)} className={LINK_CLASSES}>{children}</Link>;
  return user ? <UserTooltip user={user} inlineBlock>{name}</UserTooltip> : name;
}
