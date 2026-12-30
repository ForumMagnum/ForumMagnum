import React from 'react';
import classNames from 'classnames';
import { allFeedItemSourceTypes } from './ultraFeedTypes';
import type { FeedCommentMetaInfo, FeedItemSourceType, FeedPostMetaInfo, RankedItemMetadata } from './ultraFeedTypes';
import UltraFeedScoreBreakdown from './UltraFeedScoreBreakdown';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { commentGetPageUrlFromIds } from '@/lib/collections/comments/helpers';

export type UltraFeedDebugSortField = 'score' | 'type' | 'title' | 'sources';
export type UltraFeedDebugSortDirection = 'asc' | 'desc';

const ROOT_CLASSES = "grid grid-cols-[52px_120px_minmax(0,1fr)_190px] items-baseline gap-3 border-b-2 border-grey-alpha/5 px-2 py-1.5 text-[14px] text-dim dark:border-b dark:border-grey-alpha/20";

const formatScore = (metadata?: RankedItemMetadata): string => {
  return metadata ? metadata.scoreBreakdown.total.toFixed(2) : 'n/a';
};

const formatSources = (sources?: FeedItemSourceType[] | null): string => {
  return sources?.length ? sources.join(', ') : 'no source';
};

const feedItemSourceTypeSet = new Set<string>(allFeedItemSourceTypes);

const toFeedItemSources = (sources?: readonly string[] | null): FeedItemSourceType[] | undefined => {
  return sources?.filter((source): source is FeedItemSourceType => feedItemSourceTypeSet.has(source));
};

const truncate = (text: string, maxLength = 160): string => {
  return text.length > maxLength ? `${text.slice(0, maxLength - 3)}...` : text;
};

const DebugContentLink = ({ url, children }: { url?: string; children: React.ReactNode }) => {
  if (!url) {
    return <>{children}</>;
  }
  
  return (
    <Link to={url} className="text-inherit no-underline hover:underline">
      {children}
    </Link>
  );
};

export interface UltraFeedDebugResult {
  type: string;
  feedPost?: FeedPostFragment | null;
  feedCommentThread?: FeedCommentThreadFragment | null;
  feedSpotlight?: FeedSpotlightFragment | null;
}

interface UltraFeedDebugSortData {
  score: number;
  type: string;
  title: string;
  sources: string;
}

const getScore = (metadata?: RankedItemMetadata): number => {
  return metadata?.scoreBreakdown.total ?? Number.NEGATIVE_INFINITY;
};

const getPostSortData = (item: FeedPostFragment): UltraFeedDebugSortData => {
  const metadata: RankedItemMetadata | undefined = item.postMetaInfo?.rankingMetadata;
  return {
    score: getScore(metadata),
    type: 'post',
    title: item.post?.title ?? item._id,
    sources: formatSources(item.postMetaInfo?.sources),
  };
};

const getThreadSortData = (item: FeedCommentThreadFragment): UltraFeedDebugSortData => {
  const firstComment = item.comments[0];
  const firstCommentMeta = firstComment ? item.commentMetaInfos?.[firstComment._id] : undefined;
  const metadata: RankedItemMetadata | undefined = firstCommentMeta?.rankingMetadata ?? item.postMetaInfo?.rankingMetadata;
  const title = firstComment?.contents?.plaintextMainText
    ? firstComment.contents.plaintextMainText
    : item.post?.title ?? item._id;

  return {
    score: getScore(metadata),
    type: firstComment?.shortform ? 'quick take' : 'thread',
    title,
    sources: formatSources(firstCommentMeta?.sources ?? toFeedItemSources(item.postSources)),
  };
};

const getSpotlightSortData = (item: FeedSpotlightFragment): UltraFeedDebugSortData => {
  const metadata: RankedItemMetadata | undefined = item.spotlightMetaInfo?.rankingMetadata;
  const sources = toFeedItemSources(item.spotlightMetaInfo?.sources);
  return {
    score: getScore(metadata),
    type: 'spotlight',
    title: item.post?.title
      ?? item.spotlight?.post?.title
      ?? item.spotlight?.sequence?.title
      ?? item.spotlight?.tag?.name
      ?? item._id,
    sources: formatSources(sources),
  };
};

