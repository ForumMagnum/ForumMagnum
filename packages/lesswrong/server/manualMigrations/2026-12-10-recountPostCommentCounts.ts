import { registerMigration } from './migrationUtils';
import { recomputeDenormalizedValues } from '../scripts/recomputeDenormalized';

// 20261211T220000.recompute_purged_users_post_comment_counts only recounted
// posts with a purged commenter. Other posts' counts are also wrong, from
// comment rows that no longer exist (2022) and an older top-level count bug
// (until 2025-05), and afCommentCount was never recounted.
//
// npm run repl -- dev "packages/lesswrong/server/manualMigrations/migrationUtils.ts" 'runMigration("recountPostCommentCounts")'
export default registerMigration({
  name: "recountPostCommentCounts",
  dateWritten: "2026-12-10",
  idempotent: true,
  action: async () => {
    await recomputeDenormalizedValues({ collectionName: "Posts", fieldName: "commentCount" });
    await recomputeDenormalizedValues({ collectionName: "Posts", fieldName: "topLevelCommentCount" });
    await recomputeDenormalizedValues({ collectionName: "Posts", fieldName: "afCommentCount" });
  },
});
