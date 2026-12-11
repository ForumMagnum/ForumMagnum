"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { useLocation, useNavigate } from '@/lib/routeUtil';
import { Link } from '@/lib/reactRouterWrapper';
import { useStyles } from '@/components/hooks/useStyles';
import { useCurrentUserId } from '../common/withUser';
import { useItemsRead } from '../hooks/useRecordPostView';
import SectionTitle from '../common/SectionTitle';
import TabButton from '../common/TabButton';
import AdjustmentsHorizontalIcon from '@heroicons/react/20/solid/AdjustmentsHorizontalIcon';
import Loading from '../vulcan-core/Loading';
import ContentStyles from '../common/ContentStyles';
import type { LibraryData, LibraryViewGroup, LibraryViewItem } from '@/lib/library/libraryTypes';
import { GROUPS, SORTS, SOURCES, libraryViewQuery, type AreaKey, type GroupKey, type SortKey, type SourceKey } from '@/lib/library/libraryModel';
import { createAtlasMap, hoursOf, type AtlasMapHandle, type AtlasViewState, type ListInfo, type ListStage } from './libraryAtlasMap';
import { useLibraryReadingList } from './useLibraryReadingList';
import { libraryAtlasStyles } from './libraryAtlasStyles';

interface Preset { key: string, name: string, s: SourceKey[], g: GroupKey, o: SortKey, a: AreaKey }
const PRESETS: Preset[] = [
  { key: "sequences", name: "All sequences", s: ["curatedSeq", "communitySeq", "core"], g: "topic", o: "size", a: "time" },
  { key: "bestoflesswrong", name: "Best of LessWrong", s: ["bolw"], g: "topic", o: "rank", a: "equal" },
  { key: "years", name: "Best of, by year", s: ["bolw"], g: "year", o: "rank", a: "equal" },
  { key: "curated", name: "Curated posts", s: ["curatedPosts"], g: "year", o: "date", a: "karma" },
  { key: "everything", name: "Everything", s: ["everything", "curatedSeq", "core"], g: "topic", o: "karma", a: "karma" },
];

function presetView(p: Preset): AtlasViewState {
  return { sources: new Set(p.s), group: p.g, sort: p.o, dir: "down", area: p.a, expanded: null, grow: 0 };
}
function activePreset(v: AtlasViewState): Preset | undefined {
  return PRESETS.find(p => p.g === v.group && p.o === v.sort && v.dir === "down" && p.a === v.area
    && p.s.length === v.sources.size && p.s.every(s => v.sources.has(s)));
}
/** The view an address asks for: a preset (?view=), or the parts of one, as the map writes them. */
function viewFromQuery(query: Record<string, string | undefined>): AtlasViewState {
  const preset = PRESETS.find(p => p.key === query.view) ?? PRESETS[0];
  const v = presetView(preset);
  const sources = query.s?.split(",").filter((k): k is SourceKey => SOURCES.some(s => s.key === k));
  if (sources?.length) v.sources = new Set(sources);
  if (query.g && query.g in GROUPS) v.group = query.g as GroupKey;
  if (query.o && query.o in SORTS) v.sort = query.o as SortKey;
  if (query.d === "up") v.dir = "up";
  if (query.a === "time" || query.a === "karma" || query.a === "equal") v.area = query.a;
  v.expanded = query.x ?? null;
  v.grow = v.expanded ? Math.max(0, parseInt(query.more ?? "") || 0) : 0;
  return v;
}

// As the search page's Filters button.
const CustomizeLabel = () => {
  const classes = useStyles(libraryAtlasStyles);
  return <>
    <AdjustmentsHorizontalIcon aria-hidden="true" className={classes.customIcon} />
    <span>Customize</span>
  </>;
};

async function fetchJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

const SHOW_READ_KEY = "library:showRead";
// A work's length as read of all, "23/56 h" and "100/230"; a post's, as its reading time.
const lengthOf = (info: ListInfo | null, minutes: number) => {
  if (!info || info.posts <= 1) return hoursOf(info?.minutes ?? minutes);
  const time = info.minutes >= 60
    ? `${Math.round(info.readMinutes / 60)}/${Math.round(info.minutes / 60)} h`
    : `${Math.round(info.readMinutes)}/${Math.round(info.minutes)} min`;
  return `${time} · ${info.readPosts}/${info.posts}`;
};
// A card of the list is a card of the Best of LessWrong page too, square, with its moves on hover.
const MOVES: Record<ListStage, [ListStage, string][]> = {
  queue: [["reading", "Start"]],
  reading: [["read", "Done"], ["queue", "Later"]],
  read: [["queue", "Again"]],
};

