import Chapters from "@/server/collections/chapters/collection";
import { postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { isAnyTest } from "@/lib/executionEnvironment";
import { SearchIndexCollectionName } from "../../../lib/search/searchUtil";
import ElasticClient from "./ElasticClient";
import ElasticExporter from "./ElasticExporter";
import { isElasticEnabled } from "@/lib/instanceSettings";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";

export async function elasticSyncDocument(
  collectionName: SearchIndexCollectionName,
  documentId: string,
) {
  if (!isElasticEnabled()) {
    return;
  }
  try {
    const client = new ElasticClient();
    const exporter = new ElasticExporter(client);
    await exporter.updateDocument(collectionName, documentId);
  } catch (e) {
    // This is extremely noisy and unhelpful in integration test logs
    if (!isAnyTest) {
      // eslint-disable-next-line no-console
      console.error(`[${collectionName}] Failed to index Elasticsearch document:`, e);
    }
  }
}

export async function elasticSyncCommentsOnPostVisibilityChange(newPost: DbPost, oldPost: DbPost) {
  if (!isElasticEnabled()) {
    return;
  }
  const context = createAnonymousContext();
  const [wasVisible, isVisible] = await Promise.all([
    postIsPubliclyVisible(oldPost, context),
    postIsPubliclyVisible(newPost, context),
  ]);
  if (wasVisible === isVisible) {
    return;
  }
  await new ElasticExporter(new ElasticClient()).updateCommentsOnPost(newPost._id);
}

export async function elasticSyncPostAndItsSequences(postId: string) {
  await elasticSyncDocument("Posts", postId);
  const chapters = await Chapters.find({postIds: postId}, {}, {sequenceId: 1}).fetch();
  for (const sequenceId of new Set(filterNonnull(chapters.map(chapter => chapter.sequenceId)))) {
    await elasticSyncDocument("Sequences", sequenceId);
  }
}
