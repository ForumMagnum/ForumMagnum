/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import React, { type JSX } from 'react';

import {$isCodeNode} from '@lexical/code';
import classNames from 'classnames';
import {$isLinkNode, TOGGLE_LINK_COMMAND} from '@lexical/link';
import { LINK_CHANGE_COMMAND } from '@/components/editor/lexicalPlugins/suggestions/linkChangeSuggestionCommand';

import { TypeBoldIcon } from '../../icons/TypeBoldIcon';
import { TypeItalicIcon } from '../../icons/TypeItalicIcon';
import { TypeStrikethroughIcon } from '../../icons/TypeStrikethroughIcon';
import { CodeIcon } from '../../icons/CodeIcon';
import { LinkIcon } from '../../icons/LinkIcon';
import { ChatLeftTextIcon } from '../../icons/ChatLeftTextIcon';
import { ChatSquareQuoteIcon } from '../../icons/ChatSquareQuoteIcon';
import { ListOlIcon } from '../../icons/ListOlIcon';
import { ListUlIcon } from '../../icons/ListUlIcon';
import { CaretRightFillIcon } from '../../icons/CaretRightFillIcon';
import { CkFootnoteIcon } from '../../icons/CkFootnoteIcon';
import { CkMathIcon } from '../../icons/CkMathIcon';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {mergeRegister} from '@lexical/utils';
import {
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  getDOMSelection,
  LexicalEditor,
  SELECTION_CHANGE_COMMAND,
} from 'lexical';
import {Dispatch, useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';

import {getDOMRangeRect} from '../../utils/getDOMRangeRect';
import {getSelectedNode} from '../../utils/getSelectedNode';
import {setFloatingElemPosition} from '../../utils/setFloatingElemPosition';
import {INSERT_INLINE_COMMAND} from '../CommentPlugin';
import { useToolbarState } from '../../context/ToolbarContext';
import {
  formatBulletList,
  formatCode,
  formatHeading,
  formatNumberedList,
  formatParagraph,
  formatQuote,
} from '../ToolbarPlugin/utils';
import { OPEN_MATH_EDITOR_COMMAND } from '@/components/editor/lexicalPlugins/math/MathPlugin';
import { INSERT_FOOTNOTE_COMMAND } from '@/components/editor/lexicalPlugins/footnotes/FootnotesPlugin';
import {
  $isSelectionInCollapsibleSection,
  WRAP_SELECTION_IN_COLLAPSIBLE_SECTION_COMMAND,
} from '@/components/editor/lexicalPlugins/collapsibleSections/CollapsibleSectionsPlugin';
import { SHORTCUTS } from '../ShortcutsPlugin/shortcuts';

const POPUP_ITEM_CLASSES = "mr-0.5 flex cursor-pointer rounded-[10px] border-none p-[5px] align-middle hover:not-[[disabled]]:bg-grey-200 disabled:cursor-not-allowed";
const FORMAT_ICON_CLASSES = "flex size-[18px] align-[-0.25em]";

type FloatingToolbarVariant = 'post' | 'comment';
type HeadingOption = 'paragraph' | 'h1' | 'h2' | 'h3';

function FormatButton({ icon: Icon, title, label, active = false, onClick }: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  title: string;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={classNames(POPUP_ITEM_CLASSES, active ? "bg-grey-alpha/3" : "bg-transparent")}
      title={title}
      aria-label={label}>
      <Icon className={classNames(FORMAT_ICON_CLASSES, active ? "opacity-100" : "opacity-60")} />
    </button>
  );
}

