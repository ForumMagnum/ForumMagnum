import { z } from "zod";
import { getAIDetectionText } from "./preprocessing";

const probability = z.number().min(0).max(1);
const gptZeroResponse = z.object({
  version: z.string().min(1),
  documents: z.tuple([z.object({
    predicted_class: z.enum(["human", "mixed", "ai"]),
    class_probabilities: z.object({ human: probability, mixed: probability, ai: probability }),
  })]),
});

const gptZeroUsage = z.object({
  data: z.object({ credits_left: z.number() }),
});

async function fetchGptZero(path: string, document?: string): Promise<unknown> {
  const key = process.env.GPTZERO_API_KEY;
  if (!key) throw new Error("GPTZERO_API_KEY is not configured");

  const response = await fetch(`https://api.gptzero.me${path}`, {
    method: document === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key },
    body: document === undefined ? undefined : JSON.stringify({ document }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GPTZero request failed with status ${response.status}`);
  return response.json();
}

async function getGptZeroEvaluationForText(text: string) {
  if (!text.trim()) throw new Error("No text to check with GPTZero");
  const { data } = gptZeroUsage.parse(await fetchGptZero("/v3/usage-stats"));
  const creditUpperBound = text.length;
  if (data.credits_left < creditUpperBound) {
    throw new Error("Too few GPTZero credits left to safely scan this text without overage");
  }

  const response = gptZeroResponse.safeParse(await fetchGptZero("/v2/predict/text", text));
  if (!response.success) throw new Error("Invalid GPTZero scan result");
  const { version, documents: [result] } = response.data;
  return {
    gptZeroModelVersion: version,
    gptZeroPrediction: result.predicted_class,
    gptZeroHumanProbability: result.class_probabilities.human,
    gptZeroMixedProbability: result.class_probabilities.mixed,
    gptZeroAiProbability: result.class_probabilities.ai,
  };
}

export async function runGptZeroCheck(evaluationId: string, context: ResolverContext) {
  const { AutomatedContentEvaluations, Revisions } = context;
  const evaluation = await AutomatedContentEvaluations.findOne({ _id: evaluationId });
  if (evaluation?.pangramScore == null) throw new Error("No Pangram evaluation found");
  if (evaluation.gptZeroPrediction) return evaluation;

  const revision = await Revisions.findOne({
    _id: evaluation.revisionId,
    fieldName: "contents",
    collectionName: { $in: ["Posts", "Comments"] },
    draft: { $ne: true },
  }, {}, { html: 1 });
  if (!revision) throw new Error("No published post or comment revision found for this evaluation");

  const startedAt = new Date();
  const claimed = await AutomatedContentEvaluations.rawUpdateOne({
    _id: evaluationId,
    gptZeroPrediction: null,
    $or: [
      { gptZeroStartedAt: null },
      { gptZeroStartedAt: { $lt: new Date(startedAt.getTime() - 60_000) } },
    ],
  }, { $set: { gptZeroStartedAt: startedAt } });
  if (!claimed) throw new Error("A GPTZero check is already in progress. Try again shortly.");

  const selector = { _id: evaluationId, gptZeroStartedAt: { $eq: startedAt } };
  try {
    const result = await getGptZeroEvaluationForText(getAIDetectionText(revision));
    const saved = await AutomatedContentEvaluations.rawUpdateOne(selector, { $set: result });
    if (!saved) throw new Error("Failed to save GPTZero evaluation");
    return { ...evaluation, ...result, gptZeroStartedAt: startedAt };
  } catch (error) {
    await AutomatedContentEvaluations.rawUpdateOne(selector, { $set: { gptZeroStartedAt: null } });
    throw error;
  }
}

export async function runGptZeroCheckOnLatestEvaluation(documentId: string, context: ResolverContext) {
  const [evaluation] = await context.repos.automatedContentEvaluations.getLatestEvaluationsForDocuments([documentId]);
  if (!evaluation) return;
  await runGptZeroCheck(evaluation._id, context);
}
