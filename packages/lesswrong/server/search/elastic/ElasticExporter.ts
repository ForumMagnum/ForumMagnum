/* eslint-disable no-console */

import { OnDropDocument } from "@elastic/elasticsearch/lib/helpers";
import type { BulkOperationContainer } from "@elastic/elasticsearch/lib/api/types";
import { htmlToTextDefault } from "../../../lib/htmlToText";
import ElasticClient from "./ElasticClient";
import { collectionNameToConfig, Mappings } from "./ElasticConfig";
import {
  SearchIndexCollectionName,
  SearchIndexedCollection,
  searchIndexedCollectionNames,
} from "../../../lib/search/searchUtil";
import CommentsRepo from "../../repos/CommentsRepo";
import PostsRepo from "../../repos/PostsRepo";
import SequencesRepo from "../../repos/SequencesRepo";
import TagsRepo from "../../repos/TagsRepo";
import UsersRepo from "../../repos/UsersRepo";
import { getCollection } from "../../collections/allCollections";
import { executePromiseQueue, sleep } from "@/lib/utils/asyncUtils";
import partition from "lodash/partition";

const exportClockSkewMarginMs = 60 * 1000;

const maxDocumentIdBytes = 512;

const copyBatchSize = 500;
const copyConcurrency = 16;

/** When an index started receiving its documents, and when it stopped being the alias's target */
type IndexMeta = {exportStartedAt?: string, unaliasedAt?: string};

export function isStorableDocumentId(id: string): boolean {
  return id.length > 0 && Buffer.byteLength(id) <= maxDocumentIdBytes;
}

const HTML_FIELDS = [
  "body",
  "bio",
  "howOthersCanHelpMe",
  "howICanHelpOthers",
  "plaintextDescription",
  "description",
];

/**
 * Class containing functions for exporting to the ElasticSearch index. Most
 * methods are suitable for calling with "npm run repl"; some are also called
 * automatically. To invoke manually, your invocation will look something like:
 *    npm run repl -- dev packages/lesswrong/server/search/elastic/ElasticExporter.ts 'new ElasticExporter().recreateIndex("Posts")'
 */
export class ElasticExporter {
  constructor(
    private client = new ElasticClient(),
  ) {}
  
  async printClientInfo() {
    const client = this.client.getClient();
    const info = await client.info();
    // eslint-disable-next-line no-console
    console.log(info);
  }

  async printInfo() {
    const client = this.client.getClient();
    const info = await client.info();
    console.log(info);
    
    const indexes = await client.indices.get({
      index: "*",
    });
    for (const [indexName,elasticIndex] of Object.entries(indexes)) {
      console.log(indexName);
      
      if (elasticIndex.aliases) {
        console.log(`    Aliases [${Object.keys(elasticIndex.aliases).join(", ")}]`);
      }
    }
  }

  async configureIndexes() {
    for (const collectionName of searchIndexedCollectionNames) {
      await this.configureIndex(collectionName);
    }
  }

  async exportAll() {
    await Promise.all(searchIndexedCollectionNames.map(
      (collectionName) => this.exportCollection(collectionName),
    ));
  }

  private isBackingIndexName(name: string): boolean {
    for (const collectionName of searchIndexedCollectionNames) {
      if (
        name.indexOf(collectionName.toLowerCase()) === 0 &&
        /[a-z]+_\d+/.exec(name)?.length
      ) {
        return true;
      }
    }
    return false
  }

  async deleteOrphanedIndexes() {
    const client = this.client.getClient();
    const indexes = await client.indices.get({
      index: "*",
    });
    const indexNames = Object.keys(indexes);
    for (const indexName of indexNames) {
      if (!this.isBackingIndexName(indexName)) {
        continue;
      }

      const aliasName = /([a-z]+)_\d+/.exec(indexName)?.[1];
      if (!aliasName) {
        continue;
      }
      const targetName = await this.getExistingAliasTarget(aliasName);
      if (targetName === indexName) {
        continue;
      }
      // eslint-disable-next-line
      console.log("Deleting orphaned elastic index:", indexName);
      await client.indices.delete({
        index: indexName,
      });
    }
  }