const getDebugSortData = (result: UltraFeedDebugResult): UltraFeedDebugSortData => {
  if (result.type === 'feedPost' && result.feedPost) {
    return getPostSortData(result.feedPost);
  }
  if (result.type === 'feedCommentThread' && result.feedCommentThread) {
    return getThreadSortData(result.feedCommentThread);
  }
  if (result.type === 'feedSpotlight' && result.feedSpotlight) {
    return getSpotlightSortData(result.feedSpotlight);
  }

  return {
    score: Number.NEGATIVE_INFINITY,
    type: result.type,
    title: '',
    sources: '',
  };
};

export const compareUltraFeedDebugResults = (
  a: UltraFeedDebugResult,
  b: UltraFeedDebugResult,
  field: UltraFeedDebugSortField,
  direction: UltraFeedDebugSortDirection,
): number => {
  const aData = getDebugSortData(a);
  const bData = getDebugSortData(b);
  const multiplier = direction === 'asc' ? 1 : -1;

  if (field === 'score') {
    return (aData.score - bData.score) * multiplier;
  }

  return aData[field].localeCompare(bData[field]) * multiplier;
};

const nextDirection = (
  currentField: UltraFeedDebugSortField,
  currentDirection: UltraFeedDebugSortDirection,
  clickedField: UltraFeedDebugSortField,
): UltraFeedDebugSortDirection => {
  if (clickedField !== currentField) {
    return clickedField === 'score' ? 'desc' : 'asc';
  }
  return currentDirection === 'asc' ? 'desc' : 'asc';
};

const HeaderButton = ({
  field,
  label,
  sortField,
  sortDirection,
  onSortChange,
  scoreColumn = false,
}: {
  field: UltraFeedDebugSortField;
  label: string;
  sortField: UltraFeedDebugSortField;
  sortDirection: UltraFeedDebugSortDirection;
  onSortChange: (field: UltraFeedDebugSortField, direction: UltraFeedDebugSortDirection) => void;
  scoreColumn?: boolean;
}) => {
  const isActive = field === sortField;
  const directionLabel = isActive ? ` ${sortDirection}` : '';

  return (
    <button
      className={classNames(
        "cursor-pointer border-none bg-transparent p-0 text-inherit [font:inherit] hover:text-primary-main",
        scoreColumn ? "text-right" : "text-left",
      )}
      onClick={() => onSortChange(field, nextDirection(sortField, sortDirection, field))}
    >
      {label}{directionLabel}
    </button>
  );
};

export const UltraFeedDebugHeader = ({
  sortField,
  sortDirection,
  onSortChange,
}: {
  sortField: UltraFeedDebugSortField;
  sortDirection: UltraFeedDebugSortDirection;
  onSortChange: (field: UltraFeedDebugSortField, direction: UltraFeedDebugSortDirection) => void;
}) => {
  return (
    <div className="grid grid-cols-[52px_120px_minmax(0,1fr)_190px] items-baseline gap-3 border-b-2 border-grey-alpha/5 bg-panel-default px-2 py-1.5 text-[12px] font-bold text-secondary dark:border-b dark:border-grey-alpha/20">
      <HeaderButton field="score" label="Score" sortField={sortField} sortDirection={sortDirection} onSortChange={onSortChange} scoreColumn />
      <HeaderButton field="type" label="Type" sortField={sortField} sortDirection={sortDirection} onSortChange={onSortChange} />
      <HeaderButton field="title" label="Content" sortField={sortField} sortDirection={sortDirection} onSortChange={onSortChange} />
      <HeaderButton field="sources" label="Sources" sortField={sortField} sortDirection={sortDirection} onSortChange={onSortChange} />
    </div>
  );
};

