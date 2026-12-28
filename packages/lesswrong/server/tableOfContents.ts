import { CommentsViews, questionAnswersSortings } from '../lib/collections/comments/views';
import { updateDenormalizedHtmlAttributions, UpdateDenormalizedHtmlAttributionsOptions } from './tagging/updateDenormalizedHtmlAttributions';
import { annotateAuthors } from './attributeEdits';
import { getDefaultViewSelector } from '../lib/utils/viewUtils';
import { extractTableOfContents, getTocComments, ToCData, type ToCSection } from '../lib/tableOfContents';
import { parseDocumentFromString } from '../lib/domParser';
import { getNormalizedEditableResolver } from '@/lib/editor/make_editable';
import { captureException } from '@/lib/sentryWrapper';
import { applyCustomArbitalScripts } from './utils/arbital/arbitalCustomScripts';
import { isEditableField } from './editor/isEditableField';
import { getCollectionAccessFilter } from './permissions/accessFilters';
import { answerTocExcerptFromHTML, truncate } from '@/lib/editor/ellipsize';
import { htmlToTextDefault } from '@/lib/htmlToText';

function getTocAnswers(answers: DbComment[]): ToCSection[] {
  const answerSections: ToCSection[] = answers.map((answer): ToCSection => {
    const { html } = answer.contents || {};
    const highlight = truncate(html, 900);
    const shortHighlight = htmlToTextDefault(answerTocExcerptFromHTML(html ?? ""));
    const { author } = answer;

    return {
      title: `${answer.baseScore} ${author}`,
      answer: {
        baseScore: answer.baseScore ?? 0,
        voteCount: answer.voteCount,
        postedAt: answer.postedAt,
        author: author,
        highlight,
        shortHighlight,
      },
      anchor: answer._id,
      level: 2,
    };
  });

  if (answerSections.length) {
    return [
      { anchor: "answers", level: 1, title: "Answers" },
      ...answerSections,
      { divider: true, level: 0, anchor: "postAnswersDivider" },
    ];
  } else {
    return [];
  }
}

async function getTocAnswersServer(document: DbPost, context: ResolverContext) {
  const { Comments } = context;

  if (!document.question) return []

  let answersTerms: MongoSelector<DbComment> = {
    answer:true,
    postId: document._id,
    draft: false,
    deleted:false,
  }
  if (context.forumType === 'AlignmentForum') {
    answersTerms.af = true
  }
  const answers = await Comments.find(answersTerms, {sort:questionAnswersSortings.top}).fetch();
  return getTocAnswers(answers)
}

async function getTocCommentsServer(document: DbPost, context: ResolverContext) {
  const { Comments } = context;

  const commentSelector: any = {
    ...await getDefaultViewSelector(CommentsViews, context),
    answer: false,
    draft: false,
    parentAnswerId: null,
    postId: document._id
  }
  if (document.af && context.forumType === 'AlignmentForum') {
    commentSelector.af = true
  }
  const commentCount = await Comments.find(commentSelector).count()
  return getTocComments({post: document, commentCount, forumType: context.forumType})
}

async function getHtmlWithContributorAnnotations({
  document,
  collectionName,
  fieldName,
  version,
  context,
}: UpdateDenormalizedHtmlAttributionsOptions & {
  version: string | null,
  context: ResolverContext,
}) {
  const { Revisions, [collectionName]: collection } = context;

  if (!isEditableField([fieldName, collection.schema[fieldName]])) {
    // eslint-disable-next-line no-console
    console.log(`Author annotation failed: Field ${fieldName} not in editableCollectionsFields[${collectionName}]`);
    return null;
  }

  if (version) {
    try {
      const html = await annotateAuthors(document._id, collectionName, fieldName, context, version);
      return html;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.log("Author annotation failed");
      // eslint-disable-next-line no-console
      console.log(e);
      const revision = await Revisions.findOne({ documentId: document._id, version, fieldName });
      if (!revision?.html) return null;
      const checkAccess = getCollectionAccessFilter('Revisions');
      if (!await checkAccess(context.currentUser, revision, context))
        return null;
      return revision.html;
    }
  } else {
    try {
      if (document.htmlWithContributorAnnotations) {
        return document.htmlWithContributorAnnotations;
      } else {
        const updateOptions: UpdateDenormalizedHtmlAttributionsOptions = collectionName === 'Tags'
          ? {document, collectionName: 'Tags', fieldName: 'description', context}
          : {document, collectionName: 'MultiDocuments', fieldName: 'contents', context};
        const html = await updateDenormalizedHtmlAttributions(updateOptions);
        return html;
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.log("Author annotation failed");
      // eslint-disable-next-line no-console
      console.log(e);
      // already validated fieldName is in editableCollectionsFields[collectionName]
      return (document as any)[fieldName]?.html ?? "";
    }
  }
}

const getPostContents = getNormalizedEditableResolver<"Posts">("contents");

export async function getPostHeadings(post: DbPost, args: {version?: string}, context: ResolverContext) {
  const revision = await getPostContents(post, args, context);
  if (!revision && (args.version || post.contents_latest)) return null;

  const html = revision?.html ?? "";
  try {
    const toc = extractTableOfContents(parseDocumentFromString(html));
    return {html: toc?.html || html, sections: toc?.sections ?? []};
  } catch (e) {
    captureException(e);
    return {html, sections: null};
  }
}

export async function getToCforPost(post: DbPost, args: {version?: string}, context: ResolverContext): Promise<ToCData | null> {
  const headings = await getPostHeadings(post, args, context);
  if (!headings?.sections) return null;

  const sections = await getPostTocSections(post, headings.sections, context);
  return {html: headings.html || null, sections};
}

export async function getPostTocSections(post: DbPost, headings: ToCData["sections"], context: ResolverContext) {
  try {
    const [answers, comments] = await Promise.all([
      getTocAnswersServer(post, context),
      getTocCommentsServer(post, context),
    ]);
    return [...headings, ...answers, ...comments];
  } catch (e) {
    captureException(e);
    return headings;
  }
}

export const getToCforTag = async ({document, version, context}: {
  document: DbTag,
  version: string|null,
  context: ResolverContext,
}): Promise<ToCData|null> => {
  let html: string;
  html = await getHtmlWithContributorAnnotations({
    document,
    collectionName: 'Tags',
    fieldName: 'description',
    version,
    context,
  });

  if (!html) return { html, sections: [] };

  html = await applyCustomArbitalScripts(html);
  
  const tableOfContents = extractTableOfContents(parseDocumentFromString(html))
  let tocSections = tableOfContents?.sections || []
  
  return {
    html: tableOfContents?.html||null,
    sections: tocSections,
  }
}

export const getToCforMultiDocument = async ({document, version, context}: {
  document: DbMultiDocument,
  version: string|null,
  context: ResolverContext,
}): Promise<ToCData | null> => {
  let html: string;
  html = await getHtmlWithContributorAnnotations({
    document,
    collectionName: 'MultiDocuments',
    fieldName: 'contents',
    version,
    context,
  });

  if (!html) return { html, sections: [] };

  html = await applyCustomArbitalScripts(html);
  
  const tableOfContents = extractTableOfContents(parseDocumentFromString(html))
  let tocSections = tableOfContents?.sections || []
  
  return {
    html: tableOfContents?.html||null,
    sections: tocSections,
  }
}
