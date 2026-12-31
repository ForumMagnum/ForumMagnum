import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { Link } from "../../lib/reactRouterWrapper";
import classNames from "classnames";
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeCommentOutlined';
import { DebateIconOutline } from '../icons/DebateIconOutline';
import { useVote } from "../votes/withVote";
import { VotingProps } from "../votes/votingProps";
import { getVotingSystemByName } from "@/lib/voting/getVotingSystem";
import { FeedCommentMetaInfo, FeedPostMetaInfo } from "./ultraFeedTypes";
import { useCurrentUser } from "../common/withUser";
import { bookmarkableCollectionNames } from "@/lib/collections/bookmarks/constants";
import BookmarkButton from "../posts/BookmarkButton";
import OverallVoteAxis from "../votes/OverallVoteAxis";
import AgreementVoteAxis from "../votes/AgreementVoteAxis";
import { defaultVotingSystem, postGetCommentsUrl } from "@/lib/collections/posts/helpers";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { useMutation } from "@apollo/client/react";
import CondensedFooterReactions from "./CondensedFooterReactions";
import LWTooltip from "../common/LWTooltip";
import { useTracking, AnalyticsContext } from "../../lib/analyticsEvents";
import UltraFeedReplyEditor from "./UltraFeedReplyEditor";
import { ReplyConfig } from "./UltraFeedCommentItem";
import { UltraFeedEventCreateMutation } from "./ultraFeedMutations";
import UltraFeedScoreBreakdown from "./UltraFeedScoreBreakdown";
import { userIsAdmin } from "@/lib/vulcan-users/permissions";

interface BookmarkProps {
  documentId: string;
  highlighted?: boolean;
}

interface UltraFeedItemFooterCoreSharedProps {
  commentCount: number | undefined;
  commentsUrl?: string;
  showVoteButtons: boolean;
  voteProps: VotingProps<VoteableTypeClient> & { collectionName: UltraFeedEventCollectionName };
  bookmarkProps?: BookmarkProps;
  className?: string;
  replyConfig: ReplyConfig;
  cannotReplyReason?: string | null;
  hideReacts?: boolean;
  isFirstCommentInThread?: boolean;
}

type UltraFeedItemFooterCorePostsProps = UltraFeedItemFooterCoreSharedProps & {
  collectionName: "Posts";
  document: UltraFeedPost;
  metaInfo?: FeedPostMetaInfo;
};

type UltraFeedItemFooterCoreCommentsProps = UltraFeedItemFooterCoreSharedProps & {
  collectionName: "Comments";
  document: UltraFeedComment;
  metaInfo?: FeedCommentMetaInfo;
};

type UltraFeedItemFooterCoreProps =
  | UltraFeedItemFooterCorePostsProps
  | UltraFeedItemFooterCoreCommentsProps;

