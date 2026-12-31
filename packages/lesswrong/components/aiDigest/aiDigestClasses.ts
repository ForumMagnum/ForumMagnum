import classNames from "classnames";

const NOTE_LABEL_CLASSES = "text-[12px] leading-[1.2] font-semibold tracking-[1.4px] uppercase";

/**
 * Sizes and spacing that the digest page (AiDigestIssueView) and the digest
 * email (AiDigestEmail) have in common. A few of the page's margins are padding in
 * the email, because table cells can't have margins, and those are in each of the
 * two. This is in `components` because Tailwind doesn't look for class names in
 * `lib` or `server`.
 */
export const aiDigestClasses = {
  aiNote: "mt-[22px]",
  aiNoteBox: "rounded-[6px] px-5 pt-[17px] pb-[18px]",
  aiNoteLabel: classNames("mb-2", NOTE_LABEL_CLASSES),
  aiNoteParagraph: "m-0 mt-2.5 text-[15px] leading-[1.5]",
  customPromptLabel: classNames("mb-1.5", NOTE_LABEL_CLASSES),

  section: "mt-9",
  curatedTitle: "text-[11px] leading-[1.2] font-semibold tracking-[1.8px] uppercase",
  quietItem: "leading-[1.35]",
  quietTitle: "text-[16px] font-medium",
  quietAuthor: "text-[13px]",

  card: "rounded-[6px]",
  author: "text-[15px] font-semibold",
  date: "text-[13px]",
  footer: "pt-2.5",
  readMore: "text-[14px]",
  reason: "text-[12px]",

  headlineImage: "block h-[220px] w-full object-cover",
  headlineBody: "px-6 pt-5 pb-3.5",
  headlineTitle: "m-0 mb-1.5 text-[22px] leading-[1.2] font-medium -tracking-[0.3px]",
  headlineMetadata: "mb-3 text-[13px] leading-[1.4]",

  compactBody: "pt-4 pr-4 pb-2 pl-5",
  compactTitle: "m-0 mb-1 text-[17px] leading-[1.25] font-medium",
  compactMetadata: "mb-2 text-[12.5px]",
  compactImageWrap: "pt-4 pr-5 pb-2 pl-0",
  compactImage: "block h-[76px] rounded-sm object-cover",
  compactFooter: "px-5 pt-0 pb-3.5",

  quickTakeBody: "px-4 pt-3.5 pb-3",
  quickTakeMeta: "mb-2",
  quickTakeLabel: "rounded-sm px-[7px] pt-0.5 pb-[3px] text-[11px] leading-[1.2] font-semibold",
  quickTakeText: "m-0 mb-3 text-[15px] leading-[1.5]",

  discussionBody: "px-[22px] pt-[18px] pb-5",
  discussionTitle: "m-0 mb-2.5 text-[16px] leading-[1.3] font-normal",
  discussionTitleSubject: "font-medium",
  comment: "rounded-sm",
  rootComment: "mb-2.5",
  commentContent: "px-3 pt-2.5 pb-3",
  commentByline: "mb-2",
  commentText: "text-[15px] leading-[1.5]",
};
