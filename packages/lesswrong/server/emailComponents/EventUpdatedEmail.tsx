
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

const HEADING_LINK_CLASSES = "text-primary-main no-underline";
const LABEL_CLASSES = "mb-[3px] text-[14px] text-dim";
const DATA_CLASSES = "text-[18px]";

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
    
  return <div className="mb-10">
    <div className="mb-10 font-[family-name:Arial,sans-serif] text-normal">
      <h1 className="mb-0 text-[28px] font-normal">
        <a href={link} className={HEADING_LINK_CLASSES}>{post.title}</a> has been updated
      </h1>
      {post.group && <p className="mt-3 text-[14px] italic">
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
