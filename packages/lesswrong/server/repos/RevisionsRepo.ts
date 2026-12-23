import Revisions from "@/server/collections/revisions/collection";
import AbstractRepo from "./AbstractRepo";
import { recordPerfMetrics } from "./perfMetricWrapper";
import { randomId } from "@/lib/random";

export interface RevisionWithHtmlHead extends Pick<
  DbRevision,
  "_id" | "version" | "editedAt" | "wordCount" | "userId" | "collectionName" | "documentId" | "draft" | "html"
> {
  /** Whether `html` is from `RevisionHtmlHeads`, rather than being complete */
  isHtmlHead: boolean;
}

class RevisionsRepo extends AbstractRepo<"Revisions"> {
  constructor() {
    super(Revisions);
  }

  async getRevisionsInTimeBlock(before: Date, after: Date) {
    return this.any(`
      SELECT r.*
      FROM "Revisions" r
      JOIN "Tags" t
      ON t."_id" = r."documentId"
      WHERE r."editedAt" < $1
      AND r."editedAt" > $2
      AND r."collectionName" = 'Tags' AND r."fieldName" = 'description'
      AND t."deleted" IS FALSE
      AND t."isPlaceholderPage" IS FALSE
      
      UNION ALL

      SELECT r.*
      FROM "Revisions" r
      JOIN "MultiDocuments" md
      ON md."_id" = r."documentId"
      -- If it's a lens or summary on a tag, try to get the parent tag
      LEFT JOIN "Tags" t
      ON t."_id" = md."parentDocumentId"
      -- If it's a summary on a lens, try to get the parent lens, then the parent tag
      LEFT JOIN "MultiDocuments" md2
      ON md2."_id" = md."parentDocumentId"
      LEFT JOIN "Tags" t2
      ON t2."_id" = md2."parentDocumentId"
      WHERE r."editedAt" < $1
      AND r."editedAt" > $2
      AND r."collectionName" = 'MultiDocuments' AND r."fieldName" = 'contents'
      AND COALESCE(t.deleted, t2.deleted) IS FALSE
      AND COALESCE(t."isPlaceholderPage", t2."isPlaceholderPage") IS FALSE
    `, [before, after]);
  }

  async getRevisionsWithHtmlHeads(revisionIds: string[]): Promise<RevisionWithHtmlHead[]> {
    return this.getRawDb().any(`
      -- RevisionsRepo.getRevisionsWithHtmlHeads
      SELECT
        r."_id",
        r."version",
        r."editedAt",
        r."wordCount",
        r."userId",
        r."collectionName",
        r."documentId",
        r."draft",
        COALESCE(h."html", r."html") AS "html",
        h."_id" IS NOT NULL AS "isHtmlHead"
      FROM "Revisions" r
      LEFT JOIN "RevisionHtmlHeads" h ON h."revisionId" = r."_id"
      WHERE r."_id" = ANY($(revisionIds))
    `, { revisionIds });
  }

  async insertHtmlHeads(heads: Pick<DbRevisionHtmlHead, "revisionId" | "html">[]): Promise<void> {
    await this.none(`
      -- RevisionsRepo.insertHtmlHeads
      INSERT INTO "RevisionHtmlHeads" ("_id", "createdAt", "revisionId", "html")
      SELECT "_id", NOW(), "revisionId", "html"
      FROM UNNEST($(ids)::TEXT[], $(revisionIds)::TEXT[], $(htmls)::TEXT[]) AS head("_id", "revisionId", "html")
      ON CONFLICT ("revisionId") DO NOTHING
    `, {
      ids: heads.map(() => randomId()),
      revisionIds: heads.map(({ revisionId }) => revisionId),
      htmls: heads.map(({ html }) => html),
    });
  }
}

recordPerfMetrics(RevisionsRepo);

export default RevisionsRepo;
