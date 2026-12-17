import type { Document, Extension, onListenPayload, onLoadDocumentPayload, onStoreDocumentPayload } from '@hocuspocus/server';
import { Pool } from 'pg';
import * as Y from 'yjs';
import crypto from 'crypto';
import { parseDocumentName } from '../documentNames';

interface PostgresExtensionConfig {
  connectionString: string;
}

interface StoredDocument {
  index: number;
  version: string;
  yjsState: Buffer;
}

// Hocuspocus broadcasts updates with a null origin to connected clients
// without scheduling a write back to the database.
export const POSTGRES_TRANSACTION_ORIGIN = null;

// Generate a random ID compatible with ForumMagnum's ID format (17 chars alphanumeric)
function generateId(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTWXYZabcdefghijkmnopqrstuvwxyz';
  let result = '';
  const randomBytes = crypto.randomBytes(17);
  for (let i = 0; i < 17; i++) {
    result += chars[randomBytes[i] % chars.length];
  }
  return result;
}

export class PostgresExtension implements Extension {
  private pool: Pool;
  private versions = new WeakMap<Document, string>();
  private refreshTimer?: NodeJS.Timeout;

  constructor(config: PostgresExtensionConfig) {
    this.pool = new Pool({
      connectionString: config.connectionString,
      max: 20,
      idleTimeoutMillis: 30000,
    });
  }

  async onListen({ instance }: onListenPayload): Promise<void> {
    let refreshing = false;
    this.refreshTimer = setInterval(async () => {
      if (refreshing || !instance.documents.size) return;
      refreshing = true;
      try {
        await this.refreshDocuments([...instance.documents.values()]);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('[PostgresExtension] Error refreshing active documents', error);
      } finally {
        refreshing = false;
      }
    }, 2000);
  }

  async onLoadDocument({ document }: onLoadDocumentPayload): Promise<void> {
    await this.refreshDocuments([document]);
  }

  async refreshDocuments(documents: Document[]): Promise<void> {
    const names = documents.map(document => parseDocumentName(document.name));
    const versions = documents.map(document => this.versions.get(document));
    // A Yjs state vector doesn't change on a deletion. Use the PostgreSQL
    // row version for both change detection and conditional writes.
    const { rows } = await this.pool.query<StoredDocument>(`
      SELECT (requested.ordinality - 1)::int AS index, d.xmin::text AS version, d."yjsState"
      FROM unnest($1::text[], $2::text[], $3::text[]) WITH ORDINALITY AS requested(collection, id, version, ordinality)
      JOIN "YjsDocuments" d ON d."documentId" = requested.id AND d."collectionName" = requested.collection
      WHERE d.xmin::text IS DISTINCT FROM requested.version
    `, [names.map(name => name.collectionName), names.map(name => name.documentId), versions]);

    for (const { index, version, yjsState } of rows) {
      const document = documents[index];
      if (document.isDestroyed || this.versions.get(document) !== versions[index]) continue;
      Y.applyUpdate(document, yjsState, POSTGRES_TRANSACTION_ORIGIN);
      this.versions.set(document, version);
    }
  }

  async onStoreDocument({ documentName, document }: onStoreDocumentPayload): Promise<void> {
    const { collectionName, documentId } = parseDocumentName(documentName);
    while (true) {
      const version = this.versions.get(document);
      const state = Y.encodeStateAsUpdate(document);
      const stateVector = Y.encodeStateVector(document);
      const { rows } = await this.pool.query<{ version: string }>(`
        INSERT INTO "YjsDocuments" ("_id", "collectionName", "documentId", "yjsState", "yjsStateVector", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        ON CONFLICT ("documentId") DO UPDATE SET
          "yjsState" = EXCLUDED."yjsState",
          "yjsStateVector" = EXCLUDED."yjsStateVector",
          "updatedAt" = NOW()
        WHERE "YjsDocuments"."collectionName" = EXCLUDED."collectionName" AND "YjsDocuments".xmin::text = $6
        RETURNING xmin::text AS version
      `, [generateId(), collectionName, documentId, state, stateVector, version]);
      if (rows.length) {
        this.versions.set(document, rows[0].version);
        return;
      }

      await this.refreshDocuments([document]);
      if (this.versions.get(document) === version) {
        throw new Error(`[PostgresExtension] Could not load conflicting version of ${documentName}`);
      }
    }
  }

  async onDestroy(): Promise<void> {
    clearInterval(this.refreshTimer);
    await this.pool.end();
  }
}