  /**
   * In ElasticSearch, the schema of indexes (called "mappings") is write-only - ie;
   * you can add new fields, but you can't remove fields or change the types of
   * existing fields. This makes experimenting with changes very annoying.
   *
   * To remedy this, we create this indexes with a name tagged with the date of
   * creation (so posts might actually be called posts_1683033972316) and then add an
   * alias for the actual name pointing to the underlining index.
   *
   * To change the schema, we then reindex all of the existing data into a new
   * index with the new schema, waiting for the reindex to finish, and switch to
   * it with `switchIndex`.
   *
   * For a populated index, expect this to take ~a couple of minutes. Note that,
   * for the sake of data safety, the old index is _not_ automatically deleted.
   * Check that the document count on the new index is >= the document count on
   * the old index, then run `Globals.elasticDeleteOrphanedIndexes()`.
   */
  async configureIndex(collectionName: SearchIndexCollectionName) {
    const client = this.client.getClient();
    const collection = getCollection(collectionName) as SearchIndexedCollection;

    const aliasName = this.getIndexName(collection);
    const newIndexName = `${aliasName}_${Date.now()}`;
    const oldIndexName = await this.getExistingAliasTarget(aliasName);

    if (oldIndexName) {
      // eslint-disable-next-line no-console
      console.log(`Reindexing index: ${collectionName}`);
      const reindexStartedAt = new Date(Date.now() - exportClockSkewMarginMs);
      await this.createIndex(newIndexName, collectionName, await this.getExistingSynonyms(), {exportStartedAt: reindexStartedAt.toISOString()});
      const {task: taskId} = await client.reindex({
        refresh: true,
        wait_for_completion: false,
        body: {
          source: {index: oldIndexName},
          dest: {index: newIndexName},
        },
      });
      if (taskId === undefined) {
        throw new Error(`Reindex of ${oldIndexName} into ${newIndexName} did not return a task`);
      }
      for (;;) {
        const {completed, error, response} = await client.tasks.get({task_id: String(taskId)});
        const failures = response?.failures ?? [];
        if (error || failures.length) {
          throw new Error(`Reindex task ${taskId} into ${newIndexName} failed with ${failures.length} failures: ${JSON.stringify(error ?? failures.slice(0, 10))}`);
        }
        if (completed) break;
        await sleep(5000);
      }
      await this.switchIndex(collectionName, newIndexName);
    } else {
      // eslint-disable-next-line no-console
      console.log(`Creating index: ${collectionName}`);
      await this.createIndex(newIndexName, collectionName, []);
      await client.indices.putAlias({
        index: newIndexName,
        name: aliasName,
      });
    }
  }

  /**
   * Recreate an index, by creating and configuring a new index, exporting into
   * it, then switching the alias. This will remove any objects that have IDs
   * not present in the postgres DB, eg to clean up search index pollution that
   * was the result of connecting a development DB to a production search index.
   */
  async recreateIndex(collectionName: SearchIndexCollectionName) {
    await this.switchIndex(collectionName, await this.buildIndex(collectionName));
  }

  /**
   * Export a collection from Postgres into a new backing index without pointing
   * the alias at it, so it can be checked, and a deploy that needs its mappings
   * can go out, before `switchIndex` makes it live. Returns the new index's name.
   */
  async buildIndex(collectionName: SearchIndexCollectionName): Promise<string> {
    const collection = getCollection(collectionName) as SearchIndexedCollection;

    const aliasName = this.getIndexName(collection);
    const newIndexName = `${aliasName}_${Date.now()}`;
    if (!await this.getExistingAliasTarget(aliasName)) {
      throw new Error("Index did not already exist");
    }

    const exportStartedAt = new Date(Date.now() - exportClockSkewMarginMs);
    console.log(`Creating index: ${newIndexName}`);
    await this.createIndex(newIndexName, collectionName, await this.getExistingSynonyms(), {exportStartedAt: exportStartedAt.toISOString()});

    const expectedCount = await this.getRepoByCollectionName(collectionName).countSearchDocuments();
    console.log(`Loading data into index: ${collectionName}`);
    const skippedCount = await this.exportCollection(collectionName, newIndexName);

    const client = this.client.getClient();
    await client.indices.refresh({index: newIndexName});
    const {count} = await client.count({index: newIndexName});
    if (count < expectedCount - skippedCount) {
      throw new Error(`${newIndexName} has ${count} documents but Postgres had ${expectedCount} when the export started (${skippedCount} skipped for their ids); don't switch to it`);
    }
    console.log(`Built ${newIndexName} with ${count} documents; make it live with switchIndex("${collectionName}", "${newIndexName}")`);
    return newIndexName;
  }

