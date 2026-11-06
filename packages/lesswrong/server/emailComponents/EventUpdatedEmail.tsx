
import React from 'react';
import { postGetAbsolutePageUrl } from '../../lib/collections/posts/helpers';
import { getSiteUrl } from "../../lib/vulcan-lib/utils";
import { EmailContextType } from "./emailContext";
import { gql } from "@/lib/generated/gql-codegen";
import PrettyEventDateTime from '@/components/events/modules/PrettyEventDateTime';
import { emailUseRecipientTimezone } from './useEmailRecipientTimezone';
import { emailUseQuery } from '../vulcan-lib/query';

const PostsBaseQuery = gql(`
  query EventUpdatedEmail($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsBase
      }
    }
  }
`);

const HEADING_LINK_CLASSES = "tw:text-primary-main tw:no-underline";
const LABEL_CLASSES = "tw:mb-[3px] tw:text-[14px] tw:text-dim";
const DATA_CLASSES = "tw:text-[18px]";

export const EventUpdatedEmail = async({postId, emailContext}: {
  postId: string,
  emailContext: EmailContextType
}) => {
  const now = new Date();
  const { data } = await emailUseQuery(PostsBaseQuery, {
    variables: { documentId: postId },
    emailContext
  });
  const post = data?.post?.result;
  const { timezone, timezoneIsKnown } = emailUseRecipientTimezone(emailContext)
  
  if (!post) return null;
  
  const link = postGetAbsolutePageUrl(post, emailContext.resolverContext.forumType);
  
  // event location - for online events, attempt to show the meeting link
  let eventLocation: string|React.JSX.Element = post.location ?? ""
  if (post.onlineEvent) {
    eventLocation = post.joinEventLink ? <a
      href={post.joinEventLink}
      target="_blank" rel="noopener noreferrer">
        {post.joinEventLink}
    </a> : "Online event"
  }
    
  return <div className="tw:mb-10">
    <div className="tw:mb-10 tw:font-[family-name:Arial,sans-serif] tw:text-normal">
      <h1 className="tw:mb-0 tw:text-[28px] tw:font-normal">
        <a href={link} className={HEADING_LINK_CLASSES}>{post.title}</a> has been updated
      </h1>
      {post.group && <p className="tw:mt-3 tw:text-[14px] tw:italic">
        Posted in <a href={`${getSiteUrl(emailContext.resolverContext.forumType).slice(0,-1)}/groups/${post.group._id}`} className={HEADING_LINK_CLASSES}>{post.group.name}</a>
      </p>}
    </div>
    <p>
      <div className={LABEL_CLASSES}>Date and Time</div>
      <div className={DATA_CLASSES}>
        <PrettyEventDateTime now={now} post={post} timezone={timezoneIsKnown ? timezone : undefined} />
      </div>
    </p>
    <p>
      <div className={LABEL_CLASSES}>Location</div>
      <div className={DATA_CLASSES}>{eventLocation}</div>
    </p>
  </div>
}
