import { z } from "zod";
import { maxSearchFilterIds } from "./searchFilters";

const maxSearchQueryLength = 1000;

const documentIdSchema = z.string().max(64);

const searchFilterParamsSchema = z.object({
  tagIds: z.optional(z.array(documentIdSchema).max(maxSearchFilterIds)),
  tagMatch: z.optional(z.enum(["any", "all"])),
  authorIds: z.optional(z.array(documentIdSchema).max(maxSearchFilterIds)),
  events: z.optional(z.enum(["exclude", "only"])),
  publishedAfter: z.optional(z.number().int()),
  publishedBefore: z.optional(z.number().int()),
  af: z.optional(z.literal(true)),
});

export type SearchFilterParams = z.infer<typeof searchFilterParamsSchema>;

/**
 * The is the schema of the request sent from the InstantSearch frontend to
 * Algolia, and we implement this same interface in Elasticsearch.
 */
const querySchema = z.object({
  indexName: z.string(),
  params: z.object({
    query: z.optional(z.string().max(maxSearchQueryLength)),
    highlightPreTag: z.optional(z.string()),
    highlightPostTag: z.optional(z.string()),
    hitsPerPage: z.optional(z.number().int().nonnegative()),
    page: z.optional(z.number().int().nonnegative()),
    facetFilters: z.optional(z.array(z.array(z.string()))),
    numericFilters: z.optional(z.array(z.string())),
    existsFilters: z.optional(z.array(z.string())),
    aroundLatLng: z.optional(z.string()),
  }),
});

export const unifiedQuerySchema = z.object({
  indexName: z.string().max(200),
  params: searchFilterParamsSchema.extend({
    query: z.optional(z.string().max(maxSearchQueryLength)),
    highlightPreTag: z.optional(z.string()),
    highlightPostTag: z.optional(z.string()),
    hitsPerPage: z.optional(z.number().int().nonnegative()),
    page: z.optional(z.number().int().nonnegative()),
  }).strict(),
});

const searchOptionsSchema = z.object({
  emptyStringSearchResults: z.union([z.literal("default"), z.literal("empty")]),
}).strict();
export type SearchOptions = z.infer<typeof searchOptionsSchema>;

const unifiedSearchOptionsSchema = z.object({mode: z.literal("unified")}).strict();

export type SearchClientOptions = SearchOptions | z.infer<typeof unifiedSearchOptionsSchema>;

const defaultSearchOptions: SearchOptions = {emptyStringSearchResults: "default"};

export const queryRequestSchema = z.union([
  z.array(querySchema).transform(queries => ({t: "Legacy" as const, options: defaultSearchOptions, queries})),
  z.object({
    options: searchOptionsSchema,
    queries: z.array(querySchema),
  }).transform(({options, queries}) => ({t: "Legacy" as const, options, queries})),
  z.object({
    options: unifiedSearchOptionsSchema,
    queries: z.array(unifiedQuerySchema),
  }).transform(({queries}) => ({t: "Unified" as const, queries})),
]);

export type QueryRequest = z.infer<typeof queryRequestSchema>;
export type SearchQuery = z.infer<typeof querySchema>;
export type UnifiedSearchQuery = z.infer<typeof unifiedQuerySchema>;