const DebugScore = ({
  metadata,
  sources,
  commentMetaInfo,
  postMetaInfo,
}: {
  metadata?: RankedItemMetadata;
  sources?: FeedItemSourceType[] | null;
  commentMetaInfo?: FeedCommentMetaInfo;
  postMetaInfo?: FeedPostMetaInfo;
}) => {
  const score = <span className="cursor-default">{formatScore(metadata)}</span>;

  return (
    <div className="text-right font-semibold text-primary-main">
      {metadata ? (
        <UltraFeedScoreBreakdown
          metadata={metadata}
          sources={sources ?? undefined}
          commentMetaInfo={commentMetaInfo}
          postMetaInfo={postMetaInfo}
        >
          {score}
        </UltraFeedScoreBreakdown>
      ) : score}
    </div>
  );
};

export const UltraFeedDebugPostItem = ({ item }: { item: FeedPostFragment }) => {
  const metadata: RankedItemMetadata | undefined = item.postMetaInfo?.rankingMetadata;
  const url = item.post ? postGetPageUrl(item.post) : undefined;

  return (
    <div className={ROOT_CLASSES}>
      <DebugScore metadata={metadata} sources={item.postMetaInfo?.sources} postMetaInfo={item.postMetaInfo} />
      <div className="font-semibold text-secondary">post</div>
      <div className="min-w-0 truncate text-primary">
        <DebugContentLink url={url}>{item.post?.title ?? item._id}</DebugContentLink>
      </div>
      <div className="min-w-0 truncate">{formatSources(item.postMetaInfo?.sources)}</div>
    </div>
  );
};

export const UltraFeedDebugThreadItem = ({ item }: { item: FeedCommentThreadFragment }) => {
  const firstComment = item.comments[0];
  const firstCommentMeta = firstComment ? item.commentMetaInfos?.[firstComment._id] : undefined;
  const metadata: RankedItemMetadata | undefined = firstCommentMeta?.rankingMetadata ?? item.postMetaInfo?.rankingMetadata;
  const title = firstComment?.contents?.plaintextMainText
    ? truncate(firstComment.contents.plaintextMainText)
    : item.post?.title ?? item._id;
  const url = firstComment ? commentGetPageUrlFromIds({
    postId: firstComment.postId,
    postSlug: firstComment.post?.slug ?? item.post?.slug,
    commentId: firstComment.topLevelCommentId ?? firstComment._id,
  }) : undefined;

  return (
    <div className={ROOT_CLASSES}>
      <DebugScore
        metadata={metadata}
        sources={firstCommentMeta?.sources ?? item.postSources}
        commentMetaInfo={firstCommentMeta}
      />
      <div className="font-semibold text-secondary">{firstComment?.shortform ? 'quick take' : 'thread'}</div>
      <div className="min-w-0 truncate text-primary">
        <DebugContentLink url={url}>{title}</DebugContentLink>
      </div>
      <div className="min-w-0 truncate">{formatSources(firstCommentMeta?.sources ?? item.postSources)}</div>
    </div>
  );
};

export const UltraFeedDebugSpotlightItem = ({ item }: { item: FeedSpotlightFragment }) => {
  const metadata: RankedItemMetadata | undefined = item.spotlightMetaInfo?.rankingMetadata;
  const sources = toFeedItemSources(item.spotlightMetaInfo?.sources);
  const title = item.post?.title
    ?? item.spotlight?.post?.title
    ?? item.spotlight?.sequence?.title
    ?? item.spotlight?.tag?.name
    ?? item._id;
  const spotlightPost = item.post ?? item.spotlight?.post;
  const url = spotlightPost ? postGetPageUrl(spotlightPost) : undefined;

  return (
    <div className={ROOT_CLASSES}>
      <DebugScore metadata={metadata} sources={sources} />
      <div className="font-semibold text-secondary">spotlight</div>
      <div className="min-w-0 truncate text-primary">
        <DebugContentLink url={url}>{title}</DebugContentLink>
      </div>
      <div className="min-w-0 truncate">{formatSources(sources)}</div>
    </div>
  );
};
