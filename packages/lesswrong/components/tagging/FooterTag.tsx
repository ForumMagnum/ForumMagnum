import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import classNames from 'classnames';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { useCurrentUser } from '../common/withUser';
import CoreTagIcon, { coreTagIconMap } from './CoreTagIcon';
import { isFriendlyUI } from '../../themes/forumTheme';
import TagsTooltip, { TagsTooltipPreviewWrapper } from './TagsTooltip';
import ForumIcon from "../common/ForumIcon";

/**
 * A visible tag name, which may have a preview on hover. The `hoverable` flag
 * is either false (no hover), true (enforce that the tag uses
 * TagPreviewFragment), or "ifDescriptionPresent" (don't enforce that the tag
 * used TagPreviewFragment, but make it hoverable if you did). This last option
 * exists because FooterTagList and TruncatedTagsList appear inside
 * hover-previews of posts, and they will initially open into a loading state
 * where we have tags' names but don't have their descriptions.
 */
const FooterTag = ({
  tagRel,
  tag,
  hideScore=false,
  hideIcon,
  smallText,
  PreviewWrapper,
  link=true,
  highlightAsAutoApplied=false,
  neverCoreStyling=false,
  hideRelatedTags,
  className,
  noBackground = false,
  hoverable,
}: {
  tagRel?: TagRelMinimumFragment,
  hideScore?: boolean,
  hideIcon?: boolean,
  smallText?: boolean,
  PreviewWrapper?: TagsTooltipPreviewWrapper,
  link?: boolean
  highlightAsAutoApplied?: boolean,
  neverCoreStyling?: boolean,
  hideRelatedTags?: boolean,
  className?: string,
  noBackground?: boolean,
} & (
    { hoverable: false, tag: TagBasicInfo }
  | { hoverable: true, tag: TagPreviewFragment }
  | { hoverable: "ifDescriptionPresent", tag: TagBasicInfo|TagPreviewFragment }
)) => {
  const currentUser = useCurrentUser();

  if (tag.adminOnly && !currentUser?.isAdmin) { return null }

  const showIcon = Boolean(tag.core && !smallText && coreTagIconMap[tag.slug] && !hideIcon);

  const tagName = isFriendlyUI() && smallText
    ? tag.shortName || tag.name
    : tag.name;
  const renderedTag = <>
    {showIcon && <span className="relative inline-block min-w-5 [&_svg]:absolute [&_svg]:-top-[13px] [&_svg]:-left-1 [&_svg]:h-[18px] [&_svg]:w-5 [&_svg]:fill-grey-600"><CoreTagIcon tag={tag} /></span>}
    <span className="inline-block">{tagName}</span>
    {!hideScore && tagRel && <span className="pl-[5px] text-slightly-dim2">{tagRel.baseScore}</span>}
  </>
  
  const hasCoreStyling = !neverCoreStyling && tag.core;
  const visibleElement = <span className={classNames(
    "inline-block cursor-pointer rounded-sm px-1.5 font-normal type-content-numerals hover:opacity-100",
    noBackground ? "py-[3px]" : "border py-[5px]",
    !noBackground && (hasCoreStyling ? "border-grey-alpha/15 bg-panel-default" : "border-grey-200 bg-grey-200"),
    hasCoreStyling ? "text-grey-600" : "text-slightly-intense2",
    className,
    smallText && "mb-0 text-[12px]",
    smallText && !noBackground && "pt-px pb-0.5",
  )}>
    {link ? <Link to={tagGetUrl(tag)}>
      {renderedTag}
      {highlightAsAutoApplied && <span className="[&_svg]:ml-1 [&_svg]:h-3 [&_svg]:opacity-70"><ForumIcon icon="Robot" /></span>}
    </Link> : renderedTag}
  </span>
  
  const hasTooltip = (hoverable === true) || (hoverable === "ifDescriptionPresent" && tag && 'description' in tag);

  const withTooltip = hasTooltip
    ? <TagsTooltip
        tag={tag as TagPreviewFragment}
        tagRel={tagRel}
        PreviewWrapper={PreviewWrapper}
        hideRelatedTags={hideRelatedTags}
      >
        {visibleElement}
      </TagsTooltip>
    : visibleElement

  return (
    <AnalyticsContext tagName={tag.name} tagId={tag._id} tagSlug={tag.slug} pageElementContext="tagItem">
      {withTooltip}
    </AnalyticsContext>
  );
}

export default FooterTag;


