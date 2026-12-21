import { createAdminContext, createAnonymousContext } from '../vulcan-lib/createContexts';
import merge from 'lodash/merge';
import Revisions from '../../server/collections/revisions/collection';
import { ckEditorBundleVersion } from '../../lib/wrapCkEditor';
import { createCollaborativeSession, createRemoteStorageDocument, deleteCkEditorCloudDocument, fetchCkEditorDocumentFromStorage, flushAllCkEditorCollaborations, postIdToCkEditorDocumentId, saveOrUpdateDocumentRevision } from '../ckEditor/ckEditorApi';
import { CreateDocumentPayload } from '../ckEditor/ckEditorApiValidators';
import { cheerioWrapAll } from '../editor/conversionUtils';
import { cheerioParse } from '../utils/htmlUtil';
import { registerMigration } from './migrationUtils';
import { sleep } from '../../lib/helpers';
import { Posts } from '../../server/collections/posts/collection';
import { getStoredOriginalContentsForRevision } from '@/lib/collections/revisions/helpers';

const widgetizeDialogueMessages = (html: string, _postId: string) => {
  const $ = cheerioParse(html);

  let anyChanges = false;

  //for each dialogue message, we check if it's contents represented as paragraphs are already wrapped in a div or not, 
  //if not we wrap them in a dialogue-message-content div
  $('.dialogue-message').each((_i, el) => {
    const existingContentWrapper = $(el).find('.dialogue-message-content');
    if (existingContentWrapper.length === 0) {
      cheerioWrapAll($(el).find('p'), '<div class="dialogue-message-content"></div>', $);
      anyChanges = true;
    }
  })

  return { anyChanges, migratedHtml: $.html() };
}

async function wrapMessageContents(postId: string) {
  const latestRevisionPromise = Revisions.findOne({ documentId: postId, fieldName: 'contents' }, { sort: { editedAt: -1 } });
  const ckEditorId = postIdToCkEditorDocumentId(postId);
  
  let html;
  let remoteDocument;
  try {
    remoteDocument = await fetchCkEditorDocumentFromStorage(ckEditorId);
    html = remoteDocument.content.data;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.log('Error getting remote html of dialogue', { err });
  }

  // If there's no remote session for a dialogue, fall back to migrating the latest revision
  const latestRevision = await latestRevisionPromise;
  const latestRevisionOriginalContents = latestRevision
    ? await getStoredOriginalContentsForRevision(latestRevision, createAnonymousContext())
    : null;
  html ??= latestRevisionOriginalContents?.data;

  const results = widgetizeDialogueMessages(html!, postId);
  return {
    ...results,
    remoteDocument
  };
}

async function saveAndDeleteRemoteDocument(postId: string, migratedHtml: string, ckEditorId: string) {
  await saveOrUpdateDocumentRevision(postId, migratedHtml, "LessWrong");

  try {
    //Repeated twice because ckEditor is bad at their jobs. Without this, 
    //complains about inability to create new session when there's an existing one
    await deleteCkEditorCloudDocument(ckEditorId);
    await deleteCkEditorCloudDocument(ckEditorId);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.log('Failed to delete remote document from storage', { err });
  }
}

async function _migrateDialogue(postId: string) {
  const ckEditorId = postIdToCkEditorDocumentId(postId);
  const { anyChanges, migratedHtml, remoteDocument } = await wrapMessageContents(postId);
  if (anyChanges) {
    await saveAndDeleteRemoteDocument(postId, migratedHtml, ckEditorId);

    const updatedContent = {
      content: {
        use_initial_data: false,
        data: migratedHtml,
        bundle_version: ckEditorBundleVersion
      }
    };

    //empirically necessary to prevent an error about inability to create new session because one already exists
    await sleep(10000)
    if (remoteDocument) {
      const newDocumentPayload: CreateDocumentPayload = merge({ ...remoteDocument }, updatedContent);
      // Push the selected revision
      try {
        await createRemoteStorageDocument(newDocumentPayload, createAdminContext().forumType);
      } catch (err) {
        //eslint-disable-next-line no-console
        console.log('Error pushing new document payload', { err })
      }
    } else {
      await createCollaborativeSession(ckEditorId, migratedHtml);
    }
  }
}

export const migrateDialogue = async (postId: string) => {
  const dialogue = await Posts.findOne({_id: postId}, {}, {_id: 1});
  if (dialogue) await _migrateDialogue(dialogue._id)
}

export default registerMigration({
  name: "widgetizeDialogueMessages",
  dateWritten: "2023-10-25",
  idempotent: true,
  action: async () => {
    const dialogues = await Posts.find({collabEditorDialogue: true}, {}, {_id: 1}).fetch();
    const dialogueMigrations = dialogues.map((dialogue) => _migrateDialogue(dialogue._id));

    await Promise.all(dialogueMigrations);
    await flushAllCkEditorCollaborations();
  }
});