  /**
   * Point a collection's alias at another backing index: one made by
   * `buildIndex`, or the one it pointed at before, to roll back. The documents
   * the current index received since the target last did (since its export
   * started, or since it was switched away from) are copied into the target
   * from Postgres twice: before the switch, so it goes live caught up, and
   * after, for what was written during the first copy. `since` overrides that
   * start, for an index without it in its `_meta`.
   */
  async switchIndex(
    collectionName: SearchIndexCollectionName,
    targetIndexName: string,
    since?: string,
  ): Promise<void> {
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    const aliasName = this.getIndexName(collection);
    const currentIndexName = await this.getExistingAliasTarget(aliasName);
    if (!currentIndexName) {
      throw new Error(`The ${aliasName} alias doesn't point at an index`);
    }
    if (currentIndexName === targetIndexName) {
      throw new Error(`The ${aliasName} alias already points at ${targetIndexName}`);
    }
    const meta = await this.getIndexMeta(targetIndexName);
    const catchUpStart = since ?? meta.unaliasedAt ?? meta.exportStartedAt;
    if (!catchUpStart) {
      throw new Error(`${targetIndexName} doesn't record when it last received writes; pass since`);
    }

    const secondCopyStart = new Date(Date.now() - exportClockSkewMarginMs);
    await this.copyWrittenDocuments(collectionName, currentIndexName, targetIndexName, catchUpStart);

    console.log(`Switching ${aliasName} from ${currentIndexName} to ${targetIndexName}`);
    const client = this.client.getClient();
    const switchedAt = new Date(Date.now() - exportClockSkewMarginMs);
    await client.indices.updateAliases({
      body: {
        actions: [
          {add: {index: targetIndexName, alias: aliasName}},
          {remove: {index: currentIndexName, alias: aliasName}},
        ],
      },
    });
    await this.putIndexMeta(currentIndexName, {unaliasedAt: switchedAt.toISOString()});

    await this.copyWrittenDocuments(collectionName, currentIndexName, targetIndexName, secondCopyStart.toISOString());
    await this.deleteDocumentsWithoutRows(collectionName, targetIndexName);
  }

  /**
   * Write the current Postgres version of every document `fromIndexName`
   * received since `since` into `toIndexName`, or delete it there if its row
   * is gone.
   */
  async copyWrittenDocuments(
    collectionName: SearchIndexCollectionName,
    fromIndexName: string,
    toIndexName: string,
    since: string,
  ): Promise<void> {
    const client = this.client.getClient();
    await client.indices.refresh({index: fromIndexName});
    const written = {index: fromIndexName, _source: false, size: 1000, query: {range: {exportedAt: {gte: since}}}};
    const writtenIds: string[] = [];
    for await (const page of client.helpers.scrollSearch(written)) {
      writtenIds.push(...page.body.hits.hits.map(hit => hit._id));
    }
    console.log(`Copying ${writtenIds.length} ${collectionName} documents written to ${fromIndexName} since ${since} into ${toIndexName}`);

    const repo = this.getRepoByCollectionName(collectionName);
    for (let i = 0; i < writtenIds.length; i += copyBatchSize) {
      const ids = writtenIds.slice(i, i + copyBatchSize);
      const documents = await executePromiseQueue<SearchDocument | null>(
        ids.map(id => () => repo.getSearchDocumentById(id)),
        copyConcurrency,
      );
      const operations = ids.flatMap((id, j): BulkOperationContainer[] | [BulkOperationContainer, SearchDocument] => {
        const document = documents[j];
        return document
          ? [{index: {_index: toIndexName, _id: id}}, this.formatDocument(document).document]
          : [{delete: {_index: toIndexName, _id: id}}];
      });
      const {errors, items} = await client.bulk({operations});
      if (errors) {
        const failed = items.filter(item => (item.index ?? item.delete)?.error).slice(0, 10);
        throw new Error(`Copying ${collectionName} documents into ${toIndexName} failed; run copyWrittenDocuments("${collectionName}", "${fromIndexName}", "${toIndexName}", "${since}") again: ${JSON.stringify(failed)}`);
      }
    }
  }

