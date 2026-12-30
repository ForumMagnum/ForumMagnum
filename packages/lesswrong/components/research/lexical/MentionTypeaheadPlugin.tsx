'use client';

import {
  LexicalTypeaheadMenuPlugin,
  MenuOption,
  useBasicTypeaheadTriggerMatch,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createTextNode,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  type TextNode,
} from 'lexical';
import React, { useCallback, useContext, useMemo, useState } from 'react';
import * as ReactDOM from 'react-dom';
import classNames from 'classnames';
import moment from 'moment';
import { useMessages } from '@/components/common/withMessages';
import { EditorUserModeContext } from '@/components/common/sharedContexts';
import { EditorUserMode } from '@/components/editor/lexicalPlugins/suggestions/EditorUserMode';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { LEXICAL_TYPEAHEAD_POPOVER_CLASSES, LEXICAL_TYPEAHEAD_ITEM_CLASSES, LEXICAL_TYPEAHEAD_LIST_ITEM_CLASSES } from '@/components/lexical/styles/typeaheadStyles';
import ForumIcon, { type ForumIconName } from '@/components/common/ForumIcon';
import { $createMentionNode } from './MentionNode';
import { type MentionKind } from './mentionFormat';

const MentionTypeaheadProjectResourcesQuery = gql(`
  query MentionTypeaheadProjectResourcesQuery($projectId: String!) {
    researchDocuments(selector: { byProject: { projectId: $projectId } }, limit: 200) {
      results { _id title createdAt }
    }
    researchConversations(selector: { byProject: { projectId: $projectId } }, limit: 200) {
      results { _id title lastActivityAt }
    }
  }
`);

const KIND_ICON: Record<MentionKind, ForumIconName> = {
  doc: 'Document',
  conv: 'ChatBubbleLeftRight',
};

const KIND_UNTITLED_LABEL: Record<MentionKind, string> = {
  doc: 'Untitled document',
  conv: 'Untitled conversation',
};

interface MentionOption {
  kind: MentionKind;
  id: string;
  title: string;
  rankAt: number;
  metaText: string;
}

class MentionMenuOption extends MenuOption {
  data: MentionOption;
  constructor(data: MentionOption) {
    super(`${data.kind}:${data.id}`);
    this.data = data;
  }
}

interface MentionTypeaheadPluginProps {
  projectId: string;
}