const UltraFeedItemFooterCore = ({
  commentCount,
  commentsUrl,
  showVoteButtons,
  voteProps,
  bookmarkProps,
  collectionName,
  metaInfo,
  className,
  document,
  replyConfig,
  cannotReplyReason,
  hideReacts = false,
  isFirstCommentInThread,
}: UltraFeedItemFooterCoreProps) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const { captureEvent } = useTracking();

  const { isReplying, onReplyClick, onReplyCancel } = replyConfig;

  const rankingMetadata = metaInfo?.rankingMetadata;
  const shouldShowScoringBreakdown = userIsAdmin(currentUser) && rankingMetadata && (collectionName === "Posts" || !!isFirstCommentInThread);

  const [createUltraFeedEvent] = useMutation(UltraFeedEventCreateMutation);

  // TODO:the wrapping approach does not work with votes as click-handlers inside the vote bottons prevent an onClick at this level from firing
  const handleInteractionLog = (interactionType: 'bookmarkClicked' | 'commentsClicked') => {
    if (!currentUser || !voteProps.document) return;

    const eventData = {
      data: {
        userId: currentUser._id,
        eventType: 'interacted' as const,
        documentId: voteProps.document._id,
        collectionName: voteProps.collectionName,
        feedItemId: metaInfo?.servedEventId,
        event: { interactionType },
      }
    };
    void createUltraFeedEvent({ variables: eventData });
  };

  const handleCommentsClick = () => {
    if (cannotReplyReason) {
      return;
    }
    
    if (isReplying) {
      captureEvent("ultraFeedCommentIconClicked", { action: "closeReply" });
      onReplyCancel();
    } else {
      captureEvent("ultraFeedCommentIconClicked", { action: "openReply" });
      handleInteractionLog('commentsClicked');
      onReplyClick();
    }
  };


  let commentIconTooltip: string;
  if (cannotReplyReason) {
    commentIconTooltip = cannotReplyReason;
  } else if (isReplying) {
    commentIconTooltip = "Close reply";
  } else if (collectionName === "Comments") {
    commentIconTooltip = "Reply";
  } else {
    commentIconTooltip = "Comment";
  }

  const commentCountIcon = (
    <div
      onClick={handleCommentsClick}
      className={classNames(
        "relative bottom-px inline-flex items-center align-middle text-ultra-feed-dim! max-md:top-0 [&_svg]:relative [&_svg]:top-0.5 [&_svg]:h-[18px] max-md:[&_svg]:top-px max-md:[&_svg]:size-5",
        // Match the height of vote buttons
        "h-6",
        !cannotReplyReason && !isReplying && "max-md:opacity-95",
        cannotReplyReason ? "cursor-not-allowed hover:text-ultra-feed-dim!" : "cursor-pointer",
        cannotReplyReason && !isReplying && "opacity-40",
        isReplying && "opacity-100 [&_svg]:opacity-100",
      )}
    >
      <LWTooltip title={commentIconTooltip} disabledOnMobile>
        <span className={classNames(
          "inline-flex items-center rounded-[4px] px-1 py-0.5 transition-[background-color] duration-200 hover:bg-panel-hover-highlight-grey",
          isReplying && "bg-panel-hover-highlight-grey",
        )}>
          <CommentIcon />
          {(commentCount ?? 0 > 0) 
            ? <span className="ml-1 hidden">{commentCount}</span>
            : null
          }
        </span>
      </LWTooltip>
    </div>
  );

  const showAllCommentsTooltip = (collectionName==='Posts')
    ? `Show all comments`
    : "Show thread"

  const showAllCommentsButton = commentsUrl ? (
    <div className="inline-flex items-center max-md:[&_svg]:size-5">
      <LWTooltip title={showAllCommentsTooltip} disabledOnMobile>
        <Link to={commentsUrl} className="relative bottom-0 inline-flex h-6 cursor-pointer items-center rounded-[4px] p-0.5 text-ultra-feed-dim! transition-[background-color] duration-200 [&_svg]:relative [&_svg]:top-0 [&_svg]:h-[15px] max-md:[&_svg]:size-[18px]">
          <DebateIconOutline />
          {(commentCount ?? 0) > 0 && <span className="ml-0.5 max-md:ml-1.5 max-md:text-[17px]">{commentCount}</span>}
        </Link>
      </LWTooltip>
    </div>
  ) : null

  const votingSystem = voteProps.document.votingSystem || defaultVotingSystem;

  return (
    <AnalyticsContext pageElementContext="ultraFeedFooter" documentId={document._id} collectionName={collectionName}>
      <div className={classNames(
        "relative flex flex-wrap items-center text-[15.08px] leading-none opacity-100! max-md:justify-between [&_a]:hover:text-grey-alpha/30! [&_a]:hover:no-underline [&_a]:active:text-grey-alpha/30! [&_a]:active:no-underline [&>*:nth-last-child(2)]:mr-0",
        // cause actual edge of CommentIcon to align with edge of text
        "-ml-1.5",
        // Ensures consistent height whether reactions are present or not
        "min-h-7",
        // every child except last has margin right applied
        "*:not-last:mr-4 max-md:*:not-last:mr-0",
        className,
      )}>
        {commentCountIcon}
        {showAllCommentsButton}

        {showVoteButtons && voteProps.document && (
          <>
            <div className="relative bottom-px inline-flex h-6 items-center align-middle text-ultra-feed-dim! max-md:bottom-0">
              <OverallVoteAxis
                document={voteProps.document}
                voteProps={voteProps}
                verticalArrows
                largeArrows
                voteScoreClassName="mx-[7px]! my-0! align-middle! text-[15.08px]! leading-6! max-md:text-[17px]!"
                secondaryScoreClassName="max-md:hidden!"
                hideAfScore={true}
              />
            </div>
            {collectionName === "Comments" && <div className="relative bottom-px -ml-2 inline-flex h-6 items-center align-middle text-ultra-feed-dim! max-md:bottom-0">
              <AgreementVoteAxis
                document={voteProps.document}
                voteProps={voteProps}
                agreementScoreClassName="mx-[7px]! my-0! align-middle! text-[15.08px]! leading-6! max-md:text-[17px]!"
              />
            </div>}
          </>
        )}

        {voteProps.document && votingSystem === "namesAttachedReactions" && (
          <div className={classNames("ml-auto max-md:ml-0", hideReacts && "invisible")}>
            <CondensedFooterReactions
              voteProps={voteProps}
              allowReactions={collectionName === "Comments"}
            />
          </div>
        )}

        <div className="flex items-center gap-2 max-md:hidden">
          {shouldShowScoringBreakdown && (
            <div>
              {collectionName === "Comments" ? (
                <UltraFeedScoreBreakdown 
                  metadata={rankingMetadata} 
                  sources={metaInfo.sources}
                  commentMetaInfo={metaInfo}
                />
              ) : (
                <UltraFeedScoreBreakdown 
                  metadata={rankingMetadata} 
                  sources={metaInfo.sources}
                  postMetaInfo={metaInfo}
                />
              )}
            </div>
          )}
          { bookmarkProps && bookmarkableCollectionNames.has(collectionName) && (
            <div
              onClick={() => {
                captureEvent('ultraFeedBookmarkInFooterClicked', { documentId: bookmarkProps.documentId, collectionName: collectionName });
                handleInteractionLog('bookmarkClicked');
              }}
            >
              <BookmarkButton
                documentId={bookmarkProps.documentId}
                collectionName={collectionName}
                initial={document.isBookmarked}
                className={classNames(
                  "UltraFeedItemFooter-bookmarkButton relative top-px inline-flex items-center opacity-70 [&_svg]:h-5 max-md:[&_svg]:h-[22px]",
                  bookmarkProps.highlighted ? "text-primary-main! [&_svg]:text-primary-main!" : "[&_svg]:text-ultra-feed-dim!",
                )}
              />
            </div>
          )}
        </div>
      </div>
    </AnalyticsContext>
  );
};