  private async deleteDocumentsWithoutRows(
    collectionName: SearchIndexCollectionName,
    indexName: string,
  ): Promise<void> {
    const client = this.client.getClient();
    await client.indices.refresh({index: indexName});
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    let deleted = 0;
    for await (const page of client.helpers.scrollSearch({index: indexName, _source: false, size: 1000, query: {match_all: {}}})) {
      const documentIds = page.body.hits.hits.map(hit => hit._id);
      const rowIds = new Set((await collection.find({_id: {$in: documentIds}}, {}, {_id: 1}).fetch()).map(row => row._id));
      const missingIds = documentIds.filter(id => !rowIds.has(id));
      if (!missingIds.length) continue;
      const {errors, items} = await client.bulk({operations: missingIds.map(id => ({delete: {_index: indexName, _id: id}}))});
      if (errors) {
        const failed = items.filter(item => item.delete?.error).slice(0, 10);
        throw new Error(`Deleting documents without rows from ${indexName} failed: ${JSON.stringify(failed)}`);
      }
      deleted += missingIds.length;
    }
    console.log(`Deleted ${deleted} documents whose rows are gone`);
  }

  private async getIndexMeta(indexName: string): Promise<IndexMeta> {
    const mappings = await this.client.getClient().indices.getMapping({index: indexName});
    return (mappings[indexName]?.mappings?._meta ?? {}) as IndexMeta;
  }

  private async putIndexMeta(indexName: string, meta: IndexMeta): Promise<void> {
    const existing = await this.getIndexMeta(indexName);
    await this.client.getClient().indices.putMapping({index: indexName, _meta: {...existing, ...meta}});
  }

  async deleteIndex(collectionName: SearchIndexCollectionName) {
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    const aliasName = this.getIndexName(collection);
    const indexName = await this.getExistingAliasTarget(aliasName);
    if (!indexName) {
      throw new Error("Can't find backing index for collection " + collectionName);
    }
    await this.deleteIndexByName(indexName);
  }

  async deleteIndexByName(indexName: string) {
    const client = this.client.getClient();
    await client.indices.delete({
      index: indexName,
    });
  }

  private formatDocument(document: SearchDocument) {
    const id = document._id;
    // @ts-ignore
    delete document._id;
    document.publicDateMs = Number(document.publicDateMs);
    // We could strip the HTML inside elastic with the "html_strip" filter, but this
    // is a lot more flexible
    for (const field of HTML_FIELDS) {
      if (field in document) {
        document[field] = htmlToTextDefault(document[field] ?? "");
      }
    }
    return {id, document};
  }

  async updateDocument(
    collectionName: SearchIndexCollectionName,
    documentId: string,
  ): Promise<void> {
    const index = collectionName.toLowerCase();
    const repo = this.getRepoByCollectionName(collectionName);
    const searchDocument = await repo.getSearchDocumentById(documentId);
    const client = this.client.getClient();
    if (!searchDocument) {
      await client.delete({index, id: documentId}, {ignore: [404]});
      return;
    }
    await client.index({
      index,
      ...this.formatDocument(searchDocument),
    });
  }

  private async getExistingAliasTarget(aliasName: string): Promise<string | null> {
    try {
      const client = this.client.getClient();
      const existing = await client.indices.getAlias({name: aliasName});
      const oldIndexName = Object.keys(existing ?? {})[0];
      return oldIndexName ?? null;
    } catch {
      return null;
    }
  }

