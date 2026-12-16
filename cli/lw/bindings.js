import { writeFileSync } from "node:fs";
import { z } from "zod";
import {
  agentNameSchema, researchBatchSchema, searchItemSchema, fetchItemSchema,
  commentsItemSchema, linksItemSchema,
} from "../../packages/lesswrong/lib/researchApi.ts";

function options(schema, commandArguments) {
  const {properties} = z.toJSONSchema(schema, {io: "input"});
  const flags = Object.entries(properties).filter(([key]) => !commandArguments.includes(key));
  return Object.fromEntries(flags.map(([key, field]) => {
    const type = field.type ?? field.anyOf?.[0].type;
    if (!["string", "boolean", "number", "integer", "array"].includes(type)) {
      throw new Error(`Unknown CLI type for ${key}`);
    }
    return [key, type];
  }));
}

const bindings = {
  agentPattern: z.toJSONSchema(agentNameSchema).pattern,
  maxItems: z.toJSONSchema(researchBatchSchema).maxItems,
  search: options(searchItemSchema, ["query", "result", "groupBy", "seedRef"]),
  fetch: options(fetchItemSchema, ["ref", "type", "name", "slug", "include"]),
  get_comments: options(commentsItemSchema, ["ref"]),
  get_links: options(linksItemSchema, ["ref"]),
};
writeFileSync(new URL("./src/bindings.json", import.meta.url), JSON.stringify(bindings, null, 2) + "\n");
