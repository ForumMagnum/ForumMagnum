"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { isLibraryReadingListStage } from "@/lib/collections/libraryReadingListItems/constants";
import { useCurrentUserId } from "../common/withUser";
import type { ListEntryDraft, ListStage } from "./libraryAtlasMap";

export interface ListEntry extends ListEntryDraft { stage: ListStage }

interface StoredRow { _id: string, stage: ListStage, order: number }

interface SyncPlan {
  creates: { entry: ListEntry, order: number }[]
  updates: { _id: string, stage: ListStage, order: number }[]
  removals: string[]
}

const LIST_KEY = "library:readingList";
const MIN_ORDER_GAP = 1e-6;

const LibraryReadingListQuery = gql(`
  query LibraryReadingList {
    libraryReadingListItems(selector: { myLibraryReadingList: {} }) {
      results {
        ...LibraryReadingListItemsFragment
      }
    }
  }
`);

const CreateLibraryReadingListItemMutation = gql(`
  mutation createLibraryReadingListItem($data: CreateLibraryReadingListItemDataInput!) {
    createLibraryReadingListItem(data: $data) {
      data {
        ...LibraryReadingListItemsFragment
      }
    }
  }
`);

const UpdateLibraryReadingListItemMutation = gql(`
  mutation updateLibraryReadingListItem($selector: SelectorInput!, $data: UpdateLibraryReadingListItemDataInput!) {
    updateLibraryReadingListItem(selector: $selector, data: $data) {
      data {
        ...LibraryReadingListItemsFragment
      }
    }
  }
`);

function entryOfRow(row: LibraryReadingListItemsFragment): ListEntry {
  const { itemId, stage, kind, title, url, minutes, author, img, hue } = row;
  if (itemId === null || !isLibraryReadingListStage(stage) || kind === null || title === null || url === null || minutes === null || hue === null) {
    throw new Error(`Reading list item ${row._id} is missing fields`);
  }
  return { id: itemId, stage, kind, title, url, minutes, author, img, hue };
}

function storedRowOf(row: LibraryReadingListItemsFragment): StoredRow {
  if (!isLibraryReadingListStage(row.stage) || row.order === null) {
    throw new Error(`Reading list item ${row._id} is missing fields`);
  }
  return { _id: row._id, stage: row.stage, order: row.order };
}

function readStoredList(): ListEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LIST_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function longestIncreasingIndices(values: (number | undefined)[]): Set<number> {
  const tails: number[] = [];
  const prev: number[] = [];
  values.forEach((v, i) => {
    if (v === undefined) return;
    let lo = 0, hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (values[tails[mid]]! < v) lo = mid + 1; else hi = mid;
    }
    prev[i] = lo > 0 ? tails[lo - 1] : -1;
    tails[lo] = i;
  });
  const kept = new Set<number>();
  for (let i = tails.length ? tails[tails.length - 1] : -1; i >= 0; i = prev[i]) kept.add(i);
  return kept;
}

/**
 * The order of each entry: the items whose stored orders are already in sequence keep them, the
 * others get orders spaced between their kept neighbours, so a move changes one row, not the rows after it.
 */
function ordersFor(list: ListEntry[], rows: Map<string, StoredRow>): number[] {
  const stored = list.map(e => rows.get(e.id)?.order);
  const kept = longestIncreasingIndices(stored);
  const orders = list.map((_, i) => kept.has(i) ? stored[i]! : NaN);
  let start = 0;
  while (start < list.length) {
    if (kept.has(start)) { start++; continue; }
    let end = start;
    while (end < list.length && !kept.has(end)) end++;
    const count = end - start;
    const below = start > 0 ? orders[start - 1] : undefined;
    const above = end < list.length ? orders[end] : undefined;
    const low = below ?? ((above ?? count) - count - 1);
    const high = above ?? (low + count + 1);
    const step = (high - low) / (count + 1);
    if (step < MIN_ORDER_GAP) return list.map((_, i) => i);
    for (let j = 0; j < count; j++) orders[start + j] = low + (step * (j + 1));
    start = end;
  }
  return orders;
}

