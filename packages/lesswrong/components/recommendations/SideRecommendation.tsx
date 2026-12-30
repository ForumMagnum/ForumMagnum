import React, { MouseEvent, useCallback } from "react";
import { useRecommendationAnalytics } from "./useRecommendationsAnalytics";
import { postGetPageUrl } from "../../lib/collections/posts/helpers";
import { useClickableCell } from "../common/useClickableCell";
import { Link } from "../../lib/reactRouterWrapper";
import ForumIcon from "../common/ForumIcon";
import KarmaDisplay from "../common/KarmaDisplay";
import PostsItemTooltipWrapper from "../posts/PostsItemTooltipWrapper";

const SideRecommendation = ({post}: {
  post: PostsListWithVotesAndSequence,
}) => {
  const href = postGetPageUrl(post);
  const {onClick: onClickCell} = useClickableCell({href});
  const {ref, onClick: onClickLink} = useRecommendationAnalytics(post._id);
  const onClick = useCallback((e: MouseEvent<HTMLDivElement>) => {
    onClickLink(e);
    onClickCell(e);
  }, [onClickCell, onClickLink]);
  return (
    <div
      className="mb-1 flex cursor-pointer items-center bg-transparent py-2 pr-2 pl-0 font-sans text-[14px] leading-[160%] font-medium hover:bg-grey-100 [&_a]:text-grey-1000 [&_a]:hover:opacity-100"
      onClick={onClick}
      ref={ref}
    >
      <div className="-ml-1.5 flex w-[50px] min-w-[50px] flex-col items-center text-grey-600">
        <div className="mx-0 -mt-1.5 mb-0.5 h-4 text-grey-400 [&_svg]:w-2.5">
          <ForumIcon icon="SoftUpArrow" />
        </div>
        <KarmaDisplay document={post} />
      </div>
      <PostsItemTooltipWrapper post={post}>
        <Link to={href} onClick={(e) => e.preventDefault()}>
          {post.title}
        </Link>
      </PostsItemTooltipWrapper>
    </div>
  );
}

export default SideRecommendation;


