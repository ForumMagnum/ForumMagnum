import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { useTagPreview } from './useTag';
import { PREVIEW_LINK_CLASSES } from '../linkPreview/linkStyles';
import { removeUrlParameters } from '../../lib/routeUtil';
import classNames from 'classnames';
import { hasWikiLenses } from '@/lib/betas';
import { RouterLocation } from "../../lib/routeChecks/parseRoute";
import TagsTooltip from "./TagsTooltip";

function normalizeTagLink(link: string) {
  return removeUrlParameters(link, ["showPostCount", "useTagName"]);
}

const wikiRoutesWithoutTagPreview = new Set([
  "create",
  "dashboard",
  "random",
]);

function isWikiRouteWithoutTagPreview(slug: string) {
  return wikiRoutesWithoutTagPreview.has(slug);
}

export const TagHoverPreview = ({
  href,
  targetLocation,
  postCount=6,
  noPrefetch,
  children,
}: {
  href: string,
  targetLocation: RouterLocation,
  postCount?: number,
  noPrefetch?: boolean,
  children: React.ReactNode,
}) => {
  const { params: {slug}, hash } = targetLocation;
  // Slice the hash to remove the leading # (which won't be a part of the
  // element ID in the dom) eg: "Further_reading"
  const hashId = hash.slice(1);
  const skipTagPreview = isWikiRouteWithoutTagPreview(slug);

  const {tag, loading} = useTagPreview(slug, hashId, noPrefetch || skipTagPreview);
  const { showPostCount: showPostCountQuery, useTagName: useTagNameQuery, } = targetLocation.query
  const lensQuery = targetLocation.query.lens ?? targetLocation.query.l;
  const showPostCount = showPostCountQuery === "true" // query parameters are strings
  const tagName = useTagNameQuery === "true" ? tag?.name : undefined // query parameters are strings
  const previewSlug = lensQuery ?? slug;
  // Remove showPostCount and useTagName query parameters from the link, if present
  const linkTarget = normalizeTagLink(href);

  if (skipTagPreview) {
    return (
      <Link
        className={classNames(!showPostCount && PREVIEW_LINK_CLASSES)}
        to={linkTarget}
      >
        {children}
      </Link>
    );
  }

  const isRead = tag?.isRead;
  const isRedLink = hasWikiLenses() && ((!tag && !noPrefetch && !loading) || tag?.isPlaceholderPage);
  return (
    <TagsTooltip
      tagSlug={previewSlug}
      hash={hashId}
      As="span"
      previewPostCount={postCount}
      noPrefetch={noPrefetch}
      isRedLink={isRedLink}
    >
      <Link
        className={classNames(
          !showPostCount && "after:relative after:-top-[9px] after:mr-0 after:ml-0.5 after:rounded-[50%] after:border-[1.2px] after:bg-default after:p-px after:text-[0px] after:leading-[0] visited:after:bg-link-visited [&.visited]:after:bg-link-visited",
          !showPostCount && !isRedLink && "after:border-link-color visited:after:border-link-visited [&.visited]:after:border-link-visited",
          isRead && "visited",
          isRedLink && "text-error-main! [&::after]:border-[1.2px] [&::after]:border-error-main",
        )}
        to={linkTarget}
      >
        {tagName ?? children}
      </Link>
      {!!(showPostCount && tag?.postCount) &&
        <span className="relative mr-0 ml-[3px] text-[0.9em] text-secondary-main">({tag?.postCount})</span>
      }
    </TagsTooltip>
  );
}
