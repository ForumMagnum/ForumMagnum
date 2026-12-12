import AutomatedContentEvaluations from "../collections/automatedContentEvaluations/collection";
import { addField, dropField } from "./meta/utils";

const fields = [
  "gptZeroStartedAt",
  "gptZeroModelVersion",
  "gptZeroPrediction",
  "gptZeroHumanProbability",
  "gptZeroMixedProbability",
  "gptZeroAiProbability",
];

export const up = async ({db}: MigrationContext) => {
  for (const field of fields) {
    await addField(db, AutomatedContentEvaluations, field);
  }
};

export const down = async ({db}: MigrationContext) => {
  for (const field of fields) {
    await dropField(db, AutomatedContentEvaluations, field);
  }
};
