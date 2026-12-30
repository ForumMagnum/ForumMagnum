import React from "react";
import { Link } from "../../lib/reactRouterWrapper";
import CommentOutlinedIcon from "@/lib/vendor/@material-ui/icons/src/ModeCommentOutlined";
import { useHover } from "../common/withHover";
import { tagGetDiscussionUrl } from "../../lib/collections/tags/helpers";
import classNames from "classnames";
import TagDiscussion from "./TagDiscussion";
import PopperCard from "../common/PopperCard";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const CommentsListMultiQuery = gql(`
  query multiCommentTagDiscussionButtonQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsList
      }
      totalCount
    }
  }
`);

const TagDiscussionButton = ({tag, text = "Discussion", hideLabel = false, hideParens = false, hideLabelOnMobile = false}: {
  tag: TagFragment | TagBasicInfo | TagCreationHistoryFragment,
  text?: string,
  hideLabel?: boolean,
  hideParens?: boolean,
  hideLabelOnMobile?: boolean,
}) => {
  const { hover, anchorEl, eventHandlers } = useHover()
  const { data, loading } = useQuery(CommentsListMultiQuery, {
    variables: {
      selector: { tagDiscussionComments: { tagId: tag._id } },
      limit: 0,
      enableTotal: true,
    },
    notifyOnNetworkStatusChange: true,
    ssr: false,
  });
  const totalCount = data?.comments?.totalCount;

  const labelClass = hideLabel ? "hidden" : "mr-0.5";
  // optimized for tag page
  const labelOnMobileClass = hideLabelOnMobile ? "mr-0.5 max-md:hidden" : "mr-0.5";

  // The count appears too low when there's no label
  const discussionCountClass = hideLabel ? "-mt-0.5 self-start" : "max-md:-mt-0.5 max-md:self-start";

  // We want to avoid a flickering popper appearing and disappearing if the user hovers over the button when we already know there aren't any comments.
  const showDiscussionPopper = hover && (loading || (totalCount ?? 0) > 0);
  
  return <Link
    className="ml-auto flex items-center type-body2 text-grey-700 type-content-numerals"
    to={tagGetDiscussionUrl(tag)}
    {...eventHandlers}
  >
    <CommentOutlinedIcon className="mr-1 size-5 cursor-pointer text-grey-700" />
    <span className={classNames(labelClass, labelOnMobileClass)}>{text}</span>
    {!loading && <span className={discussionCountClass}>{hideParens ? (totalCount ?? 0) : `(${totalCount ?? 0})`}</span>}
    <PopperCard open={showDiscussionPopper} anchorEl={anchorEl} placement="bottom-start" >
      <TagDiscussion tag={tag}/>
    </PopperCard>
  </Link>
}

export default TagDiscussionButton