function TextFormatFloatingToolbar({
  editor,
  anchorElem,
  isLink,
  isBold,
  isItalic,
  isStrikethrough,
  setIsLinkEditMode,
  blockType,
  isInCollapsibleSection,
  variant,
  showInlineCommentButton,
  isSuggestionMode,
}: {
  editor: LexicalEditor;
  anchorElem: HTMLElement;
  isBold: boolean;
  isItalic: boolean;
  isLink: boolean;
  isStrikethrough: boolean;
  setIsLinkEditMode: Dispatch<boolean>;
  blockType: string;
  isInCollapsibleSection: boolean;
  variant: FloatingToolbarVariant;
  showInlineCommentButton: boolean;
  isSuggestionMode: boolean;
}): JSX.Element {
  const popupCharStylesEditorRef = useRef<HTMLDivElement | null>(null);

  const insertLink = useCallback(() => {
    if (!isLink) {
      setIsLinkEditMode(true);
    } else {
      setIsLinkEditMode(false);
      if (isSuggestionMode) {
        editor.dispatchCommand(LINK_CHANGE_COMMAND, {
          text: null,
          linkNode: null,
          url: null,
          linkTextNode: null,
        });
      } else {
        editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
      }
    }
  }, [editor, isLink, isSuggestionMode, setIsLinkEditMode]);

  const insertComment = () => {
    editor.dispatchCommand(INSERT_INLINE_COMMAND, undefined);
  };

  const headingValue: HeadingOption = ['paragraph', 'h1', 'h2', 'h3'].includes(blockType)
    ? (blockType as HeadingOption)
    : 'paragraph';

  const handleHeadingChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const nextValue = event.target.value as HeadingOption;
      if (nextValue === 'paragraph') {
        formatParagraph(editor);
        return;
      }
      formatHeading(editor, blockType, nextValue);
    },
    [editor, blockType],
  );

  function mouseMoveListener(e: MouseEvent) {
    if (
      popupCharStylesEditorRef?.current &&
      (e.buttons === 1 || e.buttons === 3)
    ) {
      if (popupCharStylesEditorRef.current.style.pointerEvents !== 'none') {
        const x = e.clientX;
        const y = e.clientY;
        const elementUnderMouse = document.elementFromPoint(x, y);

        if (!popupCharStylesEditorRef.current.contains(elementUnderMouse)) {
          // Mouse is not over the target element => not a normal click, but probably a drag
          popupCharStylesEditorRef.current.style.pointerEvents = 'none';
        }
      }
    }
  }
  function mouseUpListener(e: MouseEvent) {
    if (popupCharStylesEditorRef?.current) {
      if (popupCharStylesEditorRef.current.style.pointerEvents !== 'auto') {
        popupCharStylesEditorRef.current.style.pointerEvents = 'auto';
      }
    }
  }

  useEffect(() => {
    if (popupCharStylesEditorRef?.current) {
      document.addEventListener('mousemove', mouseMoveListener);
      document.addEventListener('mouseup', mouseUpListener);

      return () => {
        document.removeEventListener('mousemove', mouseMoveListener);
        document.removeEventListener('mouseup', mouseUpListener);
      };
    }
  }, [popupCharStylesEditorRef]);

  const $updateTextFormatFloatingToolbar = useCallback(() => {
    const selection = $getSelection();

    const popupCharStylesEditorElem = popupCharStylesEditorRef.current;
    const nativeSelection = getDOMSelection(editor._window);

    if (popupCharStylesEditorElem === null) {
      return;
    }

    const rootElement = editor.getRootElement();
    if (
      selection !== null &&
      nativeSelection !== null &&
      !nativeSelection.isCollapsed &&
      rootElement !== null &&
      rootElement.contains(nativeSelection.anchorNode)
    ) {
      const rangeRect = getDOMRangeRect(nativeSelection, rootElement);

      setFloatingElemPosition(
        rangeRect,
        popupCharStylesEditorElem,
        anchorElem,
        isLink,
      );
    }
  }, [editor, anchorElem, isLink]);

  useEffect(() => {
    const scrollerElem = anchorElem.parentElement;

    const update = () => {
      editor.getEditorState().read(() => {
        $updateTextFormatFloatingToolbar();
      });
    };

    window.addEventListener('resize', update);
    if (scrollerElem) {
      scrollerElem.addEventListener('scroll', update);
    }

    return () => {
      window.removeEventListener('resize', update);
      if (scrollerElem) {
        scrollerElem.removeEventListener('scroll', update);
      }
    };
  }, [editor, $updateTextFormatFloatingToolbar, anchorElem]);

  useEffect(() => {
    editor.getEditorState().read(() => {
      $updateTextFormatFloatingToolbar();
    });
    return mergeRegister(
      editor.registerUpdateListener(({editorState}) => {
        editorState.read(() => {
          $updateTextFormatFloatingToolbar();
        });
      }),

      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          $updateTextFormatFloatingToolbar();
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
  }, [editor, $updateTextFormatFloatingToolbar]);

  const boldButton = (
    <FormatButton
      key="bold"
      icon={TypeBoldIcon}
      title="Bold"
      label="Format text as bold"
      active={isBold}
      onClick={() => {
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold');
      }}
    />
  );

  const italicButton = (
    <FormatButton
      key="italic"
      icon={TypeItalicIcon}
      title="Italic"
      label="Format text as italics"
      active={isItalic}
      onClick={() => {
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic');
      }}
    />
  );

  const strikethroughButton = (
    <FormatButton
      key="strikethrough"
      icon={TypeStrikethroughIcon}
      title="Strikethrough"
      label="Format text with a strikethrough"
      active={isStrikethrough}
      onClick={() => {
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough');
      }}
    />
  );

  const linkButton = (
    <FormatButton
      key="link"
      icon={LinkIcon}
      title="Insert link"
      label="Insert link"
      active={isLink}
      onClick={insertLink}
    />
  );

  const quoteButton = (
    <FormatButton
      key="quote"
      icon={ChatSquareQuoteIcon}
      title="Block quote"
      label="Format selection as block quote"
      active={blockType === 'quote'}
      onClick={() => {
        formatQuote(editor, blockType);
      }}
    />
  );

  const bulletListButton = (
    <FormatButton
      key="bullet"
      icon={ListUlIcon}
      title="Bulleted list"
      label="Format selection as bulleted list"
      active={blockType === 'bullet'}
      onClick={() => {
        formatBulletList(editor, blockType);
      }}
    />
  );

  const numberedListButton = (
    <FormatButton
      key="numbered"
      icon={ListOlIcon}
      title="Numbered list"
      label="Format selection as numbered list"
      active={blockType === 'number'}
      onClick={() => {
        formatNumberedList(editor, blockType);
      }}
    />
  );

  const codeButton = (
    <FormatButton
      key="code"
      icon={CodeIcon}
      title="Code block"
      label="Format selection as code block"
      active={blockType === 'code'}
      onClick={() => {
        formatCode(editor, blockType);
      }}
    />
  );

  const mathButton = (
    <FormatButton
      key="math"
      icon={CkMathIcon}
      title="Insert equation"
      label="Insert equation"
      onClick={() => {
        editor.dispatchCommand(OPEN_MATH_EDITOR_COMMAND, { inline: true });
      }}
    />
  );

  const footnoteButton = (
    <FormatButton
      key="footnote"
      icon={CkFootnoteIcon}
      title="Insert footnote"
      label="Insert footnote"
      onClick={() => {
        editor.dispatchCommand(INSERT_FOOTNOTE_COMMAND, {});
      }}
    />
  );

  const commentButton = (
    <button
      key="comment"
      type="button"
      onClick={insertComment}
      className={classNames(POPUP_ITEM_CLASSES, "mt-0.5 min-w-fit bg-transparent")}
      title="Insert comment"
      aria-label="Insert comment">
      <ChatLeftTextIcon className={classNames(FORMAT_ICON_CLASSES, "opacity-60")} />
      <span className="ml-1 text-[12px] text-grey-600 max-md:hidden">Comment</span>
      <span className="ml-1 text-[12px] text-grey-400 max-lg:hidden">{SHORTCUTS.ADD_COMMENT}</span>
    </button>
  );

  const headingSelect = (
    <select
      key="heading"
      value={headingValue}
      onChange={handleHeadingChange}
      className="mr-0.5 flex w-[100px] rounded-[10px] border-none bg-transparent p-[5px] align-middle text-[12px] text-ellipsis text-grey-600"
      aria-label="Block style">
      <option value="paragraph">Paragraph</option>
      <option value="h1">Heading 1</option>
      <option value="h2">Heading 2</option>
      <option value="h3">Heading 3</option>
    </select>
  );

  const collapsibleSectionButton = (
    <FormatButton
      key="collapsible"
      icon={CaretRightFillIcon}
      title={isInCollapsibleSection
        ? 'Remove collapsible section'
        : 'Collapsible section (first selected block becomes the summary)'}
      label="Format selection as collapsible section"
      active={isInCollapsibleSection}
      onClick={() => {
        editor.dispatchCommand(WRAP_SELECTION_IN_COLLAPSIBLE_SECTION_COMMAND, undefined);
      }}
    />
  );

  const groups: Array<JSX.Element[]> = [
    ...(showInlineCommentButton ? [[commentButton]] : []),
    [headingSelect],
    [boldButton, italicButton, strikethroughButton],
    [linkButton],
    [quoteButton, bulletListButton, numberedListButton],
    ...(variant === 'post' ? [[codeButton]] : []),
    [mathButton, footnoteButton, collapsibleSectionButton],
  ];

  const visibleGroups = groups.filter((group) => group.length > 0);

  return (
    <div ref={popupCharStylesEditorRef} className="absolute top-0 left-0 z-10 box-border flex h-auto min-h-[35px] w-max max-w-full flex-wrap rounded-[8px] bg-grey-0 p-1 align-middle opacity-0 shadow-[0_5px_10px_--alpha(var(--lw-color-grey-alpha)/30%)] transition-opacity duration-500 will-change-transform">
      {editor.isEditable() && visibleGroups.map((group, index) => (
        <React.Fragment key={`group-${index}`}>
          {index > 0 && <span className="mx-1 w-px bg-grey-200" />}
          {group}
        </React.Fragment>
      ))}
    </div>
  );
}