const UltraFeedPostFooter = ({ post, metaInfo, className, replyConfig, hideReacts }: { post: UltraFeedPost, metaInfo: FeedPostMetaInfo, className?: string, replyConfig: ReplyConfig, hideReacts?: boolean }) => {
  const votingSystem = getVotingSystemByName(post?.votingSystem || "default");
  const voteProps = useVote(post, "Posts", votingSystem);
  const showVoteButtons = votingSystem.name === "namesAttachedReactions";
  const commentCount = post.commentCount ?? 0;
  const bookmarkProps: BookmarkProps = {documentId: post._id, highlighted: metaInfo.sources?.includes("bookmarks")};
  
  const postCommentsUrl = postGetCommentsUrl(post);

  const { isReplying, onReplySubmit, onReplyCancel } = replyConfig;

  return (
    <>
      <UltraFeedItemFooterCore
        commentCount={commentCount}
        commentsUrl={postCommentsUrl}
        showVoteButtons={showVoteButtons}
        voteProps={voteProps}
        bookmarkProps={bookmarkProps}
        collectionName="Posts"
        metaInfo={metaInfo}
        className={className}
        document={post}
        replyConfig={replyConfig}
        cannotReplyReason={null}
        hideReacts={hideReacts}
      />

      {isReplying && (
        <UltraFeedReplyEditor
          document={post}
          collectionName="Posts"
          cannotReplyReason={null}
          onReplySubmit={onReplySubmit}
          onReplyCancel={onReplyCancel}
        />
      )}
    </>
  );
}


