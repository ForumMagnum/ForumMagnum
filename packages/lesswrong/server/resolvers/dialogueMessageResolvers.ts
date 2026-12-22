import gql from "graphql-tag";
import { getCollectionAccessFilter } from "../permissions/accessFilters";
import { getPostContents } from "../posts/utils";
import { cheerioParse } from "../utils/htmlUtil";

const extractLatestDialogueMessages = async (dialogueHtml: string, numMessages: number): Promise<string[]> => {
  if (numMessages <= 0) return Promise.resolve([])
  const $ = cheerioParse(dialogueHtml);
  const messages = $('.dialogue-message');
  return messages.toArray().slice(-numMessages).map(message => $(message).toString());
};

export const dialogueMessageGqlTypeDefs = gql`
  extend type Query {
    latestDialogueMessages(dialogueId: String!, numMessages: Int!): [String!]
  }
`

export const dialogueMessageGqlQueries = {
  async latestDialogueMessages (_: void, { dialogueId, numMessages }: { dialogueId: string, numMessages: number }, context: ResolverContext): Promise<string[]> {
    const dialogue = await context.loaders.Posts.load(dialogueId);
    if (!dialogue?.collabEditorDialogue) return []

    const checkPostAccess = getCollectionAccessFilter("Posts");
    if (!(await checkPostAccess(context.currentUser, dialogue, context))) return []

    const contents = await getPostContents(dialogue, {}, context);
    return await extractLatestDialogueMessages(contents?.html ?? "", numMessages);
  }
}
