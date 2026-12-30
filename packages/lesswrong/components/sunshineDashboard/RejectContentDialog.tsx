import { useMessages } from '@/components/common/withMessages';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import { Paper, Card }from '@/components/widgets/Paper';
import classNames from 'classnames';
import React, { useState, useEffect, useCallback, useRef, useMemo, useContext, createContext } from 'react';
import EditIcon from '@/lib/vendor/@material-ui/icons/src/Edit'
import { Link } from '../../lib/reactRouterWrapper';
import LWTooltip from "../common/LWTooltip";
import { ContentItemBody } from "../contents/ContentItemBody";
import ContentStyles from "../common/ContentStyles";
import LWDialog from '../common/LWDialog';
import { makeSortableListComponent } from '../form-components/sortableList';
import ForumIcon from '../common/ForumIcon';
import { getBrowserLocalStorage } from '@/components/editor/localStorageHandlers';
import { useCurrentUser } from '../common/withUser';
import KeystrokeDisplay from './supermod/KeystrokeDisplay';
import { useGlobalKeydown } from '../common/withGlobalKeydown';
import { focusLexicalEditorWhenReady } from '../editor/focusLexicalEditor';
import { getDraftMessageHtml } from '@/lib/collections/messages/helpers';
import { standardRejectionIntroHtml } from '@/lib/collections/moderationTemplates/rejectionIntro';
import LazyLexicalEditor from '@/components/editor/LazyLexicalEditor';

const HIDE_BUTTON_ICON_CLASSES = "opacity-0 [--icon-size:14px] group-hover/reason:opacity-100";
const TEMPLATE_ROW_CLASSES = "group/template-row flex items-center";

interface TemplateConfig {
  hiddenTemplateIds: string[];
  templateOrder: string[];
}

type TemplateRowProps = {
  selected: boolean;
  template: ModerationTemplateFragment;
  displayName?: string;
  isTop6: boolean;
  selections: Record<string, boolean>;
  onCheckboxChange: (label: string, checked: boolean) => void;
} & (
  {
    onHide: (templateId: string) => void;
    onUnhide?: never;
  } | {
    onHide?: never;
    onUnhide: (templateId: string) => void;
  }
);

const TemplateRowContent = ({
  template,
  displayName,
  selected,
  isTop6,
  selections,
  onCheckboxChange,
  onHide,
  onUnhide,
}: TemplateRowProps) => {
  const templateHtml = getDraftMessageHtml({ html: template.contents?.html ?? "", displayName });

  return (
    <div className={classNames("group/reason w-full", isTop6 ? "font-semibold" : "opacity-60")}>
      <LWTooltip className="w-full" placement="right-end" tooltip={false} title={<Card className="w-[500px] p-3">
        <ContentStyles contentType='comment'>
          <ContentItemBody dangerouslySetInnerHTML={{__html: templateHtml}} />
        </ContentStyles>
      </Card>}>
        <div className={classNames("flex items-center rounded-sm", selected && "bg-grey-200")}>
          <Checkbox
            checked={selections[template.name]}
            onChange={(_, checked) => onCheckboxChange(template.name, checked)}
            className="py-0.5"
          />
          <span className="grow">{template.name}</span>
          <Link className="mt-1" to={`/admin/moderationTemplates#${template._id}`} target="_blank">
            <EditIcon className="h-3 text-grey-500 opacity-0 group-hover/reason:opacity-100"/>
          </Link>
          {onHide && (
            <span className="mt-1 ml-1 cursor-pointer text-grey-400 hover:text-error-main" onClick={() => onHide(template._id)}>
              <LWTooltip title="Hide this template" placement="right">
                <ForumIcon icon="Close" className={HIDE_BUTTON_ICON_CLASSES} />
              </LWTooltip>
            </span>
          )}
          {onUnhide && (
            <span className="mt-1 ml-1 cursor-pointer text-grey-400 hover:text-primary-main" onClick={() => onUnhide(template._id)}>
              <LWTooltip title="Unhide this template" placement="right">
                <ForumIcon icon="Eye" className={HIDE_BUTTON_ICON_CLASSES} />
              </LWTooltip>
            </span>
          )}
        </div>
      </LWTooltip>
    </div>
  );
};

interface SortableTemplateRowContextValue {
  templatesById: Record<string, ModerationTemplateFragment>;
  visibleTemplateIds: string[];
  selectedIndex: number;
  selections: Record<string, boolean>;
  displayName?: string;
  onCheckboxChange: (label: string, checked: boolean) => void;
  onHide: (templateId: string) => void;
}

const SortableTemplateRowContext = createContext<SortableTemplateRowContextValue | null>(null);