export function MentionTypeaheadPlugin({ projectId }: MentionTypeaheadPluginProps) {
  const [editor] = useLexicalComposerContext();
  const [queryString, setQueryString] = useState<string | null>(null);
  const { flash } = useMessages();
  const externalModeContext = useContext(EditorUserModeContext);
  const isSuggestionMode = externalModeContext?.userMode === EditorUserMode.Suggest;

  const baseCheckForTriggerMatch = useBasicTypeaheadTriggerMatch('@', { minLength: 0 });
  // Mention chips are decorator nodes inserted directly into the document,
  // which can't be represented as tracked suggestions — suppress the
  // typeahead entirely in suggesting mode.
  const checkForTriggerMatch = useCallback(
    (text: string, editorInstance: typeof editor) =>
      isSuggestionMode ? null : baseCheckForTriggerMatch(text, editorInstance),
    [isSuggestionMode, baseCheckForTriggerMatch],
  );

  const { data } = useQuery(MentionTypeaheadProjectResourcesQuery, {
    variables: { projectId },
    fetchPolicy: 'cache-and-network',
    // Don't fetch until the user opens the typeahead — saves a round-trip
    // on every workspace mount.
    skip: queryString === null,
  });

  const allOptions = useMemo<MentionOption[]>(() => {
    const docs = (data?.researchDocuments?.results ?? []).map<MentionOption>((d) => ({
      kind: 'doc',
      id: d._id,
      title: d.title && d.title.length > 0 ? d.title : KIND_UNTITLED_LABEL.doc,
      rankAt: new Date(d.createdAt).getTime(),
      metaText: `Document · ${moment(d.createdAt).fromNow()}`,
    }));
    const convs = (data?.researchConversations?.results ?? []).map<MentionOption>((c) => {
      const lastActivityAt = c.lastActivityAt ?? new Date(0);
      return {
        kind: 'conv',
        id: c._id,
        title: c.title && c.title.length > 0 ? c.title : KIND_UNTITLED_LABEL.conv,
        rankAt: new Date(lastActivityAt).getTime(),
        metaText: `Conversation · ${moment(lastActivityAt).fromNow()}`,
      };
    });
    return [...docs, ...convs].sort((a, b) => b.rankAt - a.rankAt);
  }, [data]);

  const options = useMemo<MentionMenuOption[]>(() => {
    const filtered = !queryString
      ? allOptions
      : allOptions.filter((o) => o.title.toLowerCase().includes(queryString.toLowerCase()));
    return filtered.slice(0, 12).map((o) => new MentionMenuOption(o));
  }, [allOptions, queryString]);

  const onSelectOption = useCallback(
    (
      selected: MentionMenuOption,
      nodeToRemove: TextNode | null,
      closeMenu: () => void,
    ) => {
      if (isSuggestionMode) {
        flash({ messageString: 'Mentions are not supported in suggesting mode', type: 'error' });
        closeMenu();
        return;
      }
      editor.update(() => {
        nodeToRemove?.remove();
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) return;
        const mentionNode = $createMentionNode({
          kind: selected.data.kind,
          id: selected.data.id,
          title: selected.data.title,
        });
        // Trailing space so the next keystroke goes after the chip, not into
        // Lexical's after-decorator no-op zone.
        const spaceNode = $createTextNode(' ');
        $insertNodes([mentionNode, spaceNode]);
        spaceNode.select();
      });
      closeMenu();
    },
    [editor, isSuggestionMode, flash],
  );

  return (
    <LexicalTypeaheadMenuPlugin<MentionMenuOption>
      onQueryChange={setQueryString}
      onSelectOption={onSelectOption}
      triggerFn={checkForTriggerMatch}
      options={options}
      menuRenderFn={(
        anchorElementRef,
        { selectedIndex, selectOptionAndCleanUp, setHighlightedIndex },
      ) => (
        anchorElementRef.current && options.length
          ? ReactDOM.createPortal(
              <div className={classNames(LEXICAL_TYPEAHEAD_POPOVER_CLASSES, "w-[200px] max-w-[380px] min-w-[280px]")}>
                <ul className="m-0 max-h-80 scrollbar-none list-none overflow-y-scroll rounded-[8px] p-0 [&::-webkit-scrollbar]:hidden">
                  {options.map((option, i) => (
                    <MentionMenuRow
                      key={option.key}
                      index={i}
                      option={option}
                      isSelected={selectedIndex === i}
                      onClick={() => {
                        setHighlightedIndex(i);
                        selectOptionAndCleanUp(option);
                      }}
                      onMouseEnter={() => setHighlightedIndex(i)}
                    />
                  ))}
                </ul>
              </div>,
              anchorElementRef.current,
            )
          : null
      )}
    />
  );
}

interface MentionMenuRowProps {
  isSelected: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
  option: MentionMenuOption;
  index: number;
}

function MentionMenuRow({
  isSelected,
  onClick,
  onMouseEnter,
  option,
  index,
}: MentionMenuRowProps) {
  const data = option.data;
  return (
    <li
      key={option.key}
      tabIndex={-1}
      className={classNames(
        LEXICAL_TYPEAHEAD_ITEM_CLASSES,
        LEXICAL_TYPEAHEAD_LIST_ITEM_CLASSES,
        "flex items-start gap-2.5 px-2.5 py-1.5",
        isSelected && "selected",
      )}
      ref={option.setRefElement}
      role="option"
      aria-selected={isSelected}
      id={'research-mention-item-' + index}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
    >
      <ForumIcon
        icon={KIND_ICON[data.kind]}
        className={classNames(
          "mt-0.5 flex-none [--icon-size:14px]",
          data.kind === 'conv' ? "text-primary-main" : "text-dim",
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate text-[13px] text-primary">{data.title}</span>
        <span className="text-[11px] text-dim">{data.metaText}</span>
      </span>
    </li>
  );
}

