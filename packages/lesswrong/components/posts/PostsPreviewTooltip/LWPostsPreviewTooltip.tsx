import { useForumType } from '@/components/hooks/useForumType';
import React, { useContext, useState } from 'react';
import classNames from 'classnames';
import { truncate } from '../../../lib/editor/ellipsize';
import { postGetPageUrl, postGetKarma, postGetCommentCountStr } from '../../../lib/collections/posts/helpers';
import { Card } from "@/components/widgets/Paper";
import { AnalyticsContext } from "../../../lib/analyticsEvents";
import { Link } from '../../../lib/reactRouterWrapper';
import { POST_PREVIEW_ELEMENT_CONTEXT, PostsTooltipIsClickableContext } from './helpers';
import type { PostsPreviewTooltipProps } from './PostsPreviewTooltip';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import PostsUserAndCoauthors from "../PostsUserAndCoauthors";
import PostsTitle from "../PostsTitle";
import { ContentItemBody } from "../../contents/ContentItemBody";
import CommentPool from "../../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../../comments/CommentPool/standardInitialStates";
import BookmarkButton from "../BookmarkButton";
import FormatDate from "../../common/FormatDate";
import Loading from "../../vulcan-core/Loading";
import ContentStyles from "../../common/ContentStyles";
import EventTime from "../../localGroups/EventTime";
import { PostIndicatorHighlightContext, postIndicatorLabels, usePostIndicators } from '../postIndicators';

const PostWithDialogueMessageQuery = gql(`
  query LWPostsPreviewTooltip1($documentId: String, $dialogueMessageId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostWithDialogueMessage
      }
    }
  }
`);

const HighlightWithHashQuery = gql(`
  query LWPostsPreviewTooltip($documentId: String, $hash: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...HighlightWithHash
      }
    }
  }
`);

const INFO_TEXT_CLASSES = "ml-0.5 text-[1.1rem] text-grey-600 italic";

const PostIndicatorLabels = ({post, trailingSeparator}: {
  post: PostsBase,
  trailingSeparator: boolean,
}) => {
  const indicators = usePostIndicators(post);
  const { highlightedIndicator } = useContext(PostIndicatorHighlightContext);
  const shownLabels = postIndicatorLabels.filter(({indicator}) => indicators[indicator]);

  return <>
    {shownLabels.map(({indicator, label}, i) => <span key={indicator}>
      <span className={classNames(
        highlightedIndicator === indicator && "rounded-[1px] bg-grey-alpha/10 text-normal shadow-[0_0_0_2px_light-dark(rgba(0,0,0,.1),rgba(255,255,255,.2))] dark:bg-grey-alpha/20",
      )}>{label}</span>
      {(trailingSeparator || i < shownLabels.length - 1) && ",  "}
    </span>)}
  </>;
}

