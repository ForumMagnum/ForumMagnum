import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import LWDialog from "@/components/common/LWDialog";
import { DialogTitle } from '@/components/widgets/DialogTitle';
import { DialogContent } from '@/components/widgets/DialogContent';
import { DialogActions } from '@/components/widgets/DialogActions';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Radio from '@/lib/vendor/@material-ui/core/src/Radio';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import Loading from '@/components/vulcan-core/Loading';
import ContentStyles from "@/components/common/ContentStyles";
import { getDraftMessageHtml } from '@/lib/collections/messages/helpers';
import LWTooltip from '@/components/common/LWTooltip';
import { Card } from '@/components/widgets/Paper';
import classNames from 'classnames';
import KeystrokeDisplay from './KeystrokeDisplay';
import { useGlobalKeydown } from '@/components/common/withGlobalKeydown';
import { focusLexicalEditorWhenReady } from '@/components/editor/focusLexicalEditor';
import LazyLexicalEditor from '@/components/editor/LazyLexicalEditor';

const ModerationTemplateFragmentMultiQuery = gql(`
  query multiModerationTemplateRestrictAndNotifyModalQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {
    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ModerationTemplateFragment
      }
      totalCount
    }
  }
`);

const RejectContentAndRemoveFromQueueMutation = gql(`
  mutation rejectContentAndRemoveFromQueueRestrictAndNotify($userId: String!, $documentId: String!, $collectionName: ContentCollectionName!, $rejectedReason: String!, $messageContent: String) {
    rejectContentAndRemoveUserFromQueue(userId: $userId, documentId: $documentId, collectionName: $collectionName, rejectedReason: $rejectedReason, messageContent: $messageContent)
  }
`);

const RestrictAndNotifyModal = ({
  user,
  onComplete,
  onClose,
  rejectedReason,
  documentId,
  collectionName,
}: {
  user: SunshineUsersList;
  onComplete: (executeAction: () => Promise<void>) => void;
  onClose: () => void;
  rejectedReason: string;
  documentId: string;
  collectionName: 'Posts' | 'Comments';
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [messageContent, setMessageContent] = useState('');
  const [lexicalEditorVersion, setLexicalEditorVersion] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const templateListRef = useRef<HTMLDivElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [rejectContentAndRemoveFromQueue] = useMutation(RejectContentAndRemoveFromQueueMutation);

  const { data: templatesData } = useQuery(ModerationTemplateFragmentMultiQuery, {
    variables: {
      selector: { moderationTemplatesList: { collectionName: 'Messages' } },
      limit: 50,
      enableTotal: false,
    },
  });

  const templates = useMemo(() => templatesData?.moderationTemplates?.results ?? [], [templatesData]);

  const filteredTemplates = useMemo(() => {
    if (!searchQuery) return templates;
    return templates.filter(template =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [templates, searchQuery]);

  useEffect(() => {
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  useEffect(() => {
    const selectedElement = templateListRef.current?.children[selectedIndex] as HTMLElement;
    if (selectedElement) {
      selectedElement.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleTemplateSelect = useCallback((templateId: string) => {
    setSelectedTemplateId(templateId);
    const selectedTemplate = templates.find(t => t._id === templateId);
    if (selectedTemplate?.contents?.html) {
      const filledContent = getDraftMessageHtml({
        html: selectedTemplate.contents.html,
        displayName: user.displayName,
      });
      setMessageContent(filledContent);
      setLexicalEditorVersion((prev) => prev + 1);
      focusLexicalEditorWhenReady(editorContainerRef.current);
    }
  }, [templates, user.displayName]);

  const handleConfirm = useCallback(() => {
    if (!selectedTemplateId || !messageContent) return;

    const executeAction = async () => {
      await rejectContentAndRemoveFromQueue({
        variables: {
          userId: user._id,
          documentId,
          collectionName,
          rejectedReason,
          messageContent,
        },
      });
    };

    onComplete(executeAction);
  }, [selectedTemplateId, messageContent, rejectContentAndRemoveFromQueue, user._id, documentId, collectionName, rejectedReason, onComplete]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => prev === filteredTemplates.length - 1 ? 0 : prev + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev === 0 ? filteredTemplates.length - 1 : prev - 1);
        break;
      case 'Enter':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          if (selectedTemplateId && messageContent) {
            handleConfirm();
          }
        } else {
          e.preventDefault();
          if (filteredTemplates[selectedIndex]) {
            handleTemplateSelect(filteredTemplates[selectedIndex]._id);
          }
        }
        break;
      case 'Tab':
        e.preventDefault();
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
  }, [filteredTemplates, selectedIndex, handleTemplateSelect, selectedTemplateId, messageContent, handleConfirm]);

  useGlobalKeydown(useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (selectedTemplateId && messageContent) {
        e.preventDefault();
        handleConfirm();
      }
    }
  }, [selectedTemplateId, messageContent, handleConfirm]));

  return (
    <LWDialog open onClose={onClose} maxWidth="md">
      <DialogTitle>Restrict User & Send Message</DialogTitle>
      <DialogContent className="max-w-[600px] min-w-[500px]">
        <div className="mb-3 text-[14px] text-grey-700">
          This will:
          <ul>
            <li>Disable posting, commenting, creating new conversations, and voting</li>
            <li>Reject the user's most recent unreviewed post or comment</li>
            <li>Send the message below to the user</li>
            <li>Remove user from review queue</li>
          </ul>
        </div>

        {templates.length === 0 ? (
          <div>
            <Loading />
          </div>
        ) : (
          <>
            <input
              ref={searchInputRef}
              className="mb-3 w-full rounded-[4px] border border-grey-300 bg-paper px-3 py-2 font-sans text-[14px] outline-none focus:border focus:border-grey-300"
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <div className="mt-1 mb-4 flex flex-col" ref={templateListRef}>
              {filteredTemplates.map((template, index) => (
                <LWTooltip
                  key={template._id}
                  className="w-full"
                  placement="right-end"
                  tooltip={false}
                  title={
                    <Card className="w-[500px] p-3">
                      <ContentStyles contentType='comment'>
                        <ContentItemBody dangerouslySetInnerHTML={{__html: template.contents?.html ?? ""}} />
                      </ContentStyles>
                    </Card>
                  }
                >
                  <div
                    className={classNames(
                      "flex cursor-pointer items-center rounded-sm",
                      index === selectedIndex ? "bg-grey-200" : "hover:bg-grey-50",
                    )}
                    onClick={() => handleTemplateSelect(template._id)}
                  >
                    <Radio
                      checked={selectedTemplateId === template._id}
                      onChange={() => handleTemplateSelect(template._id)}
                      className="py-0.5"
                    />
                    <span className="grow text-[14px]">{template.name}</span>
                  </div>
                </LWTooltip>
              ))}
            </div>
          </>
        )}

        <div className="mt-4 min-h-[150px]" ref={editorContainerRef}>
          <ContentStyles contentType='comment'>
            <LazyLexicalEditor
              key={lexicalEditorVersion}
              data={messageContent}
              placeholder="Edit message to user..."
              onChange={setMessageContent}
              onReady={() => {}}
              commentEditor
            />
          </ContentStyles>
        </div>
      </DialogContent>
      <DialogActions className="p-4">
        <Button onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          color="primary"
          variant="contained"
          disabled={!selectedTemplateId || !messageContent}
        >
          Restrict & Notify
          <KeystrokeDisplay keystroke="Ctrl+Enter" withMargin />
        </Button>
      </DialogActions>
    </LWDialog>
  );
};

export default RestrictAndNotifyModal;
