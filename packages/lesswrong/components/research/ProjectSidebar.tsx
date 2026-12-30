"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useMessages } from '@/components/common/withMessages';
import { useMutation } from '@apollo/client/react';
import { useNavigate } from '../../lib/routeUtil';
import Loading from '../vulcan-core/Loading';
import ForumIcon from '../common/ForumIcon';
import { PanelRightIcon } from './PanelRightIcon';
import { ResearchIconPicker } from './ResearchIconPicker';
import { ResearchItemIcon } from './researchIconSet';
import { ProjectSidebarQuery } from './projectSidebarQuery';
import { ResearchEnvironmentsByProjectQuery } from './researchEnvironmentsQuery';
import { RESEARCH_SCROLLBARS_CLASSES, RESEARCH_EYEBROW_CLASSES, RESEARCH_COMPACT_ROW_CLASSES } from '@/components/research/researchSharedStyles';

interface ProjectSidebarProps {
  projectId: string;
  activeDocumentId: string | null;
  onSelectDocument: (documentId: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onOpenConversationChat: (conversationId: string) => void;
  onStartNewConversation: () => void;
  onCollapse: () => void;
}

const CreateResearchDocumentMutation = gql(`
  mutation CreateResearchDocumentSidebar($projectId: String!, $title: String) {
    createResearchDocument(data: { projectId: $projectId, title: $title }) {
      data {
        _id
        title
        createdAt
      }
    }
  }
`);

const RenameResearchDocumentMutation = gql(`
  mutation RenameResearchDocumentSidebar($id: String!, $title: String) {
    updateResearchDocument(selector: { _id: $id }, data: { title: $title }) {
      data {
        _id
        title
      }
    }
  }
`);

const RenameResearchConversationMutation = gql(`
  mutation RenameResearchConversationSidebar($id: String!, $title: String) {
    updateResearchConversation(selector: { _id: $id }, data: { title: $title }) {
      data {
        _id
        title
      }
    }
  }
`);

const SetResearchDocumentIconMutation = gql(`
  mutation SetResearchDocumentIcon($id: String!, $icon: String) {
    updateResearchDocument(selector: { _id: $id }, data: { icon: $icon }) {
      data {
        _id
        icon
      }
    }
  }
`);

const SetResearchConversationIconMutation = gql(`
  mutation SetResearchConversationIcon($id: String!, $icon: String) {
    updateResearchConversation(selector: { _id: $id }, data: { icon: $icon }) {
      data {
        _id
        icon
      }
    }
  }
`);

const ReorderResearchDocumentsMutation = gql(`
  mutation ReorderResearchDocuments($projectId: String!, $orderedIds: [String!]!) {
    reorderResearchDocuments(projectId: $projectId, orderedIds: $orderedIds) {
      success
    }
  }
`);

const RenameResearchEnvironmentMutation = gql(`
  mutation RenameResearchEnvironmentSidebar($id: String!, $label: String!) {
    updateResearchEnvironment(selector: { _id: $id }, data: { label: $label }) {
      data {
        _id
        label
      }
    }
  }
`);

const ArchiveResearchDocumentMutation = gql(`
  mutation ArchiveResearchDocument($id: String!, $archived: Boolean!) {
    updateResearchDocument(selector: { _id: $id }, data: { archived: $archived }) {
      data {
        _id
        archived
      }
    }
  }
`);

const ArchiveResearchConversationMutation = gql(`
  mutation ArchiveResearchConversation($id: String!, $archived: Boolean!) {
    updateResearchConversation(selector: { _id: $id }, data: { archived: $archived }) {
      data {
        _id
        archived
      }
    }
  }
`);

const ArchiveResearchEnvironmentMutation = gql(`
  mutation ArchiveResearchEnvironment($id: String!, $archived: Boolean!) {
    updateResearchEnvironment(selector: { _id: $id }, data: { archived: $archived }) {
      data {
        _id
        archived
      }
    }
  }
`);

const SidebarStatusesQuery = gql(`
  query ResearchConversationSidebarStatuses($projectId: String!) {
    researchConversationSidebarStatuses(projectId: $projectId) {
      conversationId
      turnActive
      lastActivityAt
      lastReadAt
    }
  }
`);

const STATUS_POLL_MS = 10_000;

interface SidebarConversationStatus {
  turnActive: boolean;
  unread: boolean;
}

function deriveConversationStatus(status: {
  turnActive: boolean;
  lastActivityAt: Date | string | null;
  lastReadAt: Date | string | null;
}): SidebarConversationStatus {
  // Null lastReadAt = never stamped (pre-feature conversations) — treat as
  // read so the whole sidebar doesn't light up on ship.
  const unread = !status.turnActive
    && !!status.lastReadAt
    && !!status.lastActivityAt
    && new Date(status.lastActivityAt).valueOf() > new Date(status.lastReadAt).valueOf();
  return { turnActive: status.turnActive, unread };
}

const SECTION_HEADER_CLASSES = "flex items-center justify-between px-2 pt-0 pb-[3px]";
const ICON_BUTTON_CLASSES = "flex size-[22px] flex-none cursor-pointer items-center justify-center rounded-[6px] border-none bg-transparent p-0 text-dim hover:bg-research-warm/6 hover:text-primary";
const LIST_CLASSES = "m-0 flex list-none flex-col gap-px p-0";
const ITEM_STATIC_CLASSES = "cursor-default hover:bg-transparent";
const ITEM_ICON_CLASSES = "flex-none text-dim [--icon-size:13px]";
const ITEM_LABEL_CLASSES = "ProjectSidebar-itemLabel min-w-0 flex-1 truncate";
const ITEM_EDIT_BUTTON_CLASSES = "hidden size-[18px] flex-none cursor-pointer items-center justify-center rounded-[6px] border-none bg-transparent p-0 text-dim group-hover/item:flex hover:bg-research-warm/8 hover:text-primary";
const EMPTY_CLASSES = "px-2 py-1 text-[12px] text-dim italic";

// Leading icon slot for the (non-interactive) archived rows — matches the
// 18px footprint of the live rows' emoji-picker trigger, minus the button
// affordances.
const ROW_ICON_STATIC_CLASSES = "flex size-[18px] flex-none items-center justify-center text-dim";

const ProjectSidebar = ({
  projectId,
  activeDocumentId,
  onSelectDocument,
  onSelectConversation,
  onOpenConversationChat,
  onStartNewConversation,
  onCollapse,
}: ProjectSidebarProps) => {
  const navigate = useNavigate();
  const { flash } = useMessages();
  const [creatingDoc, setCreatingDoc] = useState(false);

  const { data, loading, refetch } = useQuery(ProjectSidebarQuery, {
    variables: { projectId },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const { data: statusData } = useQuery(SidebarStatusesQuery, {
    variables: { projectId },
    pollInterval: STATUS_POLL_MS,
  });
  const statusByConversation = useMemo(() => {
    const map = new Map<string, SidebarConversationStatus>();
    for (const status of statusData?.researchConversationSidebarStatuses ?? []) {
      map.set(status.conversationId, deriveConversationStatus(status));
    }
    return map;
  }, [statusData]);

  const [createDocument] = useMutation(CreateResearchDocumentMutation);
  const [renameDocument] = useMutation(RenameResearchDocumentMutation);
  const [renameConversation] = useMutation(RenameResearchConversationMutation);
  const [renameEnvironment] = useMutation(RenameResearchEnvironmentMutation);
  const [setDocumentIcon] = useMutation(SetResearchDocumentIconMutation);
  const [setConversationIcon] = useMutation(SetResearchConversationIconMutation);
  const [reorderDocuments] = useMutation(ReorderResearchDocumentsMutation);
  const [archiveDocument] = useMutation(ArchiveResearchDocumentMutation);
  const [archiveConversation] = useMutation(ArchiveResearchConversationMutation);
  const [archiveEnvironment] = useMutation(ArchiveResearchEnvironmentMutation);

  // Whether the bottom "Archived" drawer is expanded.
  const [archivedOpen, setArchivedOpen] = useState(false);

  const [iconEditor, setIconEditor] = useState<
    { kind: 'document' | 'conversation'; id: string; anchor: { left: number; bottom: number } } | null
  >(null);

  const [documentOrderOverride, setDocumentOrderOverride] = useState<string[] | null>(null);
  useEffect(() => { setDocumentOrderOverride(null); }, [projectId]);
  const latestReorderRef = useRef<string[] | null>(null);

  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const { data: environmentsData, refetch: refetchEnvironments } = useQuery(ResearchEnvironmentsByProjectQuery, {
    variables: { projectId },
    fetchPolicy: 'cache-and-network',
  });
  const snapshots = environmentsData?.researchEnvironments?.results ?? [];
  const archivedSnapshots = environmentsData?.archivedEnvironments?.results ?? [];

  const project = data?.researchProject?.result;
  const documents = useMemo(() => {
    const list = [...(data?.researchDocuments?.results ?? [])];
    list.sort((a, b) => {
      const ao = a.sortOrder ?? Infinity;
      const bo = b.sortOrder ?? Infinity;
      if (ao !== bo) return ao - bo;
      const at = a.createdAt ? new Date(a.createdAt).valueOf() : 0;
      const bt = b.createdAt ? new Date(b.createdAt).valueOf() : 0;
      return at - bt;
    });
    if (!documentOrderOverride) return list;
    const byId = new Map(list.map((d) => [d._id, d]));
    const ordered = documentOrderOverride.map((id) => byId.get(id)).filter((d): d is typeof list[number] => !!d);
    const coveredIds = new Set(documentOrderOverride);
    for (const d of list) if (!coveredIds.has(d._id)) ordered.push(d);
    return ordered;
  }, [data?.researchDocuments?.results, documentOrderOverride]);
  const documentIds = useMemo(() => documents.map((d) => d._id), [documents]);

  const handleDocumentDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = documentIds.indexOf(String(active.id));
    const newIndex = documentIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const newOrder = arrayMove(documentIds, oldIndex, newIndex);
    setDocumentOrderOverride(newOrder);
    latestReorderRef.current = newOrder;
    try {
      await reorderDocuments({ variables: { projectId, orderedIds: newOrder } });
      // Pull the persisted sortOrders into the cache before dropping the
      // override, so the list doesn't flash back to the stale order.
      await refetch();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[research] document reorder failed', err);
      flash({ messageString: 'Failed to save the new document order.', type: 'error' });
    } finally {
      // A newer drag may have started while this one persisted — only the
      // latest drag clears (or reverts) the override.
      if (latestReorderRef.current === newOrder) {
        setDocumentOrderOverride(null);
        latestReorderRef.current = null;
      }
    }
  }, [documentIds, reorderDocuments, projectId, refetch, flash]);

  const handleSetIcon = useCallback(async (kind: 'document' | 'conversation', id: string, icon: string | null) => {
    setIconEditor(null);
    if (kind === 'document') await setDocumentIcon({ variables: { id, icon } });
    else await setConversationIcon({ variables: { id, icon } });
  }, [setDocumentIcon, setConversationIcon]);

  const conversations = useMemo(() => {
    const list = [...(data?.researchConversations?.results ?? [])];
    list.sort((a, b) => {
      const aTime = a.lastActivityAt ? new Date(a.lastActivityAt).valueOf() : 0;
      const bTime = b.lastActivityAt ? new Date(b.lastActivityAt).valueOf() : 0;
      return bTime - aTime;
    });
    return list;
  }, [data?.researchConversations?.results]);

  // Archived items feed the bottom drawer. Most-recently-touched first, so a
  // just-archived item lands at the top of its group.
  const archivedDocuments = useMemo(() => {
    const list = [...(data?.archivedDocuments?.results ?? [])];
    list.sort((a, b) => {
      const at = a.createdAt ? new Date(a.createdAt).valueOf() : 0;
      const bt = b.createdAt ? new Date(b.createdAt).valueOf() : 0;
      return bt - at;
    });
    return list;
  }, [data?.archivedDocuments?.results]);
  const archivedConversations = useMemo(() => {
    const list = [...(data?.archivedConversations?.results ?? [])];
    list.sort((a, b) => {
      const at = a.lastActivityAt ? new Date(a.lastActivityAt).valueOf() : 0;
      const bt = b.lastActivityAt ? new Date(b.lastActivityAt).valueOf() : 0;
      return bt - at;
    });
    return list;
  }, [data?.archivedConversations?.results]);
  const archivedCount = archivedDocuments.length + archivedConversations.length + archivedSnapshots.length;

  const handleRenameDocument = async (id: string, title: string | null) => {
    await renameDocument({ variables: { id, title } });
  };
  const handleRenameConversation = async (id: string, title: string | null) => {
    await renameConversation({ variables: { id, title } });
  };
  const handleRenameSnapshot = async (id: string, label: string | null) => {
    if (!label) return;
    await renameEnvironment({ variables: { id, label } });
  };

  // Archive/restore just flips the `archived` flag; the item then moves
  // between the main lists and the bottom drawer on the next refetch (both
  // active and archived lists come from the same query).
  const handleArchiveDocument = async (id: string, archived: boolean) => {
    await archiveDocument({ variables: { id, archived } });
    await refetch();
    if (archived && id === activeDocumentId) {
      const remaining = documents.filter((doc) => doc._id !== id);
      const archivedIndex = documents.findIndex((doc) => doc._id === id);
      const next = remaining[
        Math.min(Math.max(archivedIndex, 0), remaining.length - 1)
      ];
      if (next) onSelectDocument(next._id);
      else navigate('/research');
    }
  };
  const handleArchiveConversation = async (id: string, archived: boolean) => {
    await archiveConversation({ variables: { id, archived } });
    await refetch();
  };
  const handleArchiveSnapshot = async (id: string, archived: boolean) => {
    await archiveEnvironment({ variables: { id, archived } });
    await refetchEnvironments();
  };

  const handleNewDocument = async () => {
    if (creatingDoc) return;
    setCreatingDoc(true);
    try {
      const result = await createDocument({ variables: { projectId, title: null } });
      const created = result.data?.createResearchDocument?.data;
      if (created) {
        onSelectDocument(created._id);
      }
      await refetch();
    } finally {
      setCreatingDoc(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="box-border flex min-h-10 flex-none items-center gap-1 py-2 pr-2 pl-2.5">
        <button
          type="button"
          className={ICON_BUTTON_CLASSES}
          onClick={() => navigate('/research')}
          title="All projects"
          aria-label="All projects"
        >
          <ForumIcon icon="ChevronLeft" className="[--icon-size:14px]" />
        </button>
        <h2 className="m-0 min-w-0 flex-1 truncate font-serif text-[15px] font-semibold text-primary">{project?.title ?? (loading ? 'Loading…' : 'Project')}</h2>
        <button
          type="button"
          className={ICON_BUTTON_CLASSES}
          onClick={onCollapse}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          <ForumIcon icon="ChevronDoubleLeft" className="[--icon-size:14px]" />
        </button>
      </div>
      <div className={classNames(RESEARCH_SCROLLBARS_CLASSES, "flex-1 overflow-y-auto px-1.5 pt-0 pb-6")}>
        <div className="pt-3.5">
          <div className={classNames(RESEARCH_EYEBROW_CLASSES, SECTION_HEADER_CLASSES)}>
            <span>Documents</span>
            <button
              className={ICON_BUTTON_CLASSES}
              onClick={handleNewDocument}
              disabled={creatingDoc}
              title="New document"
              aria-label="New document"
            >
              <ForumIcon icon="PlusSmall" className="[--icon-size:14px]" />
            </button>
          </div>
          {loading && documents.length === 0 ? <Loading /> : null}
          {/* Stable id: dnd-kit's auto-incremented one differs between SSR and
              client, tripping a hydration-mismatch warning on aria-describedby. */}
          <DndContext id="project-documents-dnd" sensors={dndSensors} collisionDetection={closestCenter} onDragEnd={handleDocumentDragEnd}>
            <SortableContext items={documentIds} strategy={verticalListSortingStrategy}>
              <ul className={LIST_CLASSES}>
                {documents.map((doc) => (
                  <SortableDocumentRow
                    key={doc._id}
                    doc={doc}
                    active={doc._id === activeDocumentId}
                    onSelect={() => onSelectDocument(doc._id)}
                    onRename={(next) => handleRenameDocument(doc._id, next)}
                    onEditIcon={(anchor) => setIconEditor({ kind: 'document', id: doc._id, anchor })}
                    onArchive={() => handleArchiveDocument(doc._id, true)}
                  />
                ))}
                {!loading && documents.length === 0 ? (
                  <li className={EMPTY_CLASSES}>No documents yet</li>
                ) : null}
              </ul>
            </SortableContext>
          </DndContext>
        </div>
        <div className="pt-3.5">
          <div className={classNames(RESEARCH_EYEBROW_CLASSES, SECTION_HEADER_CLASSES)}>
            <span>Conversations</span>
            <button
              className={ICON_BUTTON_CLASSES}
              onClick={onStartNewConversation}
              title="New conversation"
              aria-label="New conversation"
            >
              <ForumIcon icon="PlusSmall" className="[--icon-size:14px]" />
            </button>
          </div>
          {loading && conversations.length === 0 ? <Loading /> : null}
          {!loading && conversations.length === 0 ? (
            <div className={EMPTY_CLASSES}>No conversations yet</div>
          ) : null}
          <ul className={LIST_CLASSES}>
            {conversations.map((conv) => {
              const status = statusByConversation.get(conv._id);
              return (
              <li key={conv._id}>
                <div
                  className={classNames(
                    "group/item box-border flex min-h-[26px] w-full cursor-pointer items-center gap-[7px] overflow-hidden rounded-[8px] border-none bg-transparent px-2 py-[3px] text-left font-research-sans text-[13px] leading-[1.3] whitespace-nowrap text-primary transition-[background-color,color] duration-120 ease-standard hover:bg-research-warm/5",
                    status?.unread && "[&_.ProjectSidebar-itemLabel]:font-semibold [&_.ProjectSidebar-itemLabel]:text-primary",
                  )}
                  onClick={() => onSelectConversation(conv._id)}
                  role="button"
                  tabIndex={0}
                >
                  {status?.turnActive ? (
                    <span
                      className="flex w-[13px] flex-none animate-[researchPulse_1.4s_ease-in-out_infinite] items-center justify-center before:size-2 before:rounded-full before:bg-primary-main"
                      title="Agent is working"
                      aria-label="Agent is working"
                    />
                  ) : (
                    <SidebarRowIcon
                      icon={conv.icon ?? null}
                      defaultIcon="ChatBubbleLeftRight"
                      unread={!!status?.unread}
                      label="Set conversation icon"
                      onEdit={(anchor) => setIconEditor({ kind: 'conversation', id: conv._id, anchor })}
                    />
                  )}
                  <EditableTitle
                    title={conv.title ?? null}
                    placeholder="Untitled conversation"
                    onRename={(next) => handleRenameConversation(conv._id, next)}
                  />
                  <button
                    type="button"
                    className={ITEM_EDIT_BUTTON_CLASSES}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenConversationChat(conv._id);
                    }}
                    title="Open in side panel"
                    aria-label="Open in side panel"
                  >
                    <PanelRightIcon className="block text-[13px]" />
                  </button>
                  <RowArchiveButton
                    archived={false}
                    onToggle={() => handleArchiveConversation(conv._id, true)}
                  />
                </div>
              </li>
              );
            })}
          </ul>
        </div>
        {snapshots.length > 0 ? (
          <div className="pt-3.5">
            <div className={classNames(RESEARCH_EYEBROW_CLASSES, SECTION_HEADER_CLASSES)}>
              <span>Snapshots</span>
            </div>
            <ul className={LIST_CLASSES}>
              {snapshots.map((snapshot) => (
                <li key={snapshot._id}>
                  <div className={classNames(RESEARCH_COMPACT_ROW_CLASSES, ITEM_STATIC_CLASSES, "group/item")}>
                    <ForumIcon icon="Tag" className={ITEM_ICON_CLASSES} />
                    <EditableTitle
                      title={snapshot.label}
                      placeholder="Untitled snapshot"
                      onRename={(next) => handleRenameSnapshot(snapshot._id, next)}
                    />
                    <RowArchiveButton
                      archived={false}
                      onToggle={() => handleArchiveSnapshot(snapshot._id, true)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {archivedCount > 0 ? (
        <div className={classNames(
          // Bottom-pinned "Archived" drawer: flex-none so it sits below the scrolling
          // body, kept recessive with a low opacity that lifts on hover / when open.
          "flex-none border-t border-research-warm/8 transition-opacity duration-120 ease-standard hover:opacity-85",
          archivedOpen ? "opacity-85" : "opacity-50",
        )}>
          <button
            type="button"
            className={classNames(
              RESEARCH_EYEBROW_CLASSES,
              "flex w-full cursor-pointer items-center gap-1.5 border-none bg-transparent px-2.5 py-2 hover:text-primary",
            )}
            onClick={() => setArchivedOpen((v) => !v)}
            aria-expanded={archivedOpen}
          >
            <ForumIcon
              icon="ChevronRight"
              className={classNames(
                "flex-none transition-transform duration-120 ease-standard [--icon-size:12px]",
                archivedOpen && "rotate-90",
              )}
            />
            <span>Archived</span>
            <span className="ml-auto tabular-nums">{archivedCount}</span>
          </button>
          {archivedOpen ? (
            <div className={classNames(
              RESEARCH_SCROLLBARS_CLASSES,
              "max-h-[260px] overflow-y-auto px-1.5 pt-0 pb-2",
            )}>
              {archivedDocuments.length > 0 ? (
                <div className="pt-1.5">
                  <div className={classNames(RESEARCH_EYEBROW_CLASSES, "px-2 pt-0 pb-0.5")}>Documents</div>
                  <ul className={LIST_CLASSES}>
                    {archivedDocuments.map((doc) => (
                      <ArchivedRow
                        key={doc._id}
                        icon={doc.icon ?? null}
                        defaultIcon="Document"
                        title={doc.title ?? null}
                        placeholder="Untitled document"
                        onRestore={() => handleArchiveDocument(doc._id, false)}
                      />
                    ))}
                  </ul>
                </div>
              ) : null}
              {archivedConversations.length > 0 ? (
                <div className="pt-1.5">
                  <div className={classNames(RESEARCH_EYEBROW_CLASSES, "px-2 pt-0 pb-0.5")}>Conversations</div>
                  <ul className={LIST_CLASSES}>
                    {archivedConversations.map((conv) => (
                      <ArchivedRow
                        key={conv._id}
                        icon={conv.icon ?? null}
                        defaultIcon="ChatBubbleLeftRight"
                        title={conv.title ?? null}
                        placeholder="Untitled conversation"
                        onRestore={() => handleArchiveConversation(conv._id, false)}
                      />
                    ))}
                  </ul>
                </div>
              ) : null}
              {archivedSnapshots.length > 0 ? (
                <div className="pt-1.5">
                  <div className={classNames(RESEARCH_EYEBROW_CLASSES, "px-2 pt-0 pb-0.5")}>Snapshots</div>
                  <ul className={LIST_CLASSES}>
                    {archivedSnapshots.map((snapshot) => (
                      <ArchivedRow
                        key={snapshot._id}
                        icon={null}
                        defaultIcon="Tag"
                        title={snapshot.label}
                        placeholder="Untitled snapshot"
                        onRestore={() => handleArchiveSnapshot(snapshot._id, false)}
                      />
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {iconEditor ? (
        <ResearchIconPicker
          anchor={iconEditor.anchor}
          onSelect={(icon) => handleSetIcon(iconEditor.kind, iconEditor.id, icon)}
          onClear={() => handleSetIcon(iconEditor.kind, iconEditor.id, null)}
          onClose={() => setIconEditor(null)}
        />
      ) : null}
    </div>
  );
};

type ForumIconName = React.ComponentProps<typeof ForumIcon>['icon'];

interface SidebarRowIconProps {
  icon: string | null;
  defaultIcon: ForumIconName;
  unread?: boolean;
  label: string;
  onEdit: (anchor: { left: number; bottom: number }) => void;
}

const SidebarRowIcon = ({ icon, defaultIcon, unread, label, onEdit }: SidebarRowIconProps) => {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    onEdit({ left: r.left, bottom: r.bottom });
  };
  return (
    <button
      type="button"
      className="flex size-[18px] flex-none cursor-pointer items-center justify-center rounded-[6px] border-none bg-transparent p-0 hover:bg-research-warm/10"
      onClick={handleClick}
      title={label}
      aria-label={label}
    >
      {icon
        ? <ResearchItemIcon icon={icon} emojiClassName="text-[14px] leading-none" svgClassName="block text-[15px] text-dim" />
        : <ForumIcon icon={defaultIcon} className={classNames(
          "flex-none [--icon-size:13px]",
          unread ? "text-primary-main" : "text-dim",
        )} />}
    </button>
  );
};

interface RowArchiveButtonProps {
  archived: boolean;
  onToggle: () => void;
}

/** The trailing hover action that archives a live row (archive glyph) or
 * restores an archived one (undo glyph). Stops propagation so it never
 * triggers the row's own select/navigate. */
const RowArchiveButton = ({ archived, onToggle }: RowArchiveButtonProps) => (
  <button
    type="button"
    className={ITEM_EDIT_BUTTON_CLASSES}
    onClick={(e) => {
      e.stopPropagation();
      onToggle();
    }}
    title={archived ? 'Restore' : 'Archive'}
    aria-label={archived ? 'Restore' : 'Archive'}
  >
    {archived
      ? <ForumIcon icon="Undo" className="[--icon-size:12px]" />
      : <ResearchItemIcon
        icon="svg:archive"
        // The hand-drawn archive glyph, sized to sit in the hover-button slot next
        // to rename/panel. (Restore uses the ForumIcon Undo glyph.)
        emojiClassName="block text-[13px]"
        svgClassName="block text-[13px]"
      />}
  </button>
);

interface ArchivedRowProps {
  icon: string | null;
  defaultIcon: ForumIconName;
  title: string | null;
  placeholder: string;
  onRestore: () => void;
}

/** A read-only archived-item row: leading glyph, dimmed title, and a restore
 * button on hover. Not navigable — the drawer is for review + restore. */
const ArchivedRow = ({ icon, defaultIcon, title, placeholder, onRestore }: ArchivedRowProps) => {
  return (
    <li>
      <div className={classNames(RESEARCH_COMPACT_ROW_CLASSES, ITEM_STATIC_CLASSES, "group/item")}>
        {icon ? (
          <span className={ROW_ICON_STATIC_CLASSES}>
            <ResearchItemIcon icon={icon} emojiClassName="text-[14px] leading-none" svgClassName="block text-[15px] text-dim" />
          </span>
        ) : (
          <span className={ROW_ICON_STATIC_CLASSES}>
            <ForumIcon icon={defaultIcon} className={ITEM_ICON_CLASSES} />
          </span>
        )}
        <span className={classNames(ITEM_LABEL_CLASSES, !title && "text-dim")}>
          {title ?? placeholder}
        </span>
        <RowArchiveButton archived onToggle={onRestore} />
      </div>
    </li>
  );
};

interface SortableDocumentRowProps {
  doc: { _id: string; title: string | null; icon: string | null };
  active: boolean;
  onSelect: () => void;
  onRename: (next: string | null) => Promise<unknown>;
  onEditIcon: (anchor: { left: number; bottom: number }) => void;
  onArchive: () => void;
}

const SortableDocumentRow = ({ doc, active, onSelect, onRename, onEditIcon, onArchive }: SortableDocumentRowProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: doc._id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <li ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <div
        className={classNames(
          "group/item box-border flex min-h-[26px] w-full cursor-pointer items-center gap-[7px] overflow-hidden rounded-[8px] border-none px-2 py-[3px] text-left font-research-sans text-[13px] leading-[1.3] whitespace-nowrap text-primary transition-[background-color,color] duration-120 ease-standard",
          active ? "bg-research-warm/7 hover:bg-research-warm/9" : "bg-transparent hover:bg-research-warm/5",
          isDragging && "opacity-50",
        )}
        onClick={onSelect}
        role="button"
        tabIndex={0}
      >
        <SidebarRowIcon
          icon={doc.icon}
          defaultIcon="Document"
          label="Set document icon"
          onEdit={onEditIcon}
        />
        <EditableTitle
          title={doc.title}
          placeholder="Untitled document"
          onRename={onRename}
        />
        <RowArchiveButton archived={false} onToggle={onArchive} />
      </div>
    </li>
  );
};

interface EditableTitleProps {
  title: string | null | undefined;
  placeholder: string;
  onRename: (next: string | null) => Promise<unknown>;
}

const EditableTitle = ({ title, placeholder, onRename }: EditableTitleProps) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const startEditing = (event: React.MouseEvent) => {
    event.stopPropagation();
    setDraft(title ?? '');
    setEditing(true);
  };

  const commit = async () => {
    if (saving) return;
    const trimmed = draft.trim();
    const next = trimmed.length === 0 ? null : trimmed;
    if (next === (title ?? null)) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onRename(next);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void commit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="-mx-1 -my-px min-w-0 flex-1 rounded-[6px] border border-research-warm/20 bg-research-input-background px-1 py-px [font-family:inherit] [font-size:inherit] text-primary outline-none focus:border focus:border-primary-main"
        value={draft}
        placeholder={placeholder}
        disabled={saving}
        onChange={(e) => setDraft(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        onBlur={() => void commit()}
      />
    );
  }

  return (
    <>
      <span className={classNames(ITEM_LABEL_CLASSES, !title && "text-dim")}>
        {title ?? placeholder}
      </span>
      <button
        type="button"
        className={ITEM_EDIT_BUTTON_CLASSES}
        onClick={startEditing}
        title="Rename"
        aria-label="Rename"
      >
        <ForumIcon icon="Pencil" className="[--icon-size:12px]" />
      </button>
    </>
  );
};

export default ProjectSidebar;
