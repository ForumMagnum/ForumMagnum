// Content gets autorejected if more than this fraction of it is in windows that
// Pangram labeled as AI-generated or AI-assisted with high confidence.
export const PANGRAM_AUTOREJECT_THRESHOLD = 0.3;

export const PANGRAM_HUMAN_LABEL = "Human Written";

// Part of the "No LLM (autoreject)" moderation template's text, which gets copied into rejectedReason.
export const AUTOMATED_REJECTION_MARKER = "This is an automated rejection";

/**
 * Cap on how much text we send to Pangram. Longer texts are truncated to keep
 * the cost of a single check bounded.
 */
export const PANGRAM_MAX_CHARS = 30_000;

export type PangramModel = "pangram3" | "pangram4";

export const PANGRAM_MODELS: readonly PangramModel[] = ["pangram3", "pangram4"];

export const DEFAULT_PANGRAM_MODEL: PangramModel = "pangram4";

export const pangramModelLabels: Record<PangramModel, string> = {
  pangram3: "Pangram 3 (cheap)",
  pangram4: "Pangram 4 (~10x the cost, more accurate)",
};