  private async createIndex(
    indexName: string,
    collectionName: SearchIndexCollectionName,
    synonyms: string[],
    meta: IndexMeta = {},
  ): Promise<void> {
    const client = this.client.getClient();
    const mappings = this.getCollectionMappings(collectionName);
    await client.indices.create({
      index: indexName,
      body: {
        settings: {
          index: {
            max_ngram_diff: 16,
            analysis: {
              filter: {
                fm_english_stopwords: {
                  type: "stop",
                  stopwords: "_english_",
                },
                fm_english_stemmer: {
                  type: "stemmer",
                  language: "english",
                },
                fm_synonym_filter: {
                  type: "synonym",
                  synonyms,
                },
                fm_shingle_filter: {
                  type: "shingle",
                  min_shingle_size: 2,
                  max_shingle_size: 3,
                  output_unigrams: true,
                },
                fm_whitespace_filter: {
                  type: "pattern_replace",
                  pattern: " ",
                  replacement: "",
                },
                fm_ngram_filter: {
                  type: "ngram",
                  min_gram: 4,
                  max_gram: 20,
                },
              },
              char_filter: {
                fm_punctuation_filter: {
                  type: "pattern_replace",
                  pattern: "[()_-]+",
                  replacement: " ",
                },
              },
              analyzer: {
                default: {
                  type: "custom",
                  tokenizer: "standard",
                  filter: [
                    "lowercase",
                    "decimal_digit",
                    "fm_english_stopwords",
                    "fm_english_stemmer",
                  ],
                  char_filter: [
                    "fm_punctuation_filter",
                  ],
                },
                fm_exact_analyzer: {
                  type: "custom",
                  tokenizer: "standard",
                  filter: [
                    "lowercase",
                    "decimal_digit",
                  ],
                },
                fm_synonym_analyzer: {
                  type: "custom",
                  tokenizer: "standard",
                  filter: [
                    "lowercase",
                    "apostrophe",
                    "decimal_digit",
                    "fm_synonym_filter",
                    "fm_english_stopwords",
                    "fm_english_stemmer",
                  ],
                  char_filter: [
                    "fm_punctuation_filter",
                  ],
                },
                fm_shingle_analyzer: {
                  type: "custom",
                  tokenizer: "standard",
                  filter: [
                    "lowercase",
                    "fm_synonym_filter",
                    "fm_shingle_filter",
                    "fm_whitespace_filter",
                  ],
                  char_filter: [
                    "fm_punctuation_filter",
                  ],
                },
                fm_name_analyzer: {
                  type: "custom",
                  tokenizer: "standard",
                  filter: [
                    "lowercase",
                    "fm_synonym_filter",
                    "fm_shingle_filter",
                    "fm_ngram_filter",
                  ],
                  char_filter: [
                    "fm_punctuation_filter",
                  ],
                },
              },
              normalizer: {
                fm_sortable_keyword: {
                  type: "custom",
                  filter: ["lowercase", "trim"],
                },
              },
            },
          },
        },
        mappings: {
          _meta: meta,
          properties: mappings,
        },
      },
    });
  }

  private getCollectionMappings(
    collectionName: SearchIndexCollectionName,
  ): Mappings {
    const config = collectionNameToConfig(collectionName);
    const result: Mappings = {
      objectID: {type: "keyword"},
      publicDateMs: {type: "long"},
      ...config.mappings,
    };
    return result;
  }

  private getRepoByCollectionName(collectionName: SearchIndexCollectionName) {
    switch (collectionName) {
    case "Posts":
      return new PostsRepo();
    case "Comments":
      return new CommentsRepo();
    case "Users":
      return new UsersRepo();
    case "Sequences":
      return new SequencesRepo();
    case "Tags":
      return new TagsRepo();
    default:
      throw new Error("Can't find repo for collection " + collectionName);
    }
  }

