import NarrationScripts from "@/server/collections/narrationScripts/collection";
import type { NarrationVoiceSettings } from "@/lib/narration/narrationTypes";
import AbstractRepo from "./AbstractRepo";
import { recordPerfMetrics } from "./perfMetricWrapper";

export interface ReusableSegmentAudioRow {
  scriptUrl: string
  startBlockIndex: number
  endBlockIndex: number
  audioUrl: string
  timingsUrl: string
  durationMs: number
  elevenLabsRequestId: string|null
}

/** How many segments' texts are worth fetching to see whether one is the same as another */
const MAX_REUSABLE_AUDIO_CANDIDATES = 5;

class NarrationScriptsRepo extends AbstractRepo<"NarrationScripts"> {
  constructor() {
    super(NarrationScripts);
  }

  /** The newest finished script of the document that a revision is of, whichever of its revisions that script was made from */
  async getLatestFinishedScriptOfDocument(revisionId: string, preprocessorVersion: number): Promise<DbNarrationScript|null> {
    return await this.oneOrNone(`
      -- NarrationScriptsRepo.getLatestFinishedScriptOfDocument
      SELECT s.*
      FROM "Revisions" current_revision
      JOIN "Revisions" r ON r."documentId" = current_revision."documentId"
        AND r."collectionName" = current_revision."collectionName"
      JOIN "NarrationScripts" s ON s."revisionId" = r."_id"
      WHERE current_revision."_id" = $(revisionId)
        AND s."preprocessorVersion" = $(preprocessorVersion)
        AND s."scriptUrl" IS NOT NULL
      ORDER BY s."createdAt" DESC
      LIMIT 1
    `, { revisionId, preprocessorVersion });
  }

  /**
   * Finished audio, in the given voice, for segments of a document's other
   * scripts that are as long as the given segment, and so might say the same
   * thing. What they say is only in the scripts' files.
   */
  async getReusableSegmentAudioCandidates(
    segment: DbNarrationSegment,
    narrationScript: DbNarrationScript,
    settings: NarrationVoiceSettings,
  ): Promise<ReusableSegmentAudioRow[]> {
    return await this.getRawDb().any<ReusableSegmentAudioRow>(`
      -- NarrationScriptsRepo.getReusableSegmentAudioCandidates
      SELECT
        s."scriptUrl",
        g."startBlockIndex",
        g."endBlockIndex",
        a."audioUrl",
        a."timingsUrl",
        a."durationMs",
        a."elevenLabsRequestId"
      FROM "Revisions" current_revision
      JOIN "Revisions" r ON r."documentId" = current_revision."documentId"
        AND r."collectionName" = current_revision."collectionName"
      JOIN "NarrationScripts" s ON s."revisionId" = r."_id"
      JOIN "NarrationSegments" g ON g."narrationScriptId" = s."_id"
      JOIN "NarrationSegmentAudios" a ON a."narrationSegmentId" = g."_id"
      WHERE current_revision."_id" = $(revisionId)
        AND s."_id" <> $(narrationScriptId)
        AND s."preprocessorVersion" = $(preprocessorVersion)
        AND s."scriptUrl" IS NOT NULL
        AND g."characterCount" = $(characterCount)
        AND a."voiceId" = $(voiceId)
        AND a."modelId" = $(modelId)
        AND a."stability" = $(stability)
        AND a."similarityBoost" = $(similarityBoost)
        AND a."style" = $(style)
        AND a."speed" = $(speed)
        AND a."audioUrl" IS NOT NULL
        AND a."timingsUrl" IS NOT NULL
        AND a."durationMs" IS NOT NULL
      ORDER BY s."createdAt" DESC
      LIMIT $(limit)
    `, {
      revisionId: narrationScript.revisionId,
      narrationScriptId: narrationScript._id,
      preprocessorVersion: narrationScript.preprocessorVersion,
      characterCount: segment.characterCount,
      ...settings,
      limit: MAX_REUSABLE_AUDIO_CANDIDATES,
    });
  }
}

recordPerfMetrics(NarrationScriptsRepo);

export default NarrationScriptsRepo;
