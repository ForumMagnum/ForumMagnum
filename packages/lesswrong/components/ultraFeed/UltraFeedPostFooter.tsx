import React from 'react';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { useCurrentUser } from '../common/withUser';
import PostsVote from "../votes/PostsVote";
import PingbacksList from "../posts/PingbacksList";
import FooterTagList from "../tagging/FooterTagList";

const UltraFeedPostFooter = ({post}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsListWithVotes,
}) => {
  const currentUser = useCurrentUser();

  return <>
    {!post.shortform && !post.isEvent &&
      <AnalyticsContext pageSectionContext="tagFooter">
        <div className="mt-4 mb-10">
          <FooterTagList post={post}/>
        </div>
      </AnalyticsContext>
    }
    {!post.shortform &&
      <>
        <div className="my-[30px] flex items-center justify-center text-[1.4em]">
          <div className="relative inline-block text-center text-[42px] [&_.PostsVoteDefault-voteBlock]:flex [&_.PostsVoteDefault-voteBlock]:items-center [&_.PostsVoteDefault-voteScore]:font-sans">
            <AnalyticsContext pageSectionContext="lowerVoteButton">
              <PostsVote post={post} useHorizontalLayout={true} isFooter />
            </AnalyticsContext>
          </div>
        </div>
      </>
    }
    <AnalyticsContext pageSectionContext="pingbacks">
      <PingbacksList postId={post._id}/>
    </AnalyticsContext>
  </>
}

export default UltraFeedPostFooter;
