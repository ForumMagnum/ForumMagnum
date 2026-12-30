import React, { useCallback, useState } from "react";
import { Link } from "../../../lib/reactRouterWrapper";
import ContentStyles from "../ContentStyles";
import classNames from "classnames";
import { truncate } from "../../../lib/editor/ellipsize";
import { ContentItemBody } from "../../contents/ContentItemBody";
import type { ContentStyleType } from "@/components/common/ContentStylesValues";

const HTML_CHARS_PER_LINE_HEURISTIC = 120;
const EXPAND_IN_PLACE_LINES = 10;

const contentTypeMap: Record<ContentStyleType, string> = {
  post: "post",
  postHighlight: "post",
  comment: "comment",
  commentExceptPointerEvents: "comment",
  answer: "answer",
  tag: "tag",
  debateResponse: "debate response",
  llmChat: "llm chat",
  ultraFeed: "content",
  ultraFeedPost: "post",
};

const CONTINUE_READING_CLASSES = "mt-3 block cursor-pointer text-[14px] font-medium text-primary-main hover:text-primary-light! hover:opacity-100";

export type CommonExcerptProps = {
  lines?: number,
  hideMoreLink?: boolean,
  smallText?: boolean,
  noLinkStyling?: boolean,
  hideMultimedia?: boolean,
  className?: string,
}

const ContentExcerpt = ({contentHtml, moreLink, hideMoreLink, smallText, noLinkStyling, hideMultimedia, lines = 3, alwaysExpandInPlace, contentType, className}: CommonExcerptProps & { contentHtml: string, moreLink: string, contentType: ContentStyleType, alwaysExpandInPlace?: boolean, }) => {
  const [expanded, setExpanded] = useState(false);

  const onExpand = useCallback(() => setExpanded(true), []);

  const isTruncated = contentHtml.length > HTML_CHARS_PER_LINE_HEURISTIC * lines;
  const expandInPlace = alwaysExpandInPlace ||
    contentHtml.length < HTML_CHARS_PER_LINE_HEURISTIC * EXPAND_IN_PLACE_LINES;

  // We use `truncate` here rather than webkit-box overflow shenanigans
  // because of bugs in certain versions of ios safari
  const truncatedHtml = truncate(
    contentHtml,
    Math.floor(lines * HTML_CHARS_PER_LINE_HEURISTIC),
    "characters",
    "...",
    false,
  );
  return (
    <div className={className}>
      <ContentStyles
        contentType={contentType}
        className="relative"
      >
        <ContentItemBody
          dangerouslySetInnerHTML={{__html: expanded ? contentHtml : truncatedHtml}}
          className={classNames(
            smallText ? "[&_h1]:text-[14px]! [&_h2]:text-[14px]! [&_h3]:text-[14px]! [&_h4]:text-[14px]! [&_h5]:text-[14px]! [&_h6]:text-[14px]! [&_p]:text-[13px]!" : "[&_h1]:text-[16px]! [&_h2]:text-[16px]! [&_h3]:text-[16px]! [&_h4]:text-[16px]! [&_h5]:text-[16px]! [&_h6]:text-[16px]!",
            noLinkStyling && "[&_a]:text-normal!",
            hideMultimedia && "[&_iframe]:hidden [&_img]:hidden [&_video]:hidden",
          )}
        />
      </ContentStyles>
      {!hideMoreLink && (expandInPlace
        ? (
          expanded
            ? null
            : (
              <div onClick={onExpand} className={CONTINUE_READING_CLASSES}>
                Continue reading
              </div>
            )
        )
        : (
          <Link to={moreLink} className={CONTINUE_READING_CLASSES} eventProps={{intent: 'expandPost'}}>
            {isTruncated
              ? "Continue reading"
              : `View ${contentTypeMap[contentType]}`
            }
          </Link>
        )
      )}
    </div>
  );
}

export default ContentExcerpt;