// Reads from context, not a closure, so SortableTemplateList can be built
// once at module scope; rebuilding it per render remounts the dnd tree.
const SortableTemplateRow = ({ contents: templateId }: { contents: string }) => {
  const context = useContext(SortableTemplateRowContext);
  if (!context) return null;

  const { templatesById, visibleTemplateIds, selectedIndex, selections, displayName, onCheckboxChange, onHide } = context;
  const template = templatesById[templateId];
  if (!template) return null;

  const originalIndex = visibleTemplateIds.indexOf(templateId);

  return (
    <div className={TEMPLATE_ROW_CLASSES}>
      <span className="mr-2 cursor-grab text-grey-400 opacity-0 transition-opacity duration-200 group-hover/template-row:text-grey-600 group-hover/template-row:opacity-100 hover:text-grey-600">
        <LWTooltip title="Drag to reorder" placement="left">
          <ForumIcon icon="DragIndicator" className="[--icon-size:16px]" />
        </LWTooltip>
      </span>
      <TemplateRowContent
        template={template}
        displayName={displayName}
        isTop6={originalIndex < 6}
        selections={selections}
        onCheckboxChange={onCheckboxChange}
        onHide={onHide}
        selected={originalIndex === selectedIndex}
      />
    </div>
  );
};

const SortableTemplateList = makeSortableListComponent({ RenderItem: SortableTemplateRow });

const STORAGE_KEY_PREFIX = 'rejectionTemplateConfig_';

