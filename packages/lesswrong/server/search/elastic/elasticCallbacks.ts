import Chapters from "@/server/collections/chapters/collection";
import Comments from "@/server/collections/comments/collection";
import { isAnyTest } from "@/lib/executionEnvironment";
import { SearchIndexCollectionName } from "../../../lib/search/searchUtil";
import ElasticClient from "./ElasticClient";
import ElasticExporter from "./ElasticExporter";
import { isElasticEnabled } from "@/lib/instanceSettings";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { executePromiseQueue } from "@/lib/utils/asyncUtils";

const commentSyncConcurrency = 10;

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

export async function elasticSyncPostAndItsSequences(postId: string) {
  await elasticSyncDocument("Posts", postId);
  const chapters = await Chapters.find({postIds: postId}, {}, {sequenceId: 1}).fetch();
  for (const sequenceId of new Set(filterNonnull(chapters.map(chapter => chapter.sequenceId)))) {
    await elasticSyncDocument("Sequences", sequenceId);
  }
}

export async function elasticSyncPostComments(postId: string) {
  const comments = await Comments.find({postId}, {}, {_id: 1}).fetch();
  await executePromiseQueue(
    comments.map(({_id}) => () => elasticSyncDocument("Comments", _id)),
    commentSyncConcurrency,
  );
}
