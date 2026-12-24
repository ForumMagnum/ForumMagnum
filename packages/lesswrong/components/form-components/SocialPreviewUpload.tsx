import type { ForumTypeString } from '@/lib/instanceSettings';
import { useForumType } from '@/components/hooks/useForumType';
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { siteImageSetting } from '@/lib/instanceSettings';
import { htmlToText } from "html-to-text";
import { truncate } from "../../lib/editor/ellipsize";
import { getPostDescription } from "../posts/PostsPage/structuredData";
import {
  PLAINTEXT_DESCRIPTION_LENGTH,
  PLAINTEXT_HTML_TRUNCATION_LENGTH
} from '@/lib/collections/revisions/revisionConstants';
import { randomId } from "../../lib/random";
import Input from "@/lib/vendor/@material-ui/core/src/Input";
import { sanitize } from "@/lib/utils/sanitize";
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import type { EditablePost } from '../../lib/collections/posts/helpers';
import { defineStyles, useStyles } from '../hooks/useStyles';
import ImageUpload2, { type ImageUpload2Styles } from "./ImageUpload2";
import { getMarkdownIt, getMarkdownItNoMathjax } from "@/lib/utils/markdownItPlugins";
import { getClassName } from '@/lib/jssStyles';

const DESCRIPTION_HEIGHT = 56; // 3 lines

const styles = defineStyles('SocialPreviewUpload', (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  // ── Card: mimics a Twitter/X "Summary Card with Large Image" ──
  card: {
    borderRadius: 16,
    border: theme.palette.greyBorder("1px", 0.15),
    overflow: "hidden",
    // Force image to always fill the card width at 16:9
    [`& .${getClassName<ImageUpload2Styles>("ImageUpload2", "imageBackground")}`]: {
      width: "100%",
      aspectRatio: "16 / 9",
    },
  },
  cardTextArea: {
    padding: "8px 12px 10px",
    backgroundColor: theme.palette.panelBackground.default,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 700,
    lineHeight: "1.3",
    overflowWrap: "anywhere",
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    marginBottom: 2,
  },

  // ── Description editor ──
  descriptionWrapper: {
    minHeight: DESCRIPTION_HEIGHT,
    marginBottom: 2,
  },
  description: {
    fontSize: 13,
    fontWeight: 400,
    color: theme.palette.greyAlpha(0.55),
    overflowWrap: "anywhere",
    whiteSpace: "pre-line",
    paddingTop: 0,
    paddingBottom: 2,
    maxHeight: DESCRIPTION_HEIGHT + 16,
    alignItems: "baseline",
    width: "100%",
    borderBottom: "none",
    overflow: "auto",
  },

  // ── Below-card revert link ──
  revertRow: {
    display: "flex",
    justifyContent: "flex-end",
  },
  revertButton: {
    ...theme.typography.commentStyle,
    fontSize: 12,
    fontWeight: 600,
    fontStyle: "italic",
    color: theme.palette.greyAlpha(0.5),
    cursor: "pointer",
    "&:hover": {
      color: theme.palette.greyAlpha(0.8),
    },
  },
}));

export type SocialPreviewUploadStyles = typeof styles;

/**
 * Build the preview description and extract the first image in the document to use as a fallback. This is duplicating
 * the fairly roundabout process that happens on the server to generate the preview description and image. The logic here
 * is _almost_ exactly the same, but skips some overly complicated or potentially slow steps, namely:
 * - trimming whitespace
 * - rendering LaTex
 * - handling markdown and DraftJS (seeing as these are no longer supported for non admins)
 *
 * The complete process:
 * 1. The document is saved on the server (on submit or "save as draft")
 *  1.1. originalContents is converted to html using dataToHtml, this handles LaTeX and trimming whitespace also (packages/lesswrong/server/editor/make_editable_callbacks.ts)
 *  1.2. socialPreviewImageAutoUrl is set to the first image in the document (packages/lesswrong/server/callbacks/postCallbacks.ts)
 * 2. The document is loaded
 *  2.1. plaintextDescription is resolved from the html (packages/lesswrong/server/resolvers/revisionResolvers.ts)
 *  2.2. socialPreviewImageUrl is resolved from the combination of socialPreviewImageId (the image that is (maybe) set explicitly) and socialPreviewAutoUrl (packages/lesswrong/lib/collections/posts/schema.tsx)
 * 3. The head tags are set in PostsPage (packages/lesswrong/components/posts/PostsPage/PostsPage.tsx)
 *  3.1 plaintextDescription is truncated
 *  3.2 socialPreviewImageUrl is just used directly
 */
