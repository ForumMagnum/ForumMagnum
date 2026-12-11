/* eslint-disable no-console */

import { OnDropDocument } from "@elastic/elasticsearch/lib/helpers";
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
import { sleep } from "@/lib/utils/asyncUtils";
import partition from "lodash/partition";
import chunk from "lodash/chunk";
import type { MappingProperty } from "@elastic/elasticsearch/lib/api/types";

const exportClockSkewMarginMs = 60 * 1000;

const maxDocumentIdBytes = 512;

const sourceHashMapping: MappingProperty = {type: "keyword", index: false, doc_values: false};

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
   * To change the schema, we then:
   *  (1) Reindex all of the existing data into a new index with the new schema,
   *      waiting for the reindex to finish
   *  (2) Update the alias to point to the new index
   *  (3) Re-export the documents the old index received during the reindex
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
      await this.createIndex(newIndexName, collectionName, await this.getExistingSynonyms());
      const reindexStartedAt = new Date(Date.now() - exportClockSkewMarginMs);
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
      await this.switchAliasAndReexport(collectionName, aliasName, oldIndexName, newIndexName, reindexStartedAt);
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
    const collection = getCollection(collectionName) as SearchIndexedCollection;

    const aliasName = this.getIndexName(collection);
    const newIndexName = `${aliasName}_${Date.now()}`;
    const oldIndexName = await this.getExistingAliasTarget(aliasName);

    if (!oldIndexName) {
      throw new Error("Index did not already exist");
    }
    
    // eslint-disable-next-line no-console
    console.log(`Creating index: ${collectionName}`);
    await this.createIndex(newIndexName, collectionName, await this.getExistingSynonyms());

    const exportStartedAt = new Date(Date.now() - exportClockSkewMarginMs);
    const expectedCount = await this.getRepoByCollectionName(collectionName).countSearchDocuments();
    console.log(`Loading data into index: ${collectionName}`);
    const skippedCount = await this.exportCollection(collectionName, newIndexName);

    const client = this.client.getClient();
    await client.indices.refresh({index: newIndexName});
    const {count} = await client.count({index: newIndexName});
    if (count < expectedCount - skippedCount) {
      throw new Error(`${newIndexName} has ${count} documents but Postgres had ${expectedCount} when the export started (${skippedCount} skipped for their ids), so the alias stays on ${oldIndexName}`);
    }

    await this.switchAliasAndReexport(collectionName, aliasName, oldIndexName, newIndexName, exportStartedAt);
  }

  private async switchAliasAndReexport(
    collectionName: SearchIndexCollectionName,
    aliasName: string,
    oldIndexName: string,
    newIndexName: string,
    since: Date,
  ): Promise<void> {
    const client = this.client.getClient();
    console.log(`Switching alias`);
    await client.indices.updateAliases({
      body: {
        actions: [
          {add: {index: newIndexName, alias: aliasName}},
          {remove: {index: oldIndexName, alias: aliasName}},
        ],
      },
    });

    console.log(`Re-exporting documents written since ${since.toISOString()}`);
    await client.indices.refresh({index: oldIndexName});
    const written = {index: oldIndexName, _source: false, size: 1000, query: {range: {exportedAt: {gte: since.toISOString()}}}};
    const writtenIds: string[] = [];
    for await (const page of client.helpers.scrollSearch(written)) {
      writtenIds.push(...page.body.hits.hits.map(hit => hit._id));
    }
    const failedIds: string[] = [];
    for (const id of writtenIds) {
      try {
        await this.updateDocument(collectionName, id);
      } catch (e) {
        console.error(`Re-exporting ${collectionName} ${id} failed:`, e);
        failedIds.push(id);
      }
    }
    console.log(`Re-exported ${writtenIds.length - failedIds.length} of ${writtenIds.length} documents`);

    await client.indices.refresh({index: newIndexName});
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    let deleted = 0;
    for await (const page of client.helpers.scrollSearch({index: newIndexName, _source: false, size: 1000, query: {match_all: {}}})) {
      const documentIds = page.body.hits.hits.map(hit => hit._id);
      const rowIds = new Set((await collection.find({_id: {$in: documentIds}}, {}, {_id: 1}).fetch()).map(row => row._id));
      const missingIds = documentIds.filter(id => !rowIds.has(id));
      await this.deleteDocuments(newIndexName, missingIds);
      deleted += missingIds.length;
    }
    console.log(`Deleted ${deleted} documents whose rows are gone`);
    if (failedIds.length) {
      throw new Error(`Re-exporting these ${collectionName} documents to ${newIndexName} failed; sync them by id: ${failedIds.join(", ")}`);
    }
  }

  async syncIndexes() {
    for (const collectionName of searchIndexedCollectionNames) {
      await this.syncIndex(collectionName);
    }
  }

  /**
   * Bring an index in line with Postgres without exporting everything again:
   * export the rows whose document is missing from the index or differs from
   * the one exported (by its sourceHash), and delete the documents whose row is
   * gone. Postgres still builds every document to hash it, but only the hashes
   * and the changed documents leave the database. The first run on an index
   * exported before sourceHash existed exports everything.
   */
  async syncIndex(collectionName: SearchIndexCollectionName) {
    const client = this.client.getClient();
    const collection = getCollection(collectionName) as SearchIndexedCollection;
    const repo = this.getRepoByCollectionName(collectionName);
    const indexName = await this.getExistingAliasTarget(this.getIndexName(collection));
    if (!indexName) {
      throw new Error("Alias is not configured - run `elasticConfigureIndexes`");
    }
    await this.ensureSourceHashMapping(indexName);
    await client.indices.refresh({index: indexName});

    console.log(`Reading the hashes of ${indexName}`);
    const indexedHashes = new Map<string, string | undefined>();
    const indexed = {index: indexName, _source: ["sourceHash"], size: 10000, query: {match_all: {}}};
    for await (const page of client.helpers.scrollSearch<{sourceHash?: string}>(indexed)) {
      for (const hit of page.body.hits.hits) {
        indexedHashes.set(hit._id, hit._source?.sourceHash);
      }
    }

    console.log(`Comparing them with the ${collectionName} in Postgres`);
    const staleIds: string[] = [];
    for (let afterId: string | null = null; ;) {
      const rows: SearchDocumentHash[] = await repo.getSearchDocumentHashes(5000, afterId);
      if (!rows.length) break;
      for (const {_id, sourceHash} of rows) {
        if (isStorableDocumentId(_id) && indexedHashes.get(_id) !== sourceHash) {
          staleIds.push(_id);
        }
        indexedHashes.delete(_id);
      }
      afterId = rows[rows.length - 1]._id;
    }
    const goneIds = [...indexedHashes.keys()];

    console.log(`Exporting ${staleIds.length} documents and deleting ${goneIds.length} from ${indexName}`);
    const totalErrors: OnDropDocument<SearchDocument>[] = [];
    for (const ids of chunk(staleIds, 1000)) {
      const documents: SearchDocument[] = await repo.getSearchDocumentsByIds(ids);
      totalErrors.push(...await this.createDocuments(collection, documents, indexName));
    }
    for (const ids of chunk(goneIds, 1000)) {
      await this.deleteDocuments(indexName, ids);
    }
    if (totalErrors.length) {
      console.error(`${collectionName} indexing errors:`, totalErrors);
      throw new Error(`Sync of ${collectionName} dropped ${totalErrors.length} documents`);
    }
  }

  private async ensureSourceHashMapping(indexName: string) {
    const client = this.client.getClient();
    const mappings = await client.indices.getMapping({index: indexName});
    if (!mappings[indexName]?.mappings.properties?.sourceHash) {
      await client.indices.putMapping({index: indexName, properties: {sourceHash: sourceHashMapping}});
    }
  }

  private async deleteDocuments(indexName: string, ids: string[]) {
    if (!ids.length) return;
    const {errors, items} = await this.client.getClient().bulk({operations: ids.map(id => ({delete: {_index: indexName, _id: id}}))});
    if (errors) {
      const failed = items.filter(item => item.delete?.error).slice(0, 10);
      throw new Error(`Deleting documents from ${indexName} failed: ${JSON.stringify(failed)}`);
    }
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
      sourceHash: sourceHashMapping,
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
