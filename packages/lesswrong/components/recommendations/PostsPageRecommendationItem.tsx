import React, { FC, PropsWithChildren } from "react";
import { SoftUpArrowIcon } from "../icons/softUpArrowIcon";
import { InteractionWrapper, useClickableCell } from "../common/useClickableCell";
import { postGetPageUrl } from "../../lib/collections/posts/helpers";
import { Link } from "../../lib/reactRouterWrapper";
import { useRecommendationAnalytics } from "./useRecommendationsAnalytics";
import classNames from "classnames";
import PostsItemTooltipWrapper from "../posts/PostsItemTooltipWrapper";
import KarmaDisplay from "../common/KarmaDisplay";
import PostsTitle from "../posts/PostsTitle";
import UsersName from "../users/UsersName";
import LWTooltip from "../common/LWTooltip";
import PostActionsButton from "../dropdowns/posts/PostActionsButton";

const PostsPageRecommendationItem = ({post, disableAnalytics, className}: {
  post: PostsListWithVotesAndSequence,
  // This prop is not used, but is required to be compatible with RecommendationsList
  translucentBackground?: boolean,
  disableAnalytics?: boolean,
  className?: string,
}) => {
  const postLink = postGetPageUrl(post, post.canonicalSequence?._id);
  const {onClick: onClickCell} = useClickableCell({href: postLink});
  const {ref, onClick} = useRecommendationAnalytics(
    post._id,
    onClickCell,
    disableAnalytics,
  );
  // FIXME: Unstable component will lose state on rerender
  // eslint-disable-next-line react/no-unstable-nested-components
  const TitleWrapper: FC<PropsWithChildren<{}>> = ({children}) => (
    <PostsItemTooltipWrapper post={post} As="span">
      <Link to={postLink}>{children}</Link>
    </PostsItemTooltipWrapper>
  );

  return (
    <div
      onClick={onClick}
      ref={ref}
      className={classNames(
        "relative flex cursor-pointer items-baseline gap-2.5 px-0 py-2.5 font-sans text-[13px] font-medium text-grey-600 hover:bg-grey-100",
        className,
      )}
    >
      <div className="flex **:first:w-6 **:first:text-right">
        <div>
          <KarmaDisplay document={post} />
        </div>
        <div className="-translate-y-0.5 text-grey-400">
          <SoftUpArrowIcon />
        </div>
      </div>
      <div className="flex grow items-baseline truncate max-sm:flex-col max-sm:[white-space:unset]">
        <PostsTitle
          post={post}
          Wrapper={TitleWrapper}
          isLink={false}
          curatedIconLeft
          className="grow font-semibold text-grey-1000"
        />
        <div className="text-right whitespace-nowrap max-sm:mt-1">
          <InteractionWrapper className="hover:opacity-100">
            <UsersName user={post.user} />
            {!!post.coauthors?.length &&
              <LWTooltip
                title={
                  <div>
                    {post.coauthors.map((coauthor, i) =>
                      <div key={i}>
                        <UsersName user={coauthor} />
                      </div>
                    )}
                  </div>
                }
              >
                <span className="ml-[3px]">+{post.coauthors.length} more</span>
              </LWTooltip>
            }
          </InteractionWrapper>
        </div>
      </div>
      <div>
        <InteractionWrapper>
          <PostActionsButton post={post} vertical autoPlace />
        </InteractionWrapper>
      </div>
    </div>
  );
}

export default PostsPageRecommendationItem;