function planSync(list: ListEntry[], rows: Map<string, StoredRow>): SyncPlan {
  const orders = ordersFor(list, rows);
  const listed = new Set(list.map(e => e.id));
  return {
    creates: list.flatMap((entry, i) => rows.has(entry.id) ? [] : [{ entry, order: orders[i] }]),
    updates: list.flatMap((entry, i) => {
      const row = rows.get(entry.id);
      return row && (row.stage !== entry.stage || row.order !== orders[i]) ? [{ _id: row._id, stage: entry.stage, order: orders[i] }] : [];
    }),
    removals: [...rows].filter(([itemId]) => !listed.has(itemId)).map(([, row]) => row._id),
  };
}

function syncModeOf(signedIn: boolean, failed: boolean, loaded: boolean): "local" | "loading" | "server" {
  if (!signedIn || failed) return "local";
  return loaded ? "server" : "loading";
}

/**
 * On the server when signed in, in localStorage when signed out or when the server's list can't be read.
 * The list changes at once; the server follows, one round of writes at a time.
 */
export function useLibraryReadingList(): { list: ListEntry[], saveList: (next: ListEntry[]) => void } {
  const currentUserId = useCurrentUserId();
  const { data, error } = useQuery(LibraryReadingListQuery, { skip: !currentUserId });
  const [createItem] = useMutation(CreateLibraryReadingListItemMutation);
  const [updateItem] = useMutation(UpdateLibraryReadingListItemMutation);

  const results = data?.libraryReadingListItems?.results;
  const mode = syncModeOf(!!currentUserId, !!error, !!results);
  const [entries, setEntries] = useState<ListEntry[] | null>(null);
  const fromServer = useMemo(() => results?.map(entryOfRow), [results]);
  const list = entries ?? fromServer ?? [];

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const mutations = useRef({ createItem, updateItem });
  mutations.current = { createItem, updateItem };
  const desired = useRef<ListEntry[]>([]);
  const rows = useRef(new Map<string, StoredRow>());
  const syncing = useRef<Promise<void> | null>(null);
  const loadedFor = useRef<string | null>(null);

  const sync = useCallback(() => {
    const run = async () => {
      for (;;) {
        const { creates, updates, removals } = planSync(desired.current, rows.current);
        if (!creates.length && !updates.length && !removals.length) return;
        const { createItem, updateItem } = mutations.current;
        const written = await Promise.all([
          ...creates.map(({ entry: { id, stage, kind, title, url, minutes, author, img, hue }, order }) =>
            createItem({ variables: { data: { itemId: id, stage, order, kind, title, url, minutes, author, img, hue } } })
              .then(r => r.data?.createLibraryReadingListItem?.data)),
          ...updates.map(({ _id, stage, order }) =>
            updateItem({ variables: { selector: { _id }, data: { stage, order } } })
              .then(r => r.data?.updateLibraryReadingListItem?.data)),
          ...removals.map(_id =>
            updateItem({ variables: { selector: { _id }, data: { deleted: true } } })
              .then(r => r.data?.updateLibraryReadingListItem?.data)),
        ]);
        for (const row of written) {
          if (!row?.itemId) throw new Error("A reading list write came back empty");
          if (row.deleted) rows.current.delete(row.itemId);
          else rows.current.set(row.itemId, storedRowOf(row));
        }
      }
    };
    syncing.current ??= run().finally(() => { syncing.current = null; });
    return syncing.current;
  }, []);

  const saveList = useCallback((next: ListEntry[]) => {
    setEntries(next);
    desired.current = next;
    if (modeRef.current === "local") localStorage.setItem(LIST_KEY, JSON.stringify(next));
    if (modeRef.current === "server") void sync();
  }, [sync]);

  useEffect(() => {
    if (mode !== "local") return;
    const stored = readStoredList();
    loadedFor.current = null;
    rows.current = new Map();
    desired.current = stored;
    setEntries(stored);
  }, [mode]);

  useEffect(() => {
    if (!currentUserId || !results || !fromServer || loadedFor.current === currentUserId) return;
    loadedFor.current = currentUserId;
    rows.current = new Map(results.map((r, i) => [fromServer[i].id, storedRowOf(r)]));
    // Added while the server's list was loading, or kept in this browser while signed out.
    const pending = [...desired.current, ...readStoredList()];
    const added = pending.filter((e, i) => !rows.current.has(e.id) && pending.findIndex(p => p.id === e.id) === i);
    const merged = [...fromServer, ...added];
    setEntries(merged);
    desired.current = merged;
    void sync().then(() => localStorage.removeItem(LIST_KEY));
  }, [currentUserId, results, fromServer, sync]);

  return { list, saveList };
}