function useFloatingTextFormatToolbar(
  editor: LexicalEditor,
  anchorElem: HTMLElement,
  setIsLinkEditMode: Dispatch<boolean>,
  variant: FloatingToolbarVariant,
  showInlineCommentButton: boolean,
  isSuggestionMode: boolean,
): JSX.Element | null {
  const [isText, setIsText] = useState(false);
  const [isLink, setIsLink] = useState(false);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isInCollapsibleSection, setIsInCollapsibleSection] = useState(false);
  const { toolbarState } = useToolbarState();

  const updatePopup = useCallback(() => {
    editor.getEditorState().read(() => {
      // Should not to pop up the floating toolbar when using IME input
      if (editor.isComposing()) {
        return;
      }
      const selection = $getSelection();
      const nativeSelection = getDOMSelection(editor._window);
      const rootElement = editor.getRootElement();

      if (
        nativeSelection !== null &&
        (!$isRangeSelection(selection) ||
          rootElement === null ||
          !rootElement.contains(nativeSelection.anchorNode))
      ) {
        setIsText(false);
        return;
      }

      if (!$isRangeSelection(selection)) {
        return;
      }

      const node = getSelectedNode(selection);

      // Update text format
      setIsBold(selection.hasFormat('bold'));
      setIsItalic(selection.hasFormat('italic'));
      setIsStrikethrough(selection.hasFormat('strikethrough'));
      setIsInCollapsibleSection($isSelectionInCollapsibleSection());

      // Update links
      const parent = node.getParent();
      if ($isLinkNode(parent) || $isLinkNode(node)) {
        setIsLink(true);
      } else {
        setIsLink(false);
      }

      const anchorNode = selection.anchor.getNode();
      const anchorParent = anchorNode.getParent();
      if (
        !$isCodeNode(anchorNode) && !$isCodeNode(anchorParent) &&
        selection.getTextContent() !== ''
      ) {
        setIsText($isTextNode(node) || $isParagraphNode(node));
      } else {
        setIsText(false);
      }

      const rawTextContent = selection.getTextContent().replace(/\n/g, '');
      if (!selection.isCollapsed() && rawTextContent === '') {
        setIsText(false);
        return;
      }
    });
  }, [editor]);

  useEffect(() => {
    document.addEventListener('selectionchange', updatePopup);
    return () => {
      document.removeEventListener('selectionchange', updatePopup);
    };
  }, [updatePopup]);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(() => {
        updatePopup();
      }),
      editor.registerRootListener(() => {
        if (editor.getRootElement() === null) {
          setIsText(false);
        }
      }),
    );
  }, [editor, updatePopup]);

  if (!isText) {
    return null;
  }

  return createPortal(
    <TextFormatFloatingToolbar
      editor={editor}
      anchorElem={anchorElem}
      isLink={isLink}
      isBold={isBold}
      isItalic={isItalic}
      isStrikethrough={isStrikethrough}
      blockType={toolbarState.blockType}
      isInCollapsibleSection={isInCollapsibleSection}
      setIsLinkEditMode={setIsLinkEditMode}
      variant={variant}
      showInlineCommentButton={showInlineCommentButton}
      isSuggestionMode={isSuggestionMode}
    />,
    anchorElem,
  );
}

export default function FloatingTextFormatToolbarPlugin({
  anchorElem = document.body,
  setIsLinkEditMode,
  variant = 'post',
  showInlineCommentButton = false,
  isSuggestionMode = false,
}: {
  anchorElem?: HTMLElement;
  setIsLinkEditMode: Dispatch<boolean>;
  variant?: FloatingToolbarVariant;
  showInlineCommentButton?: boolean;
  isSuggestionMode?: boolean;
}): JSX.Element | null {
  const [editor] = useLexicalComposerContext();
  return useFloatingTextFormatToolbar(
    editor,
    anchorElem,
    setIsLinkEditMode,
    variant,
    showInlineCommentButton,
    isSuggestionMode,
  );
}