const LibraryAtlasPage = () => {
  const classes = useStyles(libraryAtlasStyles);
  const { query } = useLocation();
  const navigate = useNavigate();
  const currentUserId = useCurrentUserId();
  const { postsRead } = useItemsRead();

  const [view, setView] = useState<AtlasViewState>(() => viewFromQuery(query));
  const [loadingAll, setLoadingAll] = useState(false);
  const [data, setData] = useState<LibraryData | null>(null);
  const [failed, setFailed] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const { list, saveList } = useLibraryReadingList();
  const [showRead, setShowRead] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  // The list's lengths come from the map's pool: drawn again once it is there.
  const [atlasReady, setAtlasReady] = useState(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const crumbsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const atlas = useRef<AtlasMapHandle | null>(null);
  // The map's callbacks read these, so they see the latest without the map being made anew.
  const latest = useRef({ list, readIds, postsRead, currentUserId });
  latest.current = { list, readIds, postsRead, currentUserId };
  const flying = useRef<{ id: string, from: DOMRect | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/library")
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<LibraryData>; })
      .then(d => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!currentUserId) { setReadIds(new Set()); return; }
    let cancelled = false;
    fetch("/api/library/read")
      .then(r => r.json() as Promise<{ postIds: string[] }>)
      .then(d => { if (!cancelled) setReadIds(new Set(d.postIds)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [currentUserId]);

  useEffect(() => {
    setShowRead(localStorage.getItem(SHOW_READ_KEY) === "1");
  }, []);

  useEffect(() => {
    if (!data || !mapRef.current || !panelRef.current || !crumbsRef.current || !listRef.current) return;
    const handle = createAtlasMap(data, view, {
      map: mapRef.current, panel: panelRef.current, crumbs: crumbsRef.current, list: listRef.current,
    }, {
      stageOf: id => latest.current.list.find(e => e.id === id)?.stage,
      isPostRead: id => latest.current.postsRead[id] ?? latest.current.readIds.has(id),
      signedIn: () => !!latest.current.currentUserId,
      toggleList: (entry, from) => {
        const cur = latest.current.list;
        if (cur.some(e => e.id === entry.id)) {
          saveList(cur.filter(e => e.id !== entry.id));
        } else {
          flying.current = { id: entry.id, from };
          saveList([...cur, { ...entry, stage: "queue" }]);
        }
      },
      navigate: url => navigate(url),
      loadView: v => fetchJson<{ groups: LibraryViewGroup[] }>(`/api/library/view?${libraryViewQuery(v)}`).then(r => r.groups),
      loadGroupItems: (v, groupId, offset, limit) => fetchJson<{ items: LibraryViewItem[] }>(
        `/api/library/view?${libraryViewQuery(v)}&${new URLSearchParams({ group: groupId, offset: String(offset), limit: String(limit) })}`,
      ).then(r => r.items),
      onViewChange: (v, loading) => { setView(v); setLoadingAll(loading); },
    });
    atlas.current = handle;
    setAtlasReady(true);
    return () => { handle.destroy(); atlas.current = null; setAtlasReady(false); };
    // The map is made once, when the data is there; it keeps its own view from then on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => { atlas.current?.syncMarks(); }, [list, readIds, postsRead]);

  // A card added from the map flies from where it was to its place in the list.
  useLayoutEffect(() => {
    const f = flying.current;
    flying.current = null;
    if (!f?.from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = cardsRef.current?.querySelector<HTMLElement>(`[data-qid="${CSS.escape(f.id)}"]`);
    const slot = card?.getBoundingClientRect();
    if (!card || !slot) return;
    const src = f.from, ghost = document.createElement("div");
    ghost.className = classes.ghost;
    Object.assign(ghost.style, { left: `${src.left}px`, top: `${src.top}px`, width: `${src.width}px`, height: `${src.height}px`,
      background: card.style.backgroundImage ? `${card.style.backgroundImage} center / cover` : card.style.backgroundColor });
    document.body.appendChild(ghost);
    ghost.animate([{ transform: "none", opacity: .95 },
      { transform: `translate(${slot.left - src.left}px, ${slot.top - src.top}px) scale(${slot.width / src.width}, ${slot.height / src.height})`, opacity: .35 }],
      { duration: 650, easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = () => ghost.remove();
    card.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], { duration: 700 });
  }, [list, classes.ghost]);

  const apply = (changes: Partial<AtlasViewState> & { resetFocus?: boolean }) => void atlas.current?.apply(changes);
  const choosePreset = (p: Preset) => apply({ ...presetView(p), resetFocus: true });
  const toggleSource = (k: SourceKey) => {
    const s = new Set(view.sources);
    if (s.has(k)) s.delete(k); else s.add(k);
    if (s.size) apply({ sources: s });
  };
  const chooseSort = (k: SortKey) => apply(view.sort === k ? { dir: view.dir === "down" ? "up" : "down" } : { sort: k, dir: "down" });

  const moveTo = (id: string, stage: ListStage) => {
    const e = list.find(x => x.id === id);
    if (e) saveList([...list.filter(x => x.id !== id), { ...e, stage }]);
  };
  const toggleShowRead = () => {
    setShowRead(!showRead);
    localStorage.setItem(SHOW_READ_KEY, showRead ? "" : "1");
  };
  // Dragging reorders the row (what you're reading stays in front).
  const dragged = useRef<string | null>(null);
  const onDrop = (overId: string) => {
    const from = dragged.current;
    dragged.current = null;
    if (!from || from === overId) return;
    const moved = list.find(e => e.id === from)!;
    const rest = list.filter(e => e.id !== from);
    rest.splice(rest.findIndex(e => e.id === overId), 0, moved);
    saveList(rest);
  };

  const preset = activePreset(view);
  const ahead = [...list.filter(e => e.stage === "reading"), ...list.filter(e => e.stage === "queue")];
  const done = list.filter(e => e.stage === "read");
  const shownCards = [...ahead, ...(showRead ? done : [])];
  const infoOf = (id: string) => atlasReady ? atlas.current?.listInfo(id) ?? null : null;
  // What is left to read, a part of a work that is on the list too counted once, in its work.
  const minutesLeft = ahead.reduce((a, e) => {
    const i = infoOf(e.id);
    if (i?.partOf && ahead.some(x => x.id === i.partOf!.id)) return a;
    return a + (i ? i.minutes - i.readMinutes : e.minutes || 0);
  }, 0);
  const bestOf = view.sources.size === 1 && view.sources.has("bolw");

  return <AnalyticsContext pageContext="sequencesHome">
    <div className={classes.root}>
      {list.length > 0 && <section className={classes.readingList} aria-label="Your reading list">
        <SectionTitle title="Reading list" titleClassName={classes.readingListTitle} noTopMargin>
          <div className={classes.readingListMeta}>
            {ahead.length > 0
              ? <><span>{ahead.length} to read</span><span>{hoursOf(minutesLeft)}</span></>
              : <span>All read</span>}
            {done.length > 0 && <button
              className={classNames(classes.readToggle, showRead && classes.readToggleOn)}
              onClick={toggleShowRead}
              aria-expanded={showRead}
            >{done.length} read</button>}
          </div>
        </SectionTitle>
        <div className={classes.cards} ref={cardsRef}>
          {shownCards.map(e => { const info = infoOf(e.id); return <div
            key={e.id}
            data-qid={e.id}
            className={classNames(classes.listCard, e.stage === "reading" && classes.listCardReading, e.stage === "read" && classes.listCardRead)}
            style={e.img ? { backgroundImage: `url("${e.img}")` } : { backgroundColor: e.hue }}
            draggable
            onDragStart={ev => { dragged.current = e.id; ev.dataTransfer.effectAllowed = "move"; ev.currentTarget.classList.add(classes.listCardDragging); }}
            onDragEnd={ev => ev.currentTarget.classList.remove(classes.listCardDragging)}
            onDragOver={ev => ev.preventDefault()}
            onDrop={ev => { ev.preventDefault(); onDrop(e.id); }}
          >
            <Link className={classes.listCardBody} to={e.url}>
              {info?.partOf
                ? <span className={classNames(classes.listCardAuthor, classes.listCardPartOf)}>in {info.partOf.title}</span>
                : <span className={classes.listCardAuthor}>{e.author}</span>}
              <span>
                <span className={classes.listCardLength}>{lengthOf(info, e.minutes)}</span>
                <span className={classes.listCardTitle}>{e.title}</span>
              </span>
            </Link>
            <div className={classes.listCardActions}>
              {MOVES[e.stage].map(([stage, label]) => <button key={stage} onClick={() => moveTo(e.id, stage)}>{label}</button>)}
              <button aria-label="Remove" className={classes.listCardRemove} onClick={() => saveList(list.filter(x => x.id !== e.id))}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><path d="M7.5 7.5l9 9M16.5 7.5l-9 9" /></svg>
              </button>
            </div>
          </div>; })}
        </div>
      </section>}

      <div className={classes.head}>
        <SectionTitle title="The Library" titleClassName={classes.title} noTopMargin />
        {loadingAll && <span className={classes.loading}>Loading…</span>}
      </div>
      {bestOf && <ContentStyles contentType="post" className={classes.lede}>
        When posts turn more than a year old, the LessWrong community reviews and votes on how well they have stood the test of time.
        These are the posts that have ranked the highest for all years since 2018. For the years 2018, 2019 and 2020 we also published
        physical books with the results of our annual vote, which you can buy and learn more about <Link to="/books">here</Link>.
      </ContentStyles>}
      <nav className={classes.crumbs} ref={crumbsRef} aria-label="Where you are" hidden />

      <div className={classes.tabs} role="tablist" aria-label="Views">
        {PRESETS.map(p => <TabButton
          key={p.key}
          label={p.name}
          isActive={preset === p}
          onClick={() => choosePreset(p)}
          className={classes.tab}
        />)}
      </div>
      {/* As Links' filter drawer: the toggle holds the row's top-left corner, the controls fold open after it and
          wrap back to the left edge; a ghost of the toggle leads the row so they flow on beside it. */}
      <div className={classes.customRow}>
        <button
          className={classNames(classes.customToggle, (customizing || !preset) && classes.customToggleOn)}
          onClick={() => setCustomizing(!customizing)}
          aria-expanded={customizing}
          aria-controls="library-customize"
        ><CustomizeLabel /></button>
        <div id="library-customize" className={classNames(classes.drawer, customizing && classes.drawerOpen)} inert={!customizing}>
          <div className={classes.drawerInner}>
            <div className={classes.custom}>
              <span className={classNames(classes.customToggle, classes.toggleGhost)} aria-hidden><CustomizeLabel /></span>
              <div className={classes.controlGroup} role="group" aria-label="Show">
                <span className={classes.controlLabel}>Show</span>
                {SOURCES.map(s => <TabButton key={s.key} label={s.name} description={s.note} isActive={view.sources.has(s.key)}
                  onClick={() => toggleSource(s.key)}
                  className={classNames(classes.tab, classes.showTab, view.sources.has(s.key) && classes.showTabOn)} />)}
              </div>
              <div className={classes.controlGroup} role="group" aria-label="Group by">
                <span className={classes.controlLabel}>Group</span>
                {Object.entries(GROUPS).map(([k, g]) => <TabButton key={k} label={g.label} isActive={view.group === k}
                  onClick={() => view.group !== k && apply({ group: k as GroupKey })} className={classes.tab} showTooltip={false} />)}
              </div>
              <div className={classes.controlGroup} role="group" aria-label="Sort by">
                <span className={classes.controlLabel}>Sort</span>
                {Object.entries(SORTS).filter(([k]) => k !== "rank" || view.sources.has("bolw")).map(([k, s]) =>
                  <TabButton key={k} label={view.sort === k ? `${s.label} ${view.dir === "up" ? "↑" : "↓"}` : s.label} isActive={view.sort === k}
                    onClick={() => chooseSort(k as SortKey)} className={classes.tab} showTooltip={false} />)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={classes.atlas}>
        <div className={classNames(classes.map, !currentUserId && classes.mapSignedOut)} ref={mapRef} tabIndex={0} aria-label="The Library, as a map">
          {!data && !failed && <Loading />}
          {failed && <div className={classes.loading}>The Library couldn't be loaded. Reload the page to try again.</div>}
        </div>
        <aside className={classes.panel} ref={panelRef} aria-live="polite" />
      </div>
      <section className={classes.list} ref={listRef} aria-label="What is in view" />
    </div>
  </AnalyticsContext>;
};

export default LibraryAtlasPage;