const LWPostsPreviewTooltip = ({postsList, post, hash, comment, dialogueMessageInfo}: PostsPreviewTooltipProps) => {
  const { forumType } = useForumType();
  const isClickable = useContext(PostsTooltipIsClickableContext);
  const [expanded, setExpanded] = useState(false)

  const { loading, data: dataHighlight } = useQuery(HighlightWithHashQuery, {
    variables: { documentId: post?.fmCrosspost?.foreignPostId ?? post?._id, hash },
    skip: !post || (!hash && !!post.contentsExcerpt),
    fetchPolicy: "cache-first",
  });
  const postWithHighlight = dataHighlight?.post?.result;

  const { dialogueMessageId, dialogueMessageContents } = dialogueMessageInfo ?? {}

  const { data: dataPostDialogueMessage } = useQuery(PostWithDialogueMessageQuery, {
    variables: { documentId: post?.fmCrosspost?.foreignPostId ?? post?._id, dialogueMessageId },
    skip: !post || !dialogueMessageId,
    fetchPolicy: "cache-first",
  });
  const postWithDialogueMessage = dataPostDialogueMessage?.post?.result;

  if (!post) return null
  
  const { wordCount = 0, htmlHighlight = "" } = post.contentsExcerpt || {}

  const highlightContents = postWithHighlight?.contents?.htmlHighlightStartingAtHash || post.customHighlight?.html || htmlHighlight

  let highlight;
  if (post.collabEditorDialogue) {
    highlight = postWithDialogueMessage?.dialogueMessageContents ?? dialogueMessageContents ?? highlightContents
  } else if (post.debate) {
    highlight = post.dialogTooltipPreview
  } else {
    highlight = highlightContents
  }

  const renderWordCount = !comment && !post.isEvent && ((wordCount ?? 0) > 0)
  const truncatedHighlight = truncate(highlight, expanded ? 200 : 100, "words", `... <span class="expand">(more)</span>`)

  const renderedComment = comment || post.bestAnswer
  
  let eventLocation = post.onlineEvent ? <div>Online event</div> : null
  if (post.isEvent && post.location) {
    eventLocation = <div>{post.location}</div>
  }
  const eventInfo = (post.startTime || eventLocation) && <>
    {post.startTime && <EventTime post={post} />}
    {eventLocation}
  </>

  const postTags = post.tags?.slice(0,2)

  return <AnalyticsContext pageElementContext={POST_PREVIEW_ELEMENT_CONTEXT}>
      <Card className="LWPostsPreviewTooltip-root relative w-[400px] max-sm:hidden [&_.expand]:cursor-pointer [&_.expand]:text-[1rem] [&_.expand]:text-grey-600 [&_img]:max-h-[200px]">
        <div className="flex items-center justify-between px-3 pt-3 pb-0">
          <div className={classNames(
            "flex-1",
            // Flex item holding title + metadata line. Needs explicit minWidth: 0
            // so descendants are allowed to shrink below their intrinsic width --
            // otherwise the ellipsis truncation on the username never triggers.
            "min-w-0",
          )}>
            <div className="-mb-1.5">
              <PostsTitle post={post} wrap showIcons={false} />
            </div>
            <ContentStyles contentType="comment" className={classNames(
              INFO_TEXT_CLASSES,
              "flex items-center",
              // Allow the username child to shrink below its intrinsic width so the
              // ellipsis truncation below actually kicks in instead of overflowing.
              "min-w-0",
            )}>
              { postsList && <span>
                {eventInfo}
                <PostIndicatorLabels post={post} trailingSeparator={!!postTags?.length} />
                {postTags?.map((tag, i) => <span key={tag?._id}>{tag?.name}{(i !== (postTags?.length - 1)) ? ",  " : ""}</span>)}
                {renderWordCount && <span>{" "}<span className="inline-block">({wordCount} words)</span></span>}
              </span>}
              { !postsList && <>
                {post.user && <div className={classNames(
                  "truncate",
                  // Long display names previously wrapped mid-word, pushing the karma /
                  // comments / date metadata onto a second line (sometimes in the middle of
                  // the username itself). Constrain this wrapper to a single line with
                  // ellipsis truncation so unusually long names stay clipped inline.
                  "min-w-0",
                )}><PostsUserAndCoauthors post={post}/></div>}
                <div className={classNames(
                  "ml-3 shrink-0 pt-0.5",
                  // Keep "N karma / N comments / Nd" on a single line even when the
                  // sibling username takes up most of the available width.
                  "whitespace-nowrap",
                )}>
                  <span className="mr-2 text-[0.9rem] text-grey-500">{postGetKarma(post, forumType)} karma</span>
                  <span className="mr-2 text-[0.9rem] text-grey-500">{postGetCommentCountStr(post, forumType)}</span>
                  <span className="mr-2 text-[0.9rem] text-grey-500">
                    <FormatDate date={post.postedAt}/>
                  </span>
                </div>
              </>}
            </ContentStyles>
            {!postsList && eventInfo && <ContentStyles contentType="comment" className={classNames(
              INFO_TEXT_CLASSES,
              "mt-1",
            )}>
              {eventInfo}
            </ContentStyles>}
          </div>
          { !postsList && isClickable && <div className="-mt-1 pr-1">
            <BookmarkButton documentId={post._id} collectionName="Posts" initial={post.isBookmarked}/>
          </div>}
        </div>
        {renderedComment
          ? <div className="mt-2">
              <CommentPool
                treeOptions={{
                  post,
                  hideReply: true,
                }}
                getInitialStates={standardInitialStates({ startTruncated: true, forceNotSingleLine: true, forceUnCollapsed: true })}
                comments={[renderedComment]}
                hoverPreview
                ignoreUrl
              />
            </div>
          : loading
            ? <Loading/>
            : <div onClick={() => setExpanded(true)} className="max-h-[450px] px-3 py-0">
                <ContentStyles contentType="postHighlight" className="mt-5 mr-1 mb-3 text-[1.1rem] wrap-anywhere [&_.dialogue-message-header]:relative! [&_h1]:text-[1.2rem] [&_h2]:text-[1.2rem] [&_h3]:text-[1.1rem] [&_hr]:hidden [&_img]:hidden [&_li]:text-[1.1rem]">
                  <ContentItemBody
                    dangerouslySetInnerHTML={{__html: truncatedHighlight }}
                    description={`post ${post._id}`}
                  />
                </ContentStyles>
                {expanded && <Link to={postGetPageUrl(post)}><div className="mb-2 text-[1rem] text-grey-500" >
                  (Continue Reading)
                </div></Link>}
              </div>
        }
    </Card>
  </AnalyticsContext>

}

export default LWPostsPreviewTooltip


