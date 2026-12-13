import type { ForumTypeString } from './instanceSettings';
import { wikiLabelsSetting } from './instanceSettings';

export interface WikiLabels {
  /** The wiki as a whole, in navigation and page titles. */
  section: string,
  /** One page of the wiki, whether or not it is also a tag. */
  page: string,
  pages: string,
  /** What an author applies to a post. */
  tag: string,
  tags: string,
}

const lessWrongLabels: WikiLabels = {
  section: "Concepts",
  page: "Wikitag",
  pages: "Wikitags",
  tag: "Wikitag",
  tags: "Wikitags",
};

export function getWikiLabels(forumType: ForumTypeString): WikiLabels {
  return wikiLabelsSetting.get(forumType) ?? lessWrongLabels;
}
