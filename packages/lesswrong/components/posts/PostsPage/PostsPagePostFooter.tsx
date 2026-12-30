import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { registerComponent } from '../../../lib/vulcan-lib/components';
import { AnalyticsContext } from "../../../lib/analyticsEvents";
import { getVotingSystemByName } from '../../../lib/voting/getVotingSystem';
import { isFriendlyUI } from '../../../themes/forumTheme';
import classNames from 'classnames';
import PostsVote from "../../votes/PostsVote";
import BookmarkButton from "../BookmarkButton";
import SharePostButton from "../SharePostButton";
import PostActionsButton from "../../dropdowns/posts/PostActionsButton";
import BottomNavigation from "../../sequences/BottomNavigation";
import PingbacksList from "../PingbacksList";
import FooterTagList from "../../tagging/FooterTagList";
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { postBottomSecondaryVotingComponents } from '@/lib/voting/votingSystemComponents';
import type { VotingSystemName } from '@/lib/voting/votingSystemNames';

const PostsPagePostFooter = ({post, sequenceId}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsListWithVotes,
  sequenceId: string|null,
}) => {
  const { isLW } = useForumType();
  const votingSystemName = (post.votingSystem || "default") as VotingSystemName;
  const votingSystem = getVotingSystemByName(votingSystemName);
  const wordCount = post.contentsExcerpt?.wordCount || 0
  const PostBottomSecondaryVotingComponent = postBottomSecondaryVotingComponents[votingSystemName]?.() ?? null;

  return <>
    {!post.shortform && !post.isEvent &&
      <SuspenseWrapper name="FooterTagList">
        <AnalyticsContext pageSectionContext="tagFooter">
          <div className="mt-4 mb-[66px] sm:hidden">
            <FooterTagList post={post}/>
          </div>
        </AnalyticsContext>
      </SuspenseWrapper>
    }
    {!post.shortform && isLW &&
      <>
        <div className="flex items-center gap-x-5 text-[1.4em]">
          <div className="relative mx-auto mt-[66px] mb-[70px] inline-block text-center text-[42px] print:hidden">
            <AnalyticsContext pageSectionContext="lowerVoteButton">
              <PostsVote post={post} useHorizontalLayout={isFriendlyUI()} isFooter />
            </AnalyticsContext>
          </div>
          {isFriendlyUI() && <div className="flex flex-none gap-x-5 text-grey-600">
            <BookmarkButton documentId={post._id} collectionName="Posts" initial={post.isBookmarked} className="-mb-[5px] h-[22px] text-grey-600 hover:opacity-50" placement='bottom-start' />
            <SharePostButton post={post} />
            <span className={classNames(
              "hover:opacity-50",
              // this is needed for the EAF version of the icon
              "[&_svg]:text-inherit",
            )}>
              <AnalyticsContext pageElementContext="tripleDotMenu">
                <PostActionsButton post={post} includeBookmark={!isFriendlyUI()} />
              </AnalyticsContext>
            </span>
          </div>}
        </div>
        {PostBottomSecondaryVotingComponent &&
          <PostBottomSecondaryVotingComponent
            document={post}
            votingSystem={votingSystem}
            isFooter
          />
        }
      </>
    }
    {sequenceId && <div className="m-auto w-[640px] max-md:w-full max-md:max-w-[720px]">
      {('sequence' in post) && <AnalyticsContext pageSectionContext="bottomSequenceNavigation">
        <BottomNavigation post={post}/>
      </AnalyticsContext>}
    </div>}

    <SuspenseWrapper name="pingbacks">
      <AnalyticsContext pageSectionContext="pingbacks">
        <PingbacksList postId={post._id}/>
      </AnalyticsContext>
    </SuspenseWrapper>
  </>
}

export default registerComponent("PostsPagePostFooter", PostsPagePostFooter, {
  areEqual: "auto",
});