  async exportCollection(collectionName: SearchIndexCollectionName, overrideAlias?: string): Promise<number> {
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    const repo = this.getRepoByCollectionName(collectionName);

    const indexName = this.getIndexName(collection);
    const alias = overrideAlias ?? await this.getExistingAliasTarget(indexName);
    if (!alias) {
      throw new Error("Alias is not configured - run `elasticConfigureIndexes`");
    }

    const total = await repo.countSearchDocuments();

    // eslint-disable-next-line no-console
    console.log(`Exporting ${collectionName} (${total} documents)`);

    const batchSize = 1000;
    const totalBatches = Math.ceil(total / batchSize);
    const totalErrors: OnDropDocument<SearchDocument>[] = [];
    let afterId: string | null = null;
    let skippedCount = 0;
    for (let i = 0; ; i++) {
      // eslint-disable-next-line no-console
      console.log(`...starting ${collectionName} batch ${i} of ${totalBatches}`);
      const documents: SearchDocument[] = await repo.getSearchDocuments(batchSize, afterId);
      if (documents.length < 1) {
        break;
      }
      afterId = documents[documents.length - 1]._id;
      const [storable, unstorable] = partition(documents, document => isStorableDocumentId(document._id));
      for (const document of unstorable) {
        console.warn(`Skipping ${collectionName} document ${JSON.stringify(document._id)}: Elasticsearch can't store its id`);
      }
      skippedCount += unstorable.length;
      const erroredDocuments = await this.createDocuments(collection, storable, alias);
      totalErrors.push.apply(totalErrors, erroredDocuments);
    }

    if (totalErrors.length) {
      // eslint-disable-next-line no-console
      console.error(`${collectionName} indexing errors:`, totalErrors);
      throw new Error(`Export of ${collectionName} dropped ${totalErrors.length} documents`);
    } else {
      // eslint-disable-next-line no-console
      console.log("No errors found when indexing", collectionName)
    }
    return skippedCount;
  }

  private getIndexName(collection: SearchIndexedCollection) {
    return collection.collectionName.toLowerCase();
  }

  private async createDocuments(
    collection: SearchIndexedCollection,
    documents: SearchDocument[],
    indexName: string,
  ): Promise<OnDropDocument<SearchDocument>[]> {
    if (!documents.length) {
      return [];
    }
    const erroredDocuments: OnDropDocument<SearchDocument>[] = [];
    await this.client.getClient().helpers.bulk({
      datasource: documents,
      onDocument: (document: SearchDocument) => {
        const {id: _id} = this.formatDocument(document);
        return [
          {
            update: {_index: indexName, _id},
          },
          {
            doc_as_upsert: true,
          },
        ];
      },
      onDrop: (doc) => erroredDocuments.push(doc),
    });
    return erroredDocuments;
  }

  async getExistingSynonyms(): Promise<string[]> {
    const client = this.client.getClient();
    const settings = await client.indices.getSettings({
      index: "posts", // All the indexes use the same synonym list
    });
    const indexName = Object.keys(settings)[0]; // Get the alias target
    const filters = settings[indexName]?.settings?.index?.analysis?.filter;
    const synonymFilter = filters?.fm_synonym_filter;
    if (typeof synonymFilter === "string" || synonymFilter?.type !== "synonym") {
      throw new Error("Invalid synonym filter");
    }
    return synonymFilter.synonyms ?? [];
  }

  async updateSynonyms(synonyms: string[]): Promise<void> {
    await Promise.all(searchIndexedCollectionNames.map(
      (collectionName) => this.updateSynonymsForCollection(collectionName, synonyms),
    ));
  }

  private async updateSynonymsForCollection(
    collectionName: SearchIndexCollectionName,
    synonyms: string[],
  ) {
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    const index = this.getIndexName(collection);
    await this.updateSynonymsForIndex(index, synonyms);
  }

  private async updateSynonymsForIndex(index: string, synonyms: string[]) {
    const client = this.client.getClient();
    await client.indices.close({index});
    await client.indices.putSettings({
      index,
      body: {
        settings: {
          index: {
            analysis: {
              filter: {
                fm_synonym_filter: {
                  type: "synonym",
                  synonyms,
                },
              },
            },
          },
        },
      },
    });
    await client.indices.open({index});
  }
}

export default ElasticExporter;
