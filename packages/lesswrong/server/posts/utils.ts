import { cheerioParse } from "../utils/htmlUtil";
import { getLatestContentsRevision } from '../collections/revisions/helpers';
import { getNormalizedEditableResolver } from '@/lib/editor/make_editable';

/** Get a revision of a post's contents, or null if the context's user can't see it. */
export const getPostContents = getNormalizedEditableResolver<"Posts">("contents");

/** Get the HTML of a post's latest revision, without checking whether anyone is allowed to see it. */
export const getPostHTML = async (
  post: DbPost,
  context: ResolverContext,
): Promise<string> => {
  const revision = await getLatestContentsRevision(post, context);
  return revision?.html ?? "";
}

export async function getDefaultPostLocationFields(post: Pick<CreatePostDataInput, "isEvent" | "groupId" | "location">, context: ResolverContext) {
  const { Localgroups } = context;
  if (post.isEvent && post.groupId && !post.location) {
    const localgroup = await Localgroups.findOne(post.groupId)
    if (!localgroup) throw Error(`Can't find localgroup to get default post location fields for post: ${post}`)
    const { location, googleLocation, mongoLocation } = localgroup
    return { location, googleLocation, mongoLocation }
  }
  return {}
}

export const getDialogueResponseIds = async (
  post: DbPost,
  context: ResolverContext,
): Promise<string[]> => {
  const html = await getPostHTML(post, context);
  if (!html) return [];

  const $ = cheerioParse(html);
  
  const messageIds: string[] = [];
  $('.dialogue-message').each((idx, element) => {
    const messageId = $(element).attr('message-id');
    if (messageId) messageIds.push(messageId);
  });
  
  return messageIds;
}

export const getDialogueMessageTimestamps = async (
  post: DbPost,
  context: ResolverContext,
): Promise<Date[]> => {
  const html = await getPostHTML(post, context);
  if (!html) return [];
  const $ = cheerioParse(html);
    
  const timestamps: Date[] = [];
  $('.dialogue-message').each((idx, element) => {
    const timestampString = $(element).attr('submitted-date');
    if (timestampString) timestamps.push(new Date(timestampString));
  }); 
  
  return timestamps
}
