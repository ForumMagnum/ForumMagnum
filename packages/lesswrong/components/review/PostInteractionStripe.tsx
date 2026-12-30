import React from 'react';
import classNames from 'classnames';
import LWTooltip from "../common/LWTooltip";

const INTERACTION_CLASSES: Record<keyof typeof interactionLabels, string> = {
  bigUpvote: "bg-primary-dark",
  smallUpvote: "bg-primary-light",
  bigDownvote: "bg-error-dark",
  smallDownvote: "bg-error-light",
  readPost: "bg-grey-405",
  neutral: "bg-grey-405",
};

const votePrefix = `You previously gave this post `
const voteSuffix = <div><em>(This is different from a LessWrong Review vote)</em></div>

const readPostLabel = `You have read this post`

const interactionLabels = {
  'bigDownvote': <div>{votePrefix}a strong (karma) downvote{voteSuffix}</div>,
  'smallDownvote': <div>{votePrefix}a (karma) downvote{voteSuffix}</div>,
  'smallUpvote': <div>{votePrefix}a (karma) upvote{voteSuffix}</div>,
  'bigUpvote': <div>{votePrefix}a strong (karma) upvote{voteSuffix}</div>,
  'readPost': readPostLabel,
  'neutral': readPostLabel
}

const isInteractionKey = (value: string | null): value is keyof typeof interactionLabels => 
  !!value && value in interactionLabels;

export const PostInteractionStripe = ({post}: {
  post: PostsListWithVotes
}) => {
  const interaction = post.currentUserVote || (post.lastVisitedAt ? 'readPost' : null)

  if (!isInteractionKey(interaction)) return null

  return <LWTooltip title={interactionLabels[interaction]} placement="left" inlineBlock={false}>
    <div className={classNames("absolute top-0 left-0 h-full w-1.5", INTERACTION_CLASSES[interaction])}/>
  </LWTooltip>
}

export default PostInteractionStripe;


