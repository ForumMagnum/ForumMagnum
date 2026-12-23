import { useEffect, useMemo, type Dispatch } from "react";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { useMessages } from "@/components/common/withMessages";
import { getParentIdsToLoad, getShownParents, noShownParents, type ShownParents } from "./commentPoolParents";
import type { CommentPoolAction, ParentChoice } from "./commentPoolReducer";

const ParentsQuery = gql(`
  query CommentPoolParents($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
    }
  }
`);

/** Load the comments that ones in a pool are replies to, where those should be shown */
export function useShownParents({ comments, parentChoices, showParentDefault, dispatch }: {
  /** The comments that are in the pool anyway */
  comments: CommentsList[],
  parentChoices: ReadonlyMap<string, ParentChoice>,
  showParentDefault: boolean,
  dispatch: Dispatch<CommentPoolAction>,
}): ShownParents {
  const { flash } = useMessages();
  const parentIds = useMemo(
    () => getParentIdsToLoad({ comments, parentChoices, showParentDefault }),
    [comments, parentChoices, showParentDefault]
  );
  const { data, previousData, loading } = useQuery(ParentsQuery, {
    variables: {
      selector: { byIds: { commentIds: parentIds } },
      limit: parentIds.length,
      enableTotal: false,
    },
    skip: !parentIds.length,
  });
  const results = (data ?? previousData)?.comments?.results;
  const loadedParents = useMemo(() => new Map((results ?? []).map(comment => [comment._id, comment])), [results]);

  useEffect(() => {
    if (loading) {
      return;
    }
    const unavailableChoices = [...parentChoices].filter(([_, { parentCommentId, isShown }]) =>
      isShown && parentIds.includes(parentCommentId) && !loadedParents.has(parentCommentId)
    );
    for (const [commentId, { parentCommentId }] of unavailableChoices) {
      dispatch({ type: "chooseParent", commentId, choice: { parentCommentId, isShown: false } });
      flash("That comment isn't available");
    }
  }, [loading, parentChoices, parentIds, loadedParents, dispatch, flash]);

  return useMemo(() => parentIds.length > 0
    ? getShownParents({ comments, loadedParents, isLoading: loading, parentChoices, showParentDefault })
    : noShownParents,
  [parentIds, comments, loadedParents, loading, parentChoices, showParentDefault]);
}
