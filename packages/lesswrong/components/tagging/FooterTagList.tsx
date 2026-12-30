import { useForumType } from '@/components/hooks/useForumType';
import React, { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from '@/lib/generated/gql-codegen';
import { useCurrentUserId } from '../common/withUser';
import { useTracking } from "../../lib/analyticsEvents";
import { getContentTypes } from '../posts/PostsPage/ContentType';
import FooterTag from './FooterTag';
import classNames from 'classnames';
import { Card } from "@/components/widgets/Paper";
import { Link } from '../../lib/reactRouterWrapper';
import { forumSelect } from '../../lib/forumTypeUtils';
import { useMessages } from '../common/withMessages';
import { adminAccountSetting } from '../../lib/instanceSettings';
import stringify from 'json-stringify-deterministic';
import { AnnualReviewMarketInfo } from '../../lib/collections/posts/annualReviewMarkets';
import { stableSortTags } from '../../lib/collections/tags/helpers';
import HoverOver from "../common/HoverOver";
import ContentStyles from "../common/ContentStyles";
import Loading from "../vulcan-core/Loading";
import AddTagButton from "./AddTagButton";
import CoreTagsChecklist from "./CoreTagsChecklist";
import PostsAnnualReviewMarketTag from "../posts/PostsAnnualReviewMarketTag";
import ForumIcon from '../common/ForumIcon';
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { lowPriorityContext } from '@/lib/apollo/batchContexts';
import { SuspenseWrapper } from '../common/SuspenseWrapper';

type FooterTagListPost = Pick<PostsList, '_id'|'tags'|'curatedDate'|'frontpageDate'|'reviewedByUserId'|'isEvent'|'postCategory'> & {
  postedAt?: string
}

const AutoClassifiedIcon = () => {
  return <ForumIcon icon="Robot" className="relative top-px ml-1 h-3 opacity-70" />;
}

// The fragment in this query must match the one in addOrUpvoteTag
const FooterTagListQuery = gql(`
  query multiTagRelFooterTagListQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {
    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagRelMinimumFragment
      }
      totalCount
    }
  }
`);

function getFooterTagListVariables(postId: string) {
  return {
    selector: { tagsOnPost: { postId } },
    limit: 100,
    enableTotal: false,
  };
}

/**
 * We already have the tags as a resolver on the post, this additional query
 * serves two purposes:
 * - It fetches more info that is only required on hover (the tagRel score,
 * the truncated description).
 * - (somewhat speculative) It allows the mutation to be handled more seamlessly
 * (incrementing the score and reordering the tags) by updating the result of
 * this query
 *
 * It's in a component without any output, which has its own Suspense boundary,
 * so that the query can be part of the SSR without delaying the list of tags
 * and what's around it.
 */
const FooterTagListLoader = ({ postId }: { postId: string }) => {
  useQuery(FooterTagListQuery, {
    variables: getFooterTagListVariables(postId),
    fetchPolicy: 'cache-and-network',
    context: lowPriorityContext,
  });
  return null;
}

const FooterTagList = ({
  post,
  hideScore,
  hideAddTag,
  //used for PostsPageSplashHeader
  useAltAddTagButton,
  smallText=false,
  showCoreTags,
  hidePostTypeTag,
  link=true,
  highlightAutoApplied=false,
  allowTruncate=false,
  overrideMargins=false,
  appendElement,
  annualReviewMarketInfo,
  align = "left",
  noBackground = false,
  neverCoreStyling = false,
  tagRight = true,
}: {
  post: FooterTagListPost,
  hideScore?: boolean,
  hideAddTag?: boolean,
  useAltAddTagButton?: boolean,
  showCoreTags?: boolean
  hidePostTypeTag?: boolean,
  smallText?: boolean,
  link?: boolean,
  highlightAutoApplied?: boolean,
  allowTruncate?: boolean,
  overrideMargins?: boolean,
  appendElement?: ReactNode,
  annualReviewMarketInfo?: AnnualReviewMarketInfo,
  align?: "left" | "right",
  noBackground?: boolean,
  neverCoreStyling?: boolean,
  tagRight?: boolean,
}) => {
  const { forumType } = useForumType();
  const [isAwaiting, setIsAwaiting] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const [showAll, setShowAll] = useState(!allowTruncate);
  const [displayShowAllButton, setDisplayShowAllButton] = useState(false);

  const currentUserId = useCurrentUserId();
  const { captureEvent } = useTracking()
  const { flash } = useMessages();

  // This is loaded by FooterTagListLoader. Until it is, the list shows the tags
  // from the resolver on the post.
  const { data, refetch } = useQuery(FooterTagListQuery, {
    variables: getFooterTagListVariables(post._id),
    fetchPolicy: 'cache-only',
    ssr: false,
  });

  const results = data?.tagRels?.results;

  const checkShouldDisplayShowAll = useCallback(() => {
    if (!showAll && rootRef.current) {
      const el = rootRef.current;
      // Even when expanded scrollHeight and clientHeight can be off by a few pixels,
      // we are interested in the case where a whole row is hidden
      if (el.scrollHeight > (el.clientHeight + 10)) {
        setDisplayShowAllButton(true);
      } else {
        setDisplayShowAllButton(false);
      }
    }
  }, [showAll, rootRef, setDisplayShowAllButton]);

  // Check whether we should display the "Show all topics" button when:
  // - Results change
  // - The component window is resized
  const resultsSignature = stringify(results);
  useEffect(checkShouldDisplayShowAll, [showAll, resultsSignature, checkShouldDisplayShowAll]);
  useEffect(() => {
    window.addEventListener("resize", checkShouldDisplayShowAll);
    return () => window.removeEventListener("resize", checkShouldDisplayShowAll);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onClickShowAll = useCallback(() => {
    setShowAll(true);
    setDisplayShowAllButton(false);
  }, [setShowAll, setDisplayShowAllButton]);

  // The fragment in this mutation must match the query above
  const [mutate] = useMutation(gql(`
    mutation addOrUpvoteTag($tagId: String, $postId: String) {
      addOrUpvoteTag(tagId: $tagId, postId: $postId) {
        ...TagRelMinimumFragment
      }
    }
  `));

  const onTagSelected = useCallback(async ({tagId, tagName}: {tagId: string, tagName: string}) => {
    try {
      setIsAwaiting(true);
      await mutate({
        variables: {
          tagId: tagId,
          postId: post._id,
        },
      });
      setIsAwaiting(false);
      void refetch();
      captureEvent("tagAddedToItem", {tagId, tagName});
    } catch (e) {
      setIsAwaiting(false);
      flash(e.message);
    }
  }, [setIsAwaiting, mutate, refetch, post._id, captureEvent, flash]);

  const contentTypeInfo = forumSelect(getContentTypes(forumType), forumType);

  const PostTypeTag = useCallback(({tooltipBody, label, neverCoreStyling, showAutoClassifiedIcon}: {
    tooltipBody: ReactNode,
    label: string,
    neverCoreStyling?: boolean,
    showAutoClassifiedIcon?: boolean
  }) => {
    return (
      <HoverOver
        title={
          <Card className="w-[450px] px-4 pt-2 pb-4">
            <ContentStyles contentType="comment">
              {tooltipBody}
              {showAutoClassifiedIcon && <p>
                <ForumIcon icon="Robot" className="relative top-px mr-1.5 h-3 opacity-70" />
                Classified as “{label}” by our experimental auto-classifier (not an LLM). It will be reviewed by an admin within ~24 hours.
              </p>}
            </ContentStyles>
          </Card>
        }
        tooltip={false}
      >
        <div className={classNames(
          "cursor-pointer rounded-sm px-1.5 py-[4.5px] font-normal type-content-numerals",
          neverCoreStyling ? "text-slightly-intense2" : "text-grey-600",
          smallText && "mb-0 pt-px pb-0.5 text-[12px]",
          !noBackground && "border border-grey-alpha/15 bg-panel-default",
        )}>
          {label}
          {showAutoClassifiedIcon && <AutoClassifiedIcon />}
        </div>
      </HoverOver>
    );
  }, [smallText, noBackground]);

  // Post type is either Curated, Frontpage, Personal, or uncategorized (in which case
  // we don't show any indicator). It's uncategorized if it's not frontpaged and doesn't
  // have reviewedByUserId set to anything.
  const showAutoClassifiedIcon = !post.curatedDate && !!post.reviewedByUserId && post.reviewedByUserId === adminAccountSetting.get(forumType)?._id;

  let postType = post.curatedDate
    ? <MaybeLink to={contentTypeInfo.curated.linkTarget}>
        <PostTypeTag label="Curated" tooltipBody={contentTypeInfo.curated.tooltipBody} neverCoreStyling={neverCoreStyling}/>
      </MaybeLink>
    : (post.frontpageDate
      ? <MaybeLink to={contentTypeInfo.frontpage.linkTarget}>
          <PostTypeTag label="Frontpage" tooltipBody={contentTypeInfo.frontpage.tooltipBody} neverCoreStyling={neverCoreStyling} showAutoClassifiedIcon={showAutoClassifiedIcon}/>
        </MaybeLink>
      : (post.reviewedByUserId
        ? <MaybeLink to={contentTypeInfo.personal.linkTarget}>
            <PostTypeTag label="Personal Blog" tooltipBody={contentTypeInfo.personal.tooltipBody} neverCoreStyling={neverCoreStyling} showAutoClassifiedIcon={showAutoClassifiedIcon}/>
          </MaybeLink>
        : null
      )
    )

  const eventTag = contentTypeInfo.event && post.isEvent ? <MaybeLink to={contentTypeInfo.event.linkTarget}>
    <PostTypeTag label="Event" tooltipBody={contentTypeInfo.event.tooltipBody} neverCoreStyling={neverCoreStyling}/>
  </MaybeLink> : null

  const sortedTagInfo = results
    ? stableSortTags(results.filter((tagRel) => !!tagRel?.tag).map((tr) => ({ tag: tr.tag!, tagRel: tr })), {
        coreTags: "last",
      })
    : post.tags.map((tag) => ({ tag, tagRel: undefined }));
  const menuPlacement = useAltAddTagButton ? "bottom-end" : undefined;

  const addTagButton = <AddTagButton onTagSelected={onTagSelected} isVotingContext menuPlacement={menuPlacement}>
    {useAltAddTagButton && <span className={classNames(
      "inline-block cursor-pointer gap-1 rounded-sm px-2 py-[4.5px] font-bold",
      !noBackground && "border border-grey-200 bg-panel-default",
    )}>+</span>}
  </AddTagButton>

  const postYear = post.postedAt ? new Date(post.postedAt).getFullYear() : null; // 2023
  const now = useCurrentTime();
  const currentYear = now.getFullYear(); // 2025
  const isRecent = postYear && ((currentYear - postYear) < 2);

  const tagIds = (results ? results.map((tagRel) => tagRel.tag?._id) : post.tags.map((tag) => tag._id)).filter(
    (tagId): tagId is string => !!tagId
  );

  const innerContent = (
    <>
      {!tagRight && currentUserId && !hideAddTag && addTagButton}
      {showCoreTags && (
        <CoreTagsChecklist existingTagIds={tagIds} onTagSelected={onTagSelected} />
      )}
      {sortedTagInfo.map(
        ({ tagRel, tag }) =>
          tag && (
            <FooterTag
              key={tag._id}
              tagRel={tagRel}
              tag={tag}
              hoverable="ifDescriptionPresent"
              hideScore={hideScore}
              smallText={smallText}
              highlightAsAutoApplied={highlightAutoApplied && tagRel?.autoApplied}
              link={link}
              noBackground={noBackground}
              neverCoreStyling={neverCoreStyling}
            />
          )
      )}
      {!hidePostTypeTag && postType}
      {eventTag}
      {annualReviewMarketInfo && isRecent && <PostsAnnualReviewMarketTag annualReviewMarketInfo={annualReviewMarketInfo} />}
      {tagRight && currentUserId && !hideAddTag && addTagButton}
      {isAwaiting && <Loading />}
    </>
  );

  return <>
    <SuspenseWrapper name="FooterTagListLoader">
      <FooterTagListLoader postId={post._id} />
    </SuspenseWrapper>
    <span
      ref={rootRef}
      className={classNames(
        "flex-wrap items-center gap-1",
        align === "right" ? "justify-end" : "justify-start",
        // Truncate to 1 row (webkit-line-clamp would be ideal here but it adds an ellipsis
        // which can't be removed)
        showAll ? "flex" : "inline-flex max-h-[33px] overflow-hidden",
        overrideMargins && "my-0",
      )}
    >
      {innerContent}
      {appendElement}
    </span>
    {displayShowAllButton && <div className="w-fit cursor-pointer font-sans text-[14px] font-semibold text-grey-500" onClick={onClickShowAll}>Show all wikitags</div>}
  </>
};

const MaybeLink = ({to, children, className}: {
  to: string|null,
  children: React.ReactNode,
  className?: string,
}) => {
  if (to) {
    return <Link to={to} className={className}>{children}</Link>
  } else {
    return <>{children}</>;
  }
}

export default FooterTagList;
