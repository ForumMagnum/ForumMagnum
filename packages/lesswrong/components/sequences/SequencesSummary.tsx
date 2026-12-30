import React, { FC, ReactNode } from 'react';
import { Card } from "@/components/widgets/Paper";
import { Link } from '../../lib/reactRouterWrapper';
import { getCollectionOrSequenceUrl } from '../../lib/collections/sequences/helpers';
import { isFriendlyUI } from '../../themes/forumTheme';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import classNames from 'classnames';
import UsersName from "../users/UsersName";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import KarmaDisplay from "../common/KarmaDisplay";
import MetaInfo from "../common/MetaInfo";
import { useRecordPostView } from "../hooks/useRecordPostView";
import ChapterTitle from "./ChapterTitle";
import Loading from "../vulcan-core/Loading";
import ContentStyles from "../common/ContentStyles";
import ContentItemTruncated from "../common/ContentItemTruncated";
import LWTooltip from "../common/LWTooltip";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const ChaptersFragmentMultiQuery = gql(`
  query multiChapterSequencesSummaryQuery($selector: ChapterSelector, $limit: Int, $enableTotal: Boolean) {
    chapters(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ChaptersFragment
      }
      totalCount
    }
  }
`);

const SequencePostLink = ({post, sequenceId}: {
  post: PostsListWithVotes,
  sequenceId: string,
}) => {
  const { isRead } = useRecordPostView(post);

  return <div className={classNames(
    "my-0.5 flex items-baseline type-body2 type-post",
    isRead ? "text-dim55" : "text-grey-900",
  )}>
    <MetaInfo className="mr-2 w-[30px] shrink-0 text-center">
      <KarmaDisplay document={post} placement="left" />
    </MetaInfo>
    <PostsTooltip post={post} postsList placement="left-start" inlineBlock={false} clickable>
      <Link to={postGetPageUrl(post, sequenceId)}>
        {post.title}
      </Link>
    </PostsTooltip>
  </div>;
}

const SequenceMeta: FC<{
  user?: UsersMinimumInfo,
  postCount: number,
  wordCountNode: ReactNode,
}> = ({user, postCount, wordCountNode}) => {
  return isFriendlyUI()
    ? (
      <div className="text-dim">
        <UsersName user={user} />
        {" · "}
        {postCount} post{postCount === 1 ? "" : "s"}
        {" · "}
        {wordCountNode}
      </div>
    )
    : (
      <div className="text-dim">
        by <UsersName user={user} />
      </div>
    );
}

const SequencePosts = ({sequence, chapters, maxPosts, totalPosts}: {
  sequence: SequenceSummaryFragment,
  chapters: ChaptersFragment[],
  maxPosts: number,
  totalPosts: number,
}) => {
  let postsRendered = 0;
  const nodes: ReactNode[] = [];
  for (let i = 0; i < chapters.length && postsRendered < maxPosts; i++) {
    const chapter = chapters[i];
    const posts = chapter.posts.slice(0, maxPosts - postsRendered);
    nodes.push(
      <div key={chapter._id} className="[&+&]:mt-2">
        {chapter.title && <ChapterTitle title={chapter.title}/>}
        {posts.map(post => (
          <SequencePostLink
            key={sequence._id + post._id}
            post={post}
            sequenceId={sequence._id}
          />
        ))}
      </div>
    );
  }
  if (maxPosts < totalPosts) {
    nodes.push(
      <div className="font-sans font-medium text-grey-600">
        +{totalPosts - maxPosts} more
      </div>
    );
  }
  return <>{nodes}</>;
}

const _SequenceSummaryFragment = gql(`
  fragment SequenceSummaryFragment on Sequence {
    _id title postsCount canonicalCollectionSlug
    user { ...UsersMinimumInfo }
    contents { htmlHighlight wordCount }
  }
`)

export const SequencesSummary = ({sequence, showAuthor=true, maxPosts, header}: {
  sequence: SequenceSummaryFragment|null,
  showAuthor?: boolean
  maxPosts?: number,
  /** Shown in place of the sequence's title and author. */
  header?: ReactNode,
}) => {
  const { data, loading: chaptersLoading } = useQuery(ChaptersFragmentMultiQuery, {
    variables: {
      selector: { SequenceChapters: { sequenceId: sequence?._id } },
      limit: 100,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const chapters = data?.chapters?.results;
  const posts = chapters?.flatMap(chapter => chapter.posts ?? []) ?? []
  const totalWordcount = posts.reduce((prev, curr) => prev + (curr?.contentsExcerpt?.wordCount || 0), 0)

  const wordCountNode = (
    <LWTooltip title={<div> ({totalWordcount.toLocaleString("en-US")} words)</div>}>
      <div className="mt-3 text-[1rem] text-grey-500 type-content-numerals">{Math.round(totalWordcount / 300)} min read</div>
    </LWTooltip>
  );

  if (typeof maxPosts !== "number") {
    maxPosts = posts.length;
  }

  return <Card className="w-[450px] p-4">
    {header ?? <>
      {sequence && <Link to={getCollectionOrSequenceUrl(sequence)}>
        <div className="type-body1 type-post type-small-caps">{sequence.title}</div>
      </Link>}
      {showAuthor && sequence?.user &&
        <SequenceMeta
          user={sequence?.user}
          postCount={sequence?.postsCount ?? 0}
          wordCountNode={wordCountNode}
        />
      }
    </>}
    {!isFriendlyUI() &&
      <ContentStyles contentType="postHighlight" className="py-2 text-body2">
        <ContentItemTruncated
          maxLengthWords={100}
          graceWords={20}
          rawWordCount={sequence?.contents?.wordCount || 0}
          expanded={false}
          getTruncatedSuffix={() => null}
          dangerouslySetInnerHTML={{__html: sequence?.contents?.htmlHighlight || ""}}
          description={`sequence ${sequence?._id}`}
        />
      </ContentStyles>
    }
    {/* show a loading spinner if either sequences hasn't loaded or chapters haven't loaded */}
    {(!sequence || (!chapters && chaptersLoading)) && <Loading/>}
    {sequence && chapters &&
      <SequencePosts
        sequence={sequence}
        chapters={chapters}
        maxPosts={maxPosts}
        totalPosts={posts.length}
      />
    }
    {!isFriendlyUI() && chapters && wordCountNode}
  </Card>;
}

export default SequencesSummary
