import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import classNames from 'classnames';
import { useItemsRead } from '../hooks/useRecordPostView';
import LWTooltip from "../common/LWTooltip";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import LoginToTrack from "./LoginToTrack";
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from "@/lib/generated/gql-codegen";

const GET_BOOK_WORD_COUNT = gql(`
  query GetBookWordCount($bookId: String!) {
    getBookWordCount(bookId: $bookId)
  }
`);

export const POST_PROGRESS_BOX_CLASSES = "mt-0.5 mr-px size-3 rounded-[2px] border-grey-alpha/20";

const WORDS_PER_MINUTE = 300;
const WORDS_PER_HOUR = WORDS_PER_MINUTE * 60;
const WORDS_PER_PAGE = 500;

const BooksProgressBar = ({book}: {
  book: BookPageFragment,
}) => {
  const { postsRead: clientPostsRead } = useItemsRead();

  const preloadedBookPosts = book.sequences.flatMap(sequence => sequence.chapters.flatMap(chapter => chapter.posts));

  // We're going through a lot of effort to not fetch revisions during the initial query,
  // since that makes loading Collection pages horribly slow.  So we fetch the word count
  // with a custom query inside of a suspense boundary.
  const { data } = useQuery(GET_BOOK_WORD_COUNT, {
    variables: { bookId: book._id },
    fetchPolicy: 'cache-first',
  });

  const totalWordCount = data?.getBookWordCount ?? 0;

  // Check whether the post is marked as read either on the server or in the client-side context
  const readPosts = preloadedBookPosts.filter(post => post.isRead || clientPostsRead[post._id]);
  const totalPosts = preloadedBookPosts.length;

  const postsReadText = `${readPosts.length} / ${totalPosts} posts read`;
  const readTime = totalWordCount > WORDS_PER_HOUR ? `${(totalWordCount/WORDS_PER_HOUR).toFixed(1)} hour` : `${Math.round(totalWordCount/WORDS_PER_MINUTE)} min`
  const postsReadTooltip = <div>
    <div>{totalWordCount.toLocaleString()} words, {Math.round(totalWordCount / WORDS_PER_PAGE)} pages</div>
    <div>Approximately {readTime} read</div>
  </div>

  if (book.hideProgressBar) return null

  return <div key={book._id} className="mb-4">
    <div className="flex flex-wrap">
      {preloadedBookPosts.map(post => (
        <PostsTooltip
          postId={post._id}
          preload="on-screen"
          key={post._id}
        >
          <Link to={postGetPageUrl(post)}>
            <div className={classNames(
              POST_PROGRESS_BOX_CLASSES,
              (post.isRead || clientPostsRead[post._id]) ? "border-none bg-primary-light opacity-60" : "border",
            )} />
          </Link>
        </PostsTooltip>
      ))}
    </div>
    <div className="mt-3 text-[1rem] text-grey-500 type-content-numerals">
      <LWTooltip title={postsReadTooltip}>{postsReadText}</LWTooltip>
      <LoginToTrack className="ml-3 text-[1rem] text-primary-main">
        log in to track progress
      </LoginToTrack>
    </div>
  </div>;
};

export default BooksProgressBar


