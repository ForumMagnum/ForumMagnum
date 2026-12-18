import { createHash } from "node:crypto";
import stringify from "json-stringify-deterministic";
import { z } from "zod";

const cursorVersion = 1;

const cursorSchema = z.strictObject({
  version: z.literal(cursorVersion),
  query: z.string(),
  expires: z.number(),
  position: z.unknown(),
});

export function fingerprint(value: unknown) {
  return createHash("sha256").update(stringify(value)).digest("base64url");
}

export function makeCursor(query: string, position: unknown) {
  const cursor = {version: cursorVersion, query, position, expires: Date.now() + 3600000};
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export function readCursor<T>(value: string, query: string, schema: z.ZodType<T>) {
  try {
    const decoded = cursorSchema.parse(JSON.parse(Buffer.from(value, "base64url").toString()));
    if (decoded.expires < Date.now() || decoded.query !== query) return null;
    return schema.parse(decoded.position);
  } catch {
    return null;
  }
}