const UltraFeedCommentFooter = ({ 
  comment,
  metaInfo,
  className, 
  replyConfig,
  cannotReplyReason,
  hideReacts,
  isFirstCommentInThread,
}: { 
  comment: UltraFeedComment,
  metaInfo: FeedCommentMetaInfo,
  className?: string,
  replyConfig: ReplyConfig,
  cannotReplyReason?: string | null,
  hideReacts?: boolean,
  isFirstCommentInThread?: boolean,
}) => {
  const parentPost = comment.post;
  const votingSystem = getVotingSystemByName(parentPost?.votingSystem || "default");
  const voteProps = useVote(comment, "Comments", votingSystem);
  const showVoteButtons = votingSystem.name === "namesAttachedReactions";
  const commentCount = metaInfo.descendentCount;
  const bookmarkProps: BookmarkProps = {documentId: comment._id, highlighted: metaInfo.sources?.includes("bookmarks")};
  
  const commentsUrl = commentGetPageUrlFromIds({
    postId: comment.post?._id,
    postSlug: comment.post?.slug,
    tagSlug: comment.tag?.slug,
    tagCommentType: comment.tagCommentType,
    commentId: comment._id,
  });
  
  const { isReplying, onReplySubmit, onReplyCancel } = replyConfig;

  return (
    <>
      <UltraFeedItemFooterCore
        commentCount={commentCount}
        commentsUrl={commentsUrl}
        showVoteButtons={showVoteButtons}
        voteProps={voteProps}
        bookmarkProps={bookmarkProps}
        collectionName={"Comments"}
        metaInfo={metaInfo}
        className={className}
        document={comment}
        replyConfig={replyConfig}
        cannotReplyReason={cannotReplyReason}
        hideReacts={hideReacts}
        isFirstCommentInThread={isFirstCommentInThread}
      />

      {isReplying && <UltraFeedReplyEditor
        document={comment}
        collectionName="Comments"
        cannotReplyReason={cannotReplyReason}
        onReplySubmit={onReplySubmit}
        onReplyCancel={onReplyCancel}
      />}
    </>
  );
}


interface UltraFeedPostFooterProps {
  document: UltraFeedPost;
  collectionName: "Posts";
  metaInfo: FeedPostMetaInfo;
  className?: string;
  replyConfig: ReplyConfig;
  cannotReplyReason?: string | null;
  hideReacts?: boolean;
  isFirstCommentInThread?: boolean;
}

interface UltraFeedCommentFooterProps {
  document: UltraFeedComment;
  collectionName: "Comments";
  metaInfo: FeedCommentMetaInfo;
  className?: string;
  replyConfig: ReplyConfig;
  cannotReplyReason?: string | null;
  hideReacts?: boolean;
  isFirstCommentInThread?: boolean;
}

type UltraFeedItemFooterProps = UltraFeedPostFooterProps | UltraFeedCommentFooterProps;

const UltraFeedItemFooter = ({
  collectionName,
  document,
  metaInfo,
  className,
  replyConfig,
  cannotReplyReason,
  hideReacts,
  isFirstCommentInThread,
}: UltraFeedItemFooterProps) => {
  if (collectionName === "Posts") {
    return <UltraFeedPostFooter
      post={document}
      metaInfo={metaInfo}
      className={className}
      replyConfig={replyConfig}
      hideReacts={hideReacts}
    />;
  }
  
  return <UltraFeedCommentFooter
    comment={document}
    metaInfo={metaInfo}
    className={className}
    replyConfig={replyConfig}
    cannotReplyReason={cannotReplyReason}
    hideReacts={hideReacts}
    isFirstCommentInThread={isFirstCommentInThread}
  />;
};


export default UltraFeedItemFooter;
