import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import classNames from 'classnames';
import { MenuItemLink } from '@/components/common/Menus';
import { Typography } from '@/components/common/Typography';
import { useCurrentUser } from '@/components/common/withUser';
import { commentGetPageUrlFromIds } from '@/lib/collections/comments/helpers';
import { TagCommentType } from '@/lib/collections/comments/types';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { tagGetHistoryUrl } from '@/lib/collections/tags/helpers';
import { Link } from '@/lib/reactRouterWrapper';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { truncate } from '@/lib/editor/ellipsize';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import LWTooltip from '@/components/common/LWTooltip';
import ReactionIcon from '@/components/votes/ReactionIcon';
import { Card } from '@/components/widgets/Paper';
import UsersName from '../UsersName';
import { getKarmaNotificationTimingChoices } from '../KarmaChangeNotifierSettings';
import { NewReactions } from './NewReactions';
import { ColoredNumber } from './ColoredNumber';

const KarmaChangePostBodiesQuery = gql(`
  query KarmaChangePostBodies($selector: PostSelector, $limit: Int) {
    posts(selector: $selector, limit: $limit, enableTotal: false) {
      results {
        _id
        contentsExcerpt {
          _id
          htmlHighlight
        }
      }
    }
  }
`);

const KarmaChangeCommentBodiesQuery = gql(`
  query KarmaChangeCommentBodies($selector: CommentSelector, $limit: Int) {
    comments(selector: $selector, limit: $limit, enableTotal: false) {
      results {
        _id
        contents {
          _id
          html
        }
      }
    }
  }
`);

const KarmaChangesDisplay = ({ karmaChanges, handleClose }: {
  karmaChanges: KarmaChanges;
  handleClose: (ev: React.MouseEvent) => any;
}) => {
  const { forumType } = useForumType();
  const { posts, comments, tagRevisions, updateFrequency } = karmaChanges;
  const noKarmaChanges = !(
    (posts && (posts.length > 0))
    || (comments && (comments.length > 0))
    || (tagRevisions && (tagRevisions.length > 0))
  );

  const karmaNotificationTimingChoices = getKarmaNotificationTimingChoices(forumType);

  const postIds = (posts ?? []).map(p => p.postId);
  const { data: postBodiesData } = useQuery(KarmaChangePostBodiesQuery, {
    variables: {
      selector: { default: { exactPostIds: postIds } },
      limit: postIds.length,
    },
    skip: postIds.length === 0,
  });

  const postHighlightById = new Map<string, string>();
  for (const p of postBodiesData?.posts?.results ?? []) {
    if (p.contentsExcerpt?.htmlHighlight) {
      postHighlightById.set(p._id, p.contentsExcerpt.htmlHighlight);
    }
  }

  const commentIds = (comments ?? []).map(c => c._id);
  const { data: commentBodiesData } = useQuery(KarmaChangeCommentBodiesQuery, {
    variables: {
      selector: { default: { commentIds } },
      limit: commentIds.length,
    },
    skip: commentIds.length === 0,
  });

  const commentHtmlById = new Map<string, string>();
  for (const c of commentBodiesData?.comments?.results ?? []) {
    if (c.contents?.html) {
      commentHtmlById.set(c._id, c.contents.html);
    }
  }

  return (
    <Typography variant="body2">
      {noKarmaChanges
        ? <span className="block px-4 pt-4 pb-2">{karmaNotificationTimingChoices[updateFrequency].emptyText}</span>
        : <div>
            <span className="block px-4 pt-4 pb-2">{karmaNotificationTimingChoices[updateFrequency].infoText}</span>
            <div>
              {karmaChanges.posts?.map((postChange) => (
                <KarmaChangePost
                  key={postChange._id}
                  postChange={postChange}
                  bodyHtml={postHighlightById.get(postChange.postId) ?? null}
                />
              ))}
              {karmaChanges.comments?.map((commentChange) => (
                <KarmaChangeComment
                  key={commentChange._id}
                  commentChange={commentChange}
                  bodyHtml={commentHtmlById.get(commentChange._id) ?? null}
                />
              ))}
              {karmaChanges.tagRevisions?.map((tagChange) => <KarmaChangeTagRevision tagChange={tagChange} key={tagChange._id}/>)}
            </div>
          </div>
      }
      <Link to={`/account`} onClick={handleClose}>
        <span className="block px-4 pt-2 pb-4 text-right text-grey-600 hover:text-grey-500">Change Settings</span>
      </Link>
    </Typography>
  );
};

function KarmaChangePost({ postChange, bodyHtml }: {
  postChange: PostKarmaChange;
  bodyHtml: string|null;
}) {
  return <KarmaChangeRow
    link={postGetPageUrl(postChange)}
    scoreChange={postChange.scoreChange}
    addedReacts={postChange.addedReacts}
    description={postChange.title ?? ""}
    tooltipTitle={postChange.title ?? null}
    tooltipSubtitle={null}
    tooltipBodyHtml={bodyHtml}
    tooltipBodyContentType="postHighlight"
  />
}

function KarmaChangeComment({ commentChange, bodyHtml }: {
  commentChange: CommentKarmaChange;
  bodyHtml: string|null;
}) {
  return <KarmaChangeRow
    link={commentGetPageUrlFromIds({ postId: commentChange.postId, tagSlug: commentChange.tagSlug, tagCommentType: commentChange.tagCommentType as TagCommentType, commentId: commentChange._id })}
    scoreChange={commentChange.scoreChange}
    addedReacts={commentChange.addedReacts}
    description={commentChange.description ?? ""}
    tooltipTitle={null}
    tooltipSubtitle={commentChange.postTitle ?? null}
    tooltipBodyHtml={bodyHtml}
    tooltipBodyContentType="comment"
  />
}