const RejectContentDialog = ({rejectionTemplates, onClose, rejectContent, displayName}: {
  rejectionTemplates: ModerationTemplateFragment[],
  onClose?: () => void,
  rejectContent: (reason: string) => boolean | Promise<boolean>,
  displayName?: string,
}) => {
  const { flash } = useMessages();
  const currentUser = useCurrentUser();
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [selections, setSelections] = useState<Record<string,boolean>>({});
  const [hideTextField, setHideTextField] = useState(true);
  // Live editor contents go in a ref so typing doesn't re-render the template
  // list; editorHtml is only the value the editor is (re)mounted with.
  const rejectedReasonRef = useRef('');
  const [editorHtml, setEditorHtml] = useState('');
  const [hasRejectedReason, setHasRejectedReason] = useState(false);
  const [lexicalEditorVersion, setLexicalEditorVersion] = useState(0);
  const [hiddenTemplateIds, setHiddenTemplateIds] = useState<Set<string>>(new Set());
  const [templateOrder, setTemplateOrder] = useState<string[]>([]);
  const [showHiddenSection, setShowHiddenSection] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [initialHeight, setInitialHeight] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const checkboxesContainerRef = useRef<HTMLDivElement>(null);
  const templateListRef = useRef<HTMLDivElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  
  const rejectionReasons = useMemo(
    () => Object.fromEntries(rejectionTemplates.map(({name, contents}) => [name, getDraftMessageHtml({ html: contents?.html ?? "", displayName })])),
    [rejectionTemplates, displayName]
  );

  // Create a map for quick template lookup
  const templatesById = useMemo(
    () => Object.fromEntries(rejectionTemplates.map(t => [t._id, t])),
    [rejectionTemplates]
  );

  const { visibleTemplates, hiddenTemplates } = useMemo(() => {
    const orderedTemplates = templateOrder
      .map(id => templatesById[id])
      .filter(template => !!template);

    const lowercaseQuery = searchQuery.toLowerCase();
    const matching = lowercaseQuery
      ? orderedTemplates.filter(t => t.name.toLowerCase().includes(lowercaseQuery))
      : orderedTemplates;

    return {
      visibleTemplates: matching.filter(t => !hiddenTemplateIds.has(t._id)),
      hiddenTemplates: matching.filter(t => hiddenTemplateIds.has(t._id)),
    };
  }, [templateOrder, templatesById, searchQuery, hiddenTemplateIds]);

  const visibleTemplateIds = useMemo(() => visibleTemplates.map(t => t._id), [visibleTemplates]);

  useEffect(() => {
    const ls = getBrowserLocalStorage();
    if (!ls || !currentUser) return;

    const storageKey = `${STORAGE_KEY_PREFIX}${currentUser._id}`;
    const storedConfig = ls.getItem(storageKey);
    
    if (storedConfig) {
      try {
        const config: TemplateConfig = JSON.parse(storedConfig);
        setHiddenTemplateIds(new Set(config.hiddenTemplateIds || []));
        
        const currentTemplateIds = new Set(rejectionTemplates.map(t => t._id));
        const storedOrderIds = new Set(config.templateOrder || []);
        
        // Find new templates that aren't in the stored order
        const newTemplateIds = rejectionTemplates
          .map(t => t._id)
          .filter(id => !storedOrderIds.has(id));
        
        // Keep only templates that still exist from the stored order
        const existingStoredOrder = (config.templateOrder || []).filter(id => 
          currentTemplateIds.has(id)
        );
        
        // Prepend new templates to the existing order
        const finalOrder = [...newTemplateIds, ...existingStoredOrder];
        setTemplateOrder(finalOrder);
      } catch (e) {
        // If parsing fails, use default order
        setTemplateOrder(rejectionTemplates.map(t => t._id));
      }
    } else {
      // No stored config, use default order
      setTemplateOrder(rejectionTemplates.map(t => t._id));
    }
  }, [currentUser, rejectionTemplates]);

  useEffect(() => {
    // Without the setTimeout, the input doesn't end up focused.
    // Maybe something about how dialog contents are mounted?  :shrug:
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
  }, []);

  useEffect(() => {
    if (checkboxesContainerRef.current && initialHeight === null && templateOrder.length > 0) {
      const height = checkboxesContainerRef.current.offsetHeight;
      setInitialHeight(height);
    }
  }, [templateOrder, initialHeight]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  useEffect(() => {
    const selectedElement = templateListRef.current?.children[selectedIndex] as HTMLElement;
    if (selectedElement) {
      selectedElement.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const saveConfig = useCallback((hiddenIds: Set<string>, order: string[]) => {
    const ls = getBrowserLocalStorage();
    if (!ls || !currentUser) return;

    const storageKey = `${STORAGE_KEY_PREFIX}${currentUser._id}`;
    const config: TemplateConfig = {
      hiddenTemplateIds: Array.from(hiddenIds),
      templateOrder: order,
    };
    
    ls.setItem(storageKey, JSON.stringify(config));
  }, [currentUser]);

  const hideTemplate = useCallback((templateId: string) => {
    if (visibleTemplates.findIndex(t => t._id === templateId) <= selectedIndex) {
      setSelectedIndex(0);
    }

    const newHiddenIds = new Set(hiddenTemplateIds);
    newHiddenIds.add(templateId);
    setHiddenTemplateIds(newHiddenIds);
    saveConfig(newHiddenIds, templateOrder);
  }, [hiddenTemplateIds, saveConfig, templateOrder, visibleTemplates, selectedIndex]);

  const unhideTemplate = useCallback((templateId: string) => {
    const newHiddenIds = new Set(hiddenTemplateIds);
    newHiddenIds.delete(templateId);
    setHiddenTemplateIds(newHiddenIds);
    saveConfig(newHiddenIds, templateOrder);
  }, [hiddenTemplateIds, templateOrder, saveConfig]);

  const updateTemplateOrder = useCallback((newVisibleOrder: string[]) => {
    // Reconstruct full order: new visible order followed by hidden templates
    const hiddenIds = templateOrder.filter(id => hiddenTemplateIds.has(id));
    const fullOrder = [...newVisibleOrder, ...hiddenIds];
    
    setTemplateOrder(fullOrder);
    saveConfig(hiddenTemplateIds, fullOrder);
  }, [hiddenTemplateIds, templateOrder, saveConfig]);

  const handleClick = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    const reason = rejectedReasonRef.current;
    try {
      const succeeded = await rejectContent(reason);
      if (succeeded && rejectedReasonRef.current === reason) onClose?.();
    } catch (error) {
      flash({ messageString: error instanceof Error ? error.message : String(error), type: "error" });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [rejectContent, onClose, flash]);

  const handleEditorChange = useCallback((html: string) => {
    rejectedReasonRef.current = html;
    // Same-value setState bails out, so typing doesn't re-render the list.
    setHasRejectedReason(!!html);
  }, []);

  const composeRejectedReason = useCallback((label: string, checked: boolean) => {
    const newSelections = {...selections, [label]: checked};
    setSelections(newSelections);

    const composedReason = `<ul>${
      Object.entries(newSelections)
        .filter(([_, reasonSelected]) => reasonSelected)
        .map(([reasonKey]) => `<li>${rejectionReasons[reasonKey]}</li>`)
        .join('')
    }</ul>`;

    rejectedReasonRef.current = composedReason;
    setEditorHtml(composedReason);
    setHasRejectedReason(!!composedReason);
    setLexicalEditorVersion((prev) => prev + 1);
    focusLexicalEditorWhenReady(editorContainerRef.current);
  }, [rejectionReasons, selections]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => prev === visibleTemplates.length - 1 ? 0 : prev + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev === 0 ? visibleTemplates.length - 1 : prev - 1);
        break;
      case 'Enter':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          if (hasRejectedReason) {
            void handleClick();
          }
        } else {
          e.preventDefault();
          if (visibleTemplates[selectedIndex]) {
            const template = visibleTemplates[selectedIndex];
            const currentlyChecked = selections[template.name] ?? false;
            composeRejectedReason(template.name, !currentlyChecked);
          }
        }
        break;
      case 'Tab':
        e.preventDefault();
        if (hideTextField) {
          setHideTextField(false);
        }
        // We need the outer setTimeout to allow a rerender after `setHideTextField` causes a state update to show the editor
        // and the inner timeout to allow the scroll to finish (since apparently focusing an element will interrupt the scroll)
        setTimeout(() => {
          editorContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => {
            focusLexicalEditorWhenReady(editorContainerRef.current);
          }, 300);
        }, 0);
        break;
    }
  }, [visibleTemplates, selectedIndex, selections, composeRejectedReason, hasRejectedReason, hideTextField, handleClick]);

  useGlobalKeydown(useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (hasRejectedReason) {
        e.preventDefault();
        void handleClick();
      }
    }
  }, [hasRejectedReason, handleClick]));

  const sortableRowContext: SortableTemplateRowContextValue = useMemo(() => ({
    templatesById,
    visibleTemplateIds,
    selectedIndex,
    selections,
    displayName,
    onCheckboxChange: composeRejectedReason,
    onHide: hideTemplate,
  }), [templatesById, visibleTemplateIds, selectedIndex, selections, displayName, composeRejectedReason, hideTemplate]);

  const dialogContent = <>
    <input
      ref={searchInputRef}
      className={classNames(
        "mb-3 w-full rounded-[4px] border border-grey-300 bg-paper px-3 py-2 font-sans text-[14px] outline-none",
        // Necessary to override the default input styling which remove the border if the input is focused
        "focus:border focus:border-grey-300",
      )}
      type="text"
      placeholder="Search templates..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      onKeyDown={handleKeyDown}
    />
    <div 
      ref={checkboxesContainerRef}
      className="flex flex-col overflow-y-auto"
      style={initialHeight !== null ? { minHeight: initialHeight } : undefined}
    >
    <div ref={templateListRef}>
      <SortableTemplateRowContext.Provider value={sortableRowContext}>
        <SortableTemplateList
          value={visibleTemplateIds}
          setValue={updateTemplateOrder}
          axis="y"
        />
      </SortableTemplateRowContext.Provider>
    </div>
    
    {hiddenTemplates.length > 0 && (
      <div className="mt-4 border-t border-grey-300 pt-3">
        <div 
          className="mb-2 flex cursor-pointer items-center text-[14px] font-semibold text-grey-600 hover:text-grey-900"
          onClick={() => setShowHiddenSection(!showHiddenSection)}
        >
          <ForumIcon 
            icon={showHiddenSection ? "ExpandLess" : "ExpandMore"} 
            className="mr-1"
          />
          Hidden Templates ({hiddenTemplates.length})
        </div>
        
        {showHiddenSection && (
          <div className="pl-6">
            {hiddenTemplates.map(template => (
              <div key={template._id} className={TEMPLATE_ROW_CLASSES}>
                <TemplateRowContent
                  template={template}
                  displayName={displayName}
                  isTop6={false}
                  selections={selections}
                  onCheckboxChange={composeRejectedReason}
                  onUnhide={unhideTemplate}
                  selected={false}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    )}

    <div className={classNames("mt-2.5 min-h-[150px]", hideTextField && "hidden")} ref={editorContainerRef}>
      <div className="my-2.5 rounded-[4px] bg-grey-100 p-3 text-[14px] [&_a]:text-primary-main [&_p]:mx-0 [&_p]:mt-0 [&_p]:mb-2.5 [&_p]:last:m-0">
        <ContentStyles contentType='comment'>
          <ContentItemBody dangerouslySetInnerHTML={{__html: standardRejectionIntroHtml}} />
        </ContentStyles>
      </div>

      <ContentStyles contentType='comment'>
        <LazyLexicalEditor
          key={lexicalEditorVersion}
          data={editorHtml}
          placeholder="Enter rejection reason..."
          onChange={handleEditorChange}
          commentEditor
        />
      </ContentStyles>
    </div>
    </div>
  </>

  const dialogElement = <Paper>
    <div className="w-[480px] overflow-auto bg-panel-default p-3">
      {dialogContent}
      <Button onClick={handleClick} disabled={!hasRejectedReason || submitting}>
        Reject
        <KeystrokeDisplay keystroke="Ctrl+Enter" withMargin />
      </Button>
      <Button onClick={() => setHideTextField(!hideTextField)}>
        {hideTextField ? 'Edit Message' : 'Hide Message'}
        <KeystrokeDisplay keystroke="Tab" withMargin />
      </Button>
    </div>
  </Paper>;

  if (!onClose) {
    return dialogElement;
  }

  return (
    <LWDialog open={true} onClose={onClose}>
      {dialogElement}
    </LWDialog>
  );

};

export default RejectContentDialog;
