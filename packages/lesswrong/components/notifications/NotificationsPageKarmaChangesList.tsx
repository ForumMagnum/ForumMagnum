import React from 'react';
import classNames from 'classnames';
import { useQuery } from '@/lib/crud/useQuery';
import { useCurrentUser } from '../common/withUser';
import Loading from '../vulcan-core/Loading';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { commentGetPageUrlFromIds } from '@/lib/collections/comments/helpers';
import { tagGetHistoryUrl } from '@/lib/collections/tags/helpers';
import { TagCommentType } from '@/lib/collections/comments/types';
import { ColoredNumber } from '../users/karmaChanges/ColoredNumber';
import { NewReactions } from '../users/karmaChanges/NewReactions';
import { UserKarmaChangesQuery } from '../users/karmaChanges/KarmaChangeNotifier';
import { useNavigate } from '@/lib/routeUtil';

const SECTION_HEADER_CLASSES = "border-b border-grey-alpha/10 px-4 pt-3 pb-1.5 text-[12px] font-semibold tracking-[0.05em] text-dim55 uppercase";
const EMPTY_CLASSES = "px-4 py-8 text-center text-[14px] text-dim55";

function KarmaChangeItemRow({link, scoreChange, addedReacts, description}: {
  link: string;
  scoreChange: number;
  addedReacts: ReadonlyArray<{reactionType: string; userId: string | null}> | null | undefined;
  description: string;
}) {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const hideNegativeScoreChange = currentUser?.karmaChangeNotifierSettings?.showNegativeKarma === false;
  const showScoreChange = scoreChange > 0 || (!hideNegativeScoreChange && scoreChange !== 0);

  return (
    <li className="relative">
      <a
        href={link}
        className="flex items-center border-b border-grey-alpha/10 py-2.5 pr-4 pl-0 text-inherit no-underline transition-[background-color] duration-80 hover:bg-grey-alpha/7"
        onClick={(ev) => {
          if (ev.button > 0 || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.metaKey) return;
          ev.preventDefault();
          navigate(link);
        }}
      >
        <span className="flex w-12 shrink-0 items-center justify-center type-body2 text-[14px] font-semibold">
          {showScoreChange && <ColoredNumber n={scoreChange} />}
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate type-body2 text-[14px] leading-5 text-normal">{description}</span>
          <span className="shrink-0">
            <NewReactions reactionChanges={addedReacts as Array<{reactionType: string; userId: string | null}>} />
          </span>
        </div>
      </a>
    </li>
  );
}

const NotificationsPageKarmaChangesList = () => {
  const currentUser = useCurrentUser();

  const { data, loading } = useQuery(UserKarmaChangesQuery, {
    variables: { documentId: currentUser?._id },
    skip: !currentUser,
  });

  const karmaChanges = data?.user?.result?.karmaChanges;

  if (loading) {
    return (
      <div className="flex justify-center px-4 py-8">
        <Loading />
      </div>
    );
  }

  if (!karmaChanges) {
    return <div className={classNames(EMPTY_CLASSES, "type-body2")}>No karma changes to show</div>;
  }

  const { posts, comments, tagRevisions } = karmaChanges;
  const hasAny = (posts?.length ?? 0) > 0 || (comments?.length ?? 0) > 0 || (tagRevisions?.length ?? 0) > 0;

  if (!hasAny) {
    return <div className={classNames(EMPTY_CLASSES, "type-body2")}>No karma changes in the current period</div>;
  }

  return (
    <ul className="m-0 list-none p-0">
      {posts && posts.length > 0 && (
        <>
          <li className={classNames(SECTION_HEADER_CLASSES, "type-body2")}>Posts</li>
          {posts.map((postChange) => (
            <KarmaChangeItemRow
              key={postChange._id}
              link={postGetPageUrl(postChange)}
              scoreChange={postChange.scoreChange}
              addedReacts={postChange.addedReacts}
              description={postChange.title ?? ''}
            />
          ))}
        </>
      )}
      {comments && comments.length > 0 && (
        <>
          <li className={classNames(SECTION_HEADER_CLASSES, "type-body2")}>Comments</li>
          {comments.map((commentChange) => (
            <KarmaChangeItemRow
              key={commentChange._id}
              link={commentGetPageUrlFromIds({
                postId: commentChange.postId ?? undefined,
                tagSlug: commentChange.tagSlug ?? undefined,
                tagCommentType: (commentChange.tagCommentType ?? undefined) as TagCommentType | undefined,
                commentId: commentChange._id,
              })}
              scoreChange={commentChange.scoreChange}
              addedReacts={commentChange.addedReacts}
              description={commentChange.description ?? ''}
            />
          ))}
        </>
      )}
      {tagRevisions && tagRevisions.length > 0 && (
        <>
          <li className={classNames(SECTION_HEADER_CLASSES, "type-body2")}>Tag Revisions</li>
          {tagRevisions.map((tagChange) => (
            <KarmaChangeItemRow
              key={tagChange._id}
              link={`${tagGetHistoryUrl({ slug: tagChange.tagSlug ?? '' })}?user=${currentUser!.slug}`}
              scoreChange={tagChange.scoreChange}
              addedReacts={tagChange.addedReacts}
              description={tagChange.tagName ?? ''}
            />
          ))}
        </>
      )}
    </ul>
  );
};

export default NotificationsPageKarmaChangesList;
