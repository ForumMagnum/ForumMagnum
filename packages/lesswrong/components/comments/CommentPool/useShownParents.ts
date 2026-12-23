import { useEffect, useMemo, type Dispatch } from "react";
import { useMessages } from "@/components/common/withMessages";
import { getParentIdsToLoad, getShownParents, noShownParents, type ShownParents } from "./commentPoolParents";
import type { CommentPoolAction, ParentChoice } from "./commentPoolReducer";
import { useCommentsWithAncestors } from "./useCommentsWithAncestors";

export function useShownParents({ comments, parentChoices, showParentDefault, dispatch }: {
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
  const { comments: loadedComments, loading } = useCommentsWithAncestors(parentIds);
  const loadedParents = useMemo(() => new Map(loadedComments.map(comment => [comment._id, comment])), [loadedComments]);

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
