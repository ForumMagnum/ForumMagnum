import { getStoredOriginalContentsForRevision } from "@/lib/collections/revisions/helpers";
import { dataToMarkdown } from "./conversionUtils";

export async function getRevisionMarkdown(revision: DbRevision, context: ResolverContext) {
  const contents = await getStoredOriginalContentsForRevision(revision, context);
  return contents ? dataToMarkdown(contents.data, contents.type) : null;
}
