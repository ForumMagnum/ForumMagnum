import { getWikiLabels, type WikiLabels } from '@/lib/wikiLabels';
import { useForumType } from './useForumType';

export function useWikiLabels(): WikiLabels {
  const { forumType } = useForumType();
  return getWikiLabels(forumType);
}
