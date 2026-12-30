import classNames from 'classnames';
import { registerComponent } from '../../lib/vulcan-lib/components';
import React, { useState } from 'react';
import withErrorBoundary from '../common/withErrorBoundary'
import { userCanDo } from '../../lib/vulcan-users/permissions';
import { truncate } from '../../lib/editor/ellipsize';
import { usePublishedPosts } from '../hooks/usePublishedPosts';
import MetaInfo from "../common/MetaInfo";
import SunshineNewUserPostsList from "./SunshineNewUserPostsList";
import SunshineNewUserCommentsList from "./SunshineNewUserCommentsList";
import ContentSummaryRows from "./ModeratorUserInfo/ContentSummaryRows";
import LWTooltip from "../common/LWTooltip";
import UserAutoRateLimitsDisplay from "./ModeratorUserInfo/UserAutoRateLimitsDisplay";
import { Typography } from "../common/Typography";
import SunshineSendMessageWithDefaults from "./SunshineSendMessageWithDefaults";
import UserReviewStatus from "./ModeratorUserInfo/UserReviewStatus";
import ModeratorMessageCount from "./ModeratorMessageCount";
import UserReviewMetadata from "./ModeratorUserInfo/UserReviewMetadata";
import ModeratorActions from "./ModeratorActions";
import NewUserDMSummary from "./ModeratorUserInfo/NewUserDMSummary";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const CONTENT_LIMIT = 20
const DEFAULT_BIO_WORDCOUNT = 250
const MAX_BIO_WORDCOUNT = 10000

function formatMailgunValidationSummary(validation: SunshineUsersList["mailgunValidation"]): string {
  if (!validation) return "not validated";

  // If there was an error calling the API, show that
  if (validation.status === "error") {
    return `error: ${validation.error ?? "unknown"}`;
  }

  const parts: string[] = [];

  // Primary info: valid/invalid
  if (typeof validation.isValid === "boolean") {
    parts.push(validation.isValid ? "valid" : "invalid");
  }

  // Risk level
  if (validation.risk) {
    parts.push(`${validation.risk} risk`);
  }

  // Reason for risk/invalidity
  if (validation.reason) {
    parts.push(validation.reason);
  }

  // Suggestion for typos
  if (validation.didYouMean) {
    parts.push(`did you mean: ${validation.didYouMean}`);
  }

  // Flags
  if (validation.isDisposableAddress) parts.push("disposable");
  if (validation.isRoleAddress) parts.push("role address");

  // If we have no useful info, show status to help debug
  if (parts.length === 0) {
    if (validation.status) parts.push(validation.status);
    if (validation.httpStatus) parts.push(`http=${validation.httpStatus}`);
  }

  return parts.join(" · ") || "validated";
}

const CommentsListWithParentMetadataMultiQuery = gql(`
  query multiCommentSunshineNewUsersInfoQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

const SunshineNewUsersInfo = ({user, refetch, currentUser}: {
  user: SunshineUsersList,
  refetch: () => void,
  currentUser: UsersCurrent
}) => {
  const [bioWordcount, setBioWordcount] = useState<number>(DEFAULT_BIO_WORDCOUNT)

  const { posts = [], loading: postsLoading } = usePublishedPosts(user._id, CONTENT_LIMIT);

  const { data, loading: commentsLoading } = useQuery(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector: { sunshineNewUsersComments: { userId: user._id } },
      limit: CONTENT_LIMIT,
      enableTotal: false,
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const comments = data?.comments?.results ?? [];
  if (!userCanDo(currentUser, "posts.moderate.all")) return null
  const bioHtml = truncate(user.htmlBio, bioWordcount, "words")
  // mailgunValidation is only returned by the server for admins
  const mailgunValidationSummary = user.mailgunValidation
    ? formatMailgunValidationSummary(user.mailgunValidation)
    : null;

  return (
      <div className="bg-grey-50">
        <Typography variant="body2">
          <MetaInfo>
            <UserReviewMetadata user={user}/>
            <UserAutoRateLimitsDisplay user={user} showKarmaMeta/>
            <div className="[&>*+*]:mt-2">
              <div className="flex items-start justify-between">
                <UserReviewStatus user={user}/>
                <div className="flex items-center justify-between">
                  <ModeratorMessageCount userId={user._id} />
                  <SunshineSendMessageWithDefaults user={user}/>
                </div>
              </div>              
              <div dangerouslySetInnerHTML={{__html: bioHtml}} className="wrap-anywhere [&_a]:text-primary-main" onClick={() => setBioWordcount(MAX_BIO_WORDCOUNT)}/>
              {mailgunValidationSummary && <div>Mailgun: {mailgunValidationSummary}</div>}
              {user.website && <div>Website: <a href={`https://${user.website}`} target="_blank" rel="noopener noreferrer" className="text-primary-main">{user.website}</a></div>}
            </div>
            <ModeratorActions user={user} currentUser={currentUser} comments={comments} posts={posts} refetch={refetch}/>
            <hr className={classNames("h-0 border-t-0 border-b", safeForDarkMode("border-b-[#ccc]"))}/>
            <div className="my-3">
              <span>Votes: </span>
              <LWTooltip title="Big Upvotes">
                <span className="mr-2 rounded-[50%] px-1.5 py-[3px] font-semibold text-primary-dark">
                  { user.bigUpvoteCount || 0 }
                </span>
              </LWTooltip>
              <LWTooltip title="Upvotes">
                <span className="mr-2 rounded-[50%] px-1.5 py-[3px] text-primary-dark opacity-75">
                  { user.smallUpvoteCount || 0 }
                </span>
              </LWTooltip>
              <LWTooltip title="Downvotes">
                <span className="mr-2 rounded-[50%] px-1.5 py-[3px] text-error-dark opacity-75">
                  { user.smallDownvoteCount || 0 }
                </span>
              </LWTooltip>
              <LWTooltip title="Big Downvotes">
                <span className="mr-2 rounded-[50%] px-1.5 py-[3px] font-semibold text-error-dark">
                  { user.bigDownvoteCount || 0 }
                </span>
              </LWTooltip>
            </div>
            <ContentSummaryRows user={user} posts={posts} comments={comments} loading={postsLoading || commentsLoading}/>
            <NewUserDMSummary user={user} />
            <SunshineNewUserPostsList posts={posts} user={user}/>
            <SunshineNewUserCommentsList comments={comments} user={user}/>
          </MetaInfo>
        </Typography>
      </div>
  )
}

export default registerComponent('SunshineNewUsersInfo', SunshineNewUsersInfo, {
  hocs: [
    withErrorBoundary,
  ]
});