function KarmaChangeTagRevision({ tagChange }: {
  tagChange: RevisionsKarmaChange;
}) {
  const currentUser = useCurrentUser();
  return <KarmaChangeRow
    link={`${tagGetHistoryUrl({ slug: tagChange.tagSlug ?? "" })}?user=${currentUser!.slug}`}
    scoreChange={tagChange.scoreChange}
    addedReacts={tagChange.addedReacts}
    description={tagChange.tagName ?? ""}
    tooltipTitle={tagChange.tagName ?? null}
    tooltipSubtitle={null}
    tooltipBodyHtml={null}
    tooltipBodyContentType={null}
  />
}

function RowTooltipContent({ title, subtitle, bodyHtml, bodyContentType, addedReacts }: {
  title: string|null;
  subtitle: string|null;
  bodyHtml: string|null;
  bodyContentType: 'postHighlight'|'comment'|null;
  addedReacts: ReactionChange[]|null|undefined;
}) {
  const hasHeader = !!(title || subtitle);
  const hasBody = !!(bodyHtml && bodyContentType);
  const hasReacts = !!(addedReacts && addedReacts.length);
  if (!hasHeader && !hasBody && !hasReacts) return null;

  const truncatedBodyHtml = hasBody ? truncate(bodyHtml, 100, "words") : null;

  return <Card className="relative w-[400px] [&_img]:max-h-[200px]">
    {hasHeader && <div className="px-3 pt-3 pb-0">
      {title && <div className="-mb-1.5 font-serif text-[16.9px] leading-[1.7rem] text-normal">{title}</div>}
      {subtitle && <div className="ml-0.5 type-body2 text-[1.1rem] text-grey-600">{subtitle}</div>}
    </div>}
    {truncatedBodyHtml && bodyContentType && <div className="max-h-[450px] px-3 py-0">
      <ContentStyles
        contentType={bodyContentType}
        className={bodyContentType === "comment" ? "my-3 mr-1 wrap-anywhere [&_hr]:hidden [&_img]:hidden" : "mt-5 mr-1 mb-3 text-[1.1rem] wrap-anywhere [&_h1]:text-[1.2rem] [&_h2]:text-[1.2rem] [&_h3]:text-[1.1rem] [&_hr]:hidden [&_img]:hidden [&_li]:text-[1.1rem]"}
      >
        <ContentItemBody
          dangerouslySetInnerHTML={{ __html: truncatedBodyHtml }}
          description={title ?? subtitle ?? "karma change preview"}
        />
      </ContentStyles>
    </div>}
    {hasReacts && <div className={classNames("p-3", (hasHeader || hasBody) && "pt-0")}>
      {addedReacts?.map((r, i) => (
        <div className="mt-1.5 flex items-start gap-1 pt-1.5 first:mt-0 first:border-t-0 first:pt-0" key={`${r.userId ?? 'anon'}-${r.reactionType}-${r.quote ?? ''}-${i}`}>
          <span className="mt-0.5 flex-none">
            <ReactionIcon react={r.reactionType} />
          </span>
          <div className="min-w-0 flex-auto">
            <UsersName documentId={r.userId ?? undefined} />
            {r.quote && <div className="mt-0.5 line-clamp-3 pl-1.5 text-[0.9em] text-ellipsis text-primary">{r.quote}</div>}
          </div>
        </div>
      ))}
    </div>}
  </Card>;
}

function KarmaChangeRow({link, scoreChange, addedReacts, description, tooltipTitle, tooltipSubtitle, tooltipBodyHtml, tooltipBodyContentType}: {
  link: string;
  scoreChange: number;
  addedReacts: ReactionChange[]|null|undefined;
  description: string;
  tooltipTitle: string|null;
  tooltipSubtitle: string|null;
  tooltipBodyHtml: string|null;
  tooltipBodyContentType: 'postHighlight'|'comment'|null;
}) {
  const currentUser = useCurrentUser();
  const hideNegativeScoreChange = currentUser?.karmaChangeNotifierSettings?.showNegativeKarma === false;
  const showScoreChange = scoreChange>0 || (!hideNegativeScoreChange && scoreChange !== 0);

  const hasTooltip = !!(tooltipTitle || tooltipSubtitle || tooltipBodyHtml || addedReacts?.length);
  const row = <MenuItemLink
    className="h-5"
    to={link}
  >
    {showScoreChange && <span className="inline-block min-w-5 text-right">
      <ColoredNumber n={scoreChange} />
    </span>}
    <NewReactions reactionChanges={addedReacts} />
    <div className="ml-[5px] inline-block max-w-[250px] truncate">
      {description}
    </div>
  </MenuItemLink>;

  if (!hasTooltip) return row;

  return <LWTooltip
    title={<RowTooltipContent
      title={tooltipTitle}
      subtitle={tooltipSubtitle}
      bodyHtml={tooltipBodyHtml}
      bodyContentType={tooltipBodyContentType}
      addedReacts={addedReacts}
    />}
    placement="left-start"
    inlineBlock={false}
    As="div"
    clickable
    tooltip={false}
    hideOnTouchScreens
  >
    {row}
  </LWTooltip>
}

export default KarmaChangesDisplay;
