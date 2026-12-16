import type { ForumTypeString } from '@/lib/instanceSettings';
import { cheerioParse } from './utils/htmlUtil';
import { parseRoute, parsePath } from '@/lib/routeChecks/parseRoute';
import { getSiteUrl } from '../lib/vulcan-lib/utils';
import { classifyHost } from '../lib/classifyLink';
import { getUrlClass } from './utils/getUrlClass';
import { forEachDocumentBatchInCollection } from './manualMigrations/migrationUtils';
import isEqual from 'lodash/isEqual';
import { getCollection } from '@/server/collections/allCollections';
import { createAnonymousContext } from '@/server/vulcan-lib/createContexts';
import { objectKeys } from "@/lib/utils/typeGuardUtils";
import { routePingbackMapping } from '@/lib/routeChecks/pingbackRoutes';

type PingbacksIndex = Partial<Record<CollectionNameString, string[]>>

export function onsiteLinks(html: string, forumType: ForumTypeString) {
  const URLClass = getUrlClass();
  const base = new URLClass(getSiteUrl(forumType));
  const links = new Set<string>();
  for (const href of extractLinks(html)) {
    let url;
    try {
      url = new URLClass(href, base);
    } catch {
      continue;
    }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
    if (classifyHost(url.host) === "offsite" && url.origin !== base.origin) continue;
    links.add(url.pathname + url.search + url.hash);
  }
  return links;
}

// Given an HTML document, extract the links from it and convert them to a set
// of pingbacks, formatted as a dictionary from collection name -> array of
// document IDs.
//   html: The document to extract links from
//   exclusions: An array of documents (as
//     {collectionName,documentId}) to exclude. Used for excluding self-links.
export const htmlToPingbacks = async (html: string, exclusions: Array<{collectionName: string, documentId: string}>|null, forumType: ForumTypeString): Promise<PingbacksIndex> => {
  const pingbacks: PingbacksIndex = {};
  const context = createAnonymousContext({forumType});
  const routePatterns = objectKeys(routePingbackMapping).reverse();
  for (const link of onsiteLinks(html, forumType)) {
    try {
      const parsedUrl = parseRoute({location: parsePath(link), onError: () => {}, routePatterns});
      if (!parsedUrl.routePattern) continue;
      const pingback = await routePingbackMapping[parsedUrl.routePattern](parsedUrl, context);
      if (!pingback || exclusions?.some(exclusion =>
        exclusion.documentId === pingback.documentId && exclusion.collectionName === pingback.collectionName)) continue;
      const ids = pingbacks[pingback.collectionName] ??= [];
      if (!ids.includes(pingback.documentId)) ids.push(pingback.documentId);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Failed to create pingback", err);
    }
  }
  return pingbacks;
};

export const extractLinks = (html: string): Array<string> => {
  const $ = cheerioParse(html);
  let targets: Array<string> = [];
  $('a').each((i, anchorTag) => {
    const href = $(anchorTag)?.attr('href')
    if (href)
      targets.push(href);
  });
  return targets;
}

async function currentPingbacks(collectionName: CollectionNameWithPingbacks, doc: ObjectsByCollectionName[CollectionNameWithPingbacks], context: ResolverContext) {
  const exclusions = [{collectionName, documentId: doc._id}];
  if ("description_latest" in doc) {
    const pingbacks = await htmlToPingbacks(doc.description?.html ?? "", exclusions, context.forumType);
    return {pingbacks, guard: {description_latest: doc.description_latest}};
  }
  const guard = {contents_latest: doc.contents_latest};
  if ("contents" in doc) {
    const pingbacks = await htmlToPingbacks(doc.contents?.html ?? "", exclusions, context.forumType);
    return {pingbacks, guard};
  }

  // A newer edit can be a draft. Follow the same pointer as the document reader.
  const revision = doc.contents_latest && await context.loaders.Revisions.load(doc.contents_latest);
  if (!revision || revision.documentId !== doc._id || revision.collectionName !== collectionName || revision.fieldName !== "contents") return null;
  const pingbacks = await htmlToPingbacks(revision.html ?? "", exclusions, context.forumType);
  return {pingbacks, guard};
}

// Exported to allow running from "npm run repl"
export async function recomputePingbacks<N extends CollectionNameWithPingbacks>(collectionName: N, forumType: ForumTypeString) {
  const collection = getCollection(collectionName);
  await forEachDocumentBatchInCollection({
    collection,
    batchSize: 50,
    callback: async (batch) => {
      const context = createAnonymousContext({forumType});
      await Promise.all(batch.map(async doc => {
        const current = await currentPingbacks(collectionName, doc, context);
        if (!current || isEqual(doc.pingbacks, current.pingbacks)) return;
        await collection.rawUpdateOne(
          {_id: doc._id, ...current.guard},
          {$set: {pingbacks: current.pingbacks}}
        );
      }));
    },
  });
}

// Exported to allow running from "npm run repl"
export async function showPingbacksFrom(collectionName: CollectionNameWithPingbacks, _id: string, forumType: ForumTypeString) {
  const doc = await getCollection(collectionName).findOne({_id});
  if (!doc) return;
  const current = await currentPingbacks(collectionName, doc, createAnonymousContext({forumType}));
  // eslint-disable-next-line no-console
  console.log(current?.pingbacks);
}
