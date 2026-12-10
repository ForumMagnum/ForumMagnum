import { AREAS, buildPool, group, select, toViewItem, type AtlasNode, type LibraryView } from "@/lib/library/libraryModel";
import type { LibraryViewGroup, LibraryViewItem } from "@/lib/library/libraryTypes";
import { getLibraryAllPosts, getLibraryData } from "./libraryData";

const MAX_CACHED_VIEWS = 64;

let pooled: { data: object, all: object, pool: Map<string, AtlasNode> } | null = null;
const views = new Map<string, { pool: Map<string, AtlasNode>, groups: AtlasNode[] }>();

async function getPool(): Promise<Map<string, AtlasNode>> {
  const [data, all] = await Promise.all([getLibraryData(), getLibraryAllPosts()]);
  if (!pooled || pooled.data !== data || pooled.all !== all) {
    pooled = { data, all, pool: buildPool(data, all) };
  }
  return pooled.pool;
}

/** A view's groups with all their items, sorted; the latest views are kept until the data is rebuilt. */
async function getGroups(view: LibraryView, key: string): Promise<AtlasNode[]> {
  const pool = await getPool();
  const cached = views.get(key);
  if (cached?.pool === pool) {
    views.delete(key);
    views.set(key, cached);
    return cached.groups;
  }
  const groups = group(select(pool, view.sources), view.group, view.sort, view.sources, view.area, view.dir);
  views.set(key, { pool, groups });
  if (views.size > MAX_CACHED_VIEWS) {
    views.delete(views.keys().next().value!);
  }
  return groups;
}

export async function getLibraryView(view: LibraryView, key: string, limit: number): Promise<LibraryViewGroup[]> {
  const areaOf = AREAS[view.area].of;
  return (await getGroups(view, key)).map(g => ({
    id: g.id,
    title: g.title,
    hue: g.hue ?? null,
    art: g.art ?? null,
    topic: g.topic ?? null,
    groupYear: g.groupYear ?? null,
    total: g.children!.length,
    areaTotal: g.children!.reduce((a, c) => a + areaOf(c), 0),
    items: g.children!.slice(0, limit).map(toViewItem),
  }));
}

export async function getLibraryViewItems(view: LibraryView, key: string, groupId: string, offset: number, limit: number): Promise<LibraryViewItem[]> {
  const g = (await getGroups(view, key)).find(x => x.id === groupId);
  return g ? g.children!.slice(offset, offset + limit).map(toViewItem) : [];
}
