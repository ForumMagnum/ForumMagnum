import { registerMigration } from './migrationUtils';
import { recomputeDenormalizedValues } from '../scripts/recomputeDenormalized';

// Until 2026-09-30, purging a user raced their comments' approval against
// their deletion, which left posts counting a deleted comment (a2b968e4bf).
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