const buildPreviewFromDocument = (
  document: Omit<EditablePost, 'socialPreviewData'> & { socialPreviewData: SocialPreviewInput | null | undefined },
  socialText: string | undefined,
  forumType: ForumTypeString,
): { description: string | null; fallbackImageUrl: string | null } => {
  const originalContents = document.contents?.originalContents;
  const customHighlight = document.customHighlight?.originalContents;

  const toPlainText = (content: string, type: string) => {
    if (!content) return null;
    const html = type === "markdown" ? getMarkdownItNoMathjax().render(content, { docId: randomId() }) : content;
    const truncatedHtml = truncate(sanitize(html), PLAINTEXT_HTML_TRUNCATION_LENGTH);
    return htmlToText(truncatedHtml, {
      wordwrap: false,
      selectors: [
        { selector: "img", format: "skip" },
        { selector: "a", options: { ignoreHref: true } },
        { selector: "p", options: { leadingLineBreaks: 1 } },
        { selector: "h1", options: { trailingLineBreaks: 1 } },
        { selector: "h2", options: { trailingLineBreaks: 1 } },
        { selector: "h3", options: { trailingLineBreaks: 1 } },
      ],
    }).substring(0, PLAINTEXT_DESCRIPTION_LENGTH);
  };

  const processContents = (contents: { type: string; data: string }) => {
    if (!["html", "ckEditorMarkup", "markdown", "lexical"].includes(contents.type)) {
      return {
        description: `<Description preview not supported for this editor type (${contents.type}), switch to HTML, Markdown, or LessWrong Docs to see the description preview>`,
        image: null,
      };
    }
    const data = document.contents?.dataWithDiscardedSuggestions ?? contents.data;
    const html = contents.type === "markdown" ? getMarkdownIt().render(data, { docId: randomId() }) : data;
    const parser = new DOMParser();
    const htmlDoc = parser.parseFromString(html, "text/html");
    const img = htmlDoc.querySelector("img");
    const plaintextDescription = toPlainText(html, contents.type);
    return {
      description: plaintextDescription,
      image: img?.getAttribute("src"),
    };
  };

  const originalContentProcessed = originalContents
    ? processContents(originalContents)
    : { description: null, image: null };
  const highlightPlaintextDesc = customHighlight ? toPlainText(customHighlight.data, customHighlight.type) : null;

  const previewDesc =
    socialText !== undefined
      ? socialText
      : getPostDescription({
          ...document,
          contentsExcerpt: { plaintextDescription: originalContentProcessed.description },
          customHighlight: { plaintextDescription: highlightPlaintextDesc },
        }, forumType);

  return {
    description: previewDesc,
    fallbackImageUrl: originalContentProcessed.image ?? null,
  };
};

const SocialPreviewTextEdit = ({
  value,
  updateValue,
}: {
  value: string;
  updateValue: (value: string) => void;
}) => {
  const classes = useStyles(styles);

  // This handling here is a workaround for a bug in the Input component, you can ignore it
  // and just assume `value` is the source of truth here
  //
  // Details of the bug: The Input component manages its own size with some javascript which sets
  // its height explicitly. When you type one character at a time this is fine, but when a large
  // block of text is pasted in it fails to expand the height enough (I think it only does one line
  // per update) and a scroll is introduced. This workaround makes it so large updates are incrementally
  // added when the length reaches the danger zone of introducing a scroll.
  const INCREMENT = 10;
  const MAX_SAFE_LENGTH = 100;
  const getNewLength = (currentLength: number) => Math.max(currentLength + INCREMENT, MAX_SAFE_LENGTH);

  const [displayedValue, setDisplayedValue] = useState(value);

  useEffect(() => {
    if (displayedValue !== value) {
      setDisplayedValue(value.slice(0, getNewLength(displayedValue.length)));
    }
  }, [value, displayedValue]);

  return (
    <div className={classes.descriptionWrapper}>
      <Input
        className={classes.description}
        placeholder={"Write a preview subtitle..."}
        value={displayedValue}
        onChange={(event) => {
          setDisplayedValue(event.target.value.slice(0, getNewLength(value.length)));
          updateValue(event.target.value);
        }}
        disableUnderline={true}
        multiline
      />
    </div>
  );
};

interface SocialPreviewUploadProps {
  field: TypedFieldApi<SocialPreviewInput | null | undefined>;
  post: EditablePost;
  croppingAspectRatio?: number;
}

export const SocialPreviewUpload = ({
  field,
  post,
  croppingAspectRatio,
}: SocialPreviewUploadProps) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const value = field.state.value;

  const docWithValue = { ...post, socialPreviewData: value };

  const textValue = value?.text ?? undefined;

  const { description, fallbackImageUrl } = useMemo(
    () => buildPreviewFromDocument(docWithValue, textValue, forumType),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      docWithValue.contents?.originalContents,
      docWithValue.contents?.dataWithDiscardedSuggestions,
      docWithValue.customHighlight?.originalContents,
      textValue,
      forumType,
    ]
  );

  const updateImageId = useCallback((imageId?: string) => {
    field.handleChange({ ...value, imageId });
  }, [field, value]);

  const updateText = useCallback((text?: string) => {
    field.handleChange({ ...value, text });
  }, [field, value]);

  return (
    <div className={classes.root}>
      <div className={classes.card}>
        <ImageUpload2
          name={"socialPreviewImageId"}
          value={post.socialPreviewData?.imageId}
          updateValue={updateImageId}
          clearField={() => updateImageId(undefined)}
          label={fallbackImageUrl ? "Change preview image" : "Upload preview image"}
          croppingAspectRatio={croppingAspectRatio}
          placeholderUrl={fallbackImageUrl || siteImageSetting.get(forumType)}
        />
        <div className={classes.cardTextArea}>
          <div className={classes.cardTitle}>
            {post.title || "Title"}
          </div>
          <SocialPreviewTextEdit value={description ?? ""} updateValue={updateText} />
        </div>
      </div>

      {textValue !== undefined && (
        <div className={classes.revertRow}>
          <div className={classes.revertButton} onClick={() => updateText(undefined)}>
            use default text
          </div>
        </div>
      )}
    </div>
  );
};
