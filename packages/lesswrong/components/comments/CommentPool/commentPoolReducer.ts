import union from "lodash/union";
import { withCommentVisible, withDisplayState, type CommentDisplayState, type CommentDisplayStates } from "./commentPoolDisplay";

/** Wrapped in an object so that choosing the same comment a second time counts as a change */
interface TargetComment {
  commentId: string
}

export interface ParentChoice {
  parentCommentId: string
  isShown: boolean
}

export interface CommentPoolState {
  displayStates: CommentDisplayStates
  /** By the ID of the reply */
  parentChoices: ReadonlyMap<string, ParentChoice>
  isExpandingAll: boolean
  requestedCommentIds: string[]
  /** A comment that's going to be shown and scrolled to, once it's loaded */
  revealTarget: TargetComment|null
  focusedComment: TargetComment|null
}

export type CommentPoolAction =
  | { type: "addDisplayStates", displayStates: CommentDisplayStates }
  | { type: "setDisplayState", commentId: string, changes: Partial<CommentDisplayState> }
  | { type: "expandAll" }
  | { type: "chooseParent", commentId: string, choice: ParentChoice }
  | { type: "reveal", commentId: string, isInPool: boolean }
  | { type: "cancelReveal" }
  | { type: "showComment", commentId: string, ancestorIds: string[] }
  /** Scroll to a comment and highlight it */
  | { type: "focusComment", commentId: string }
  | { type: "endFocus" };

export const initialCommentPoolState: CommentPoolState = {
  displayStates: new Map(),
  parentChoices: new Map(),
  isExpandingAll: false,
  requestedCommentIds: [],
  revealTarget: null,
  focusedComment: null,
};

export function commentPoolReducer(state: CommentPoolState, action: CommentPoolAction): CommentPoolState {
  switch (action.type) {
    case "addDisplayStates":
      return { ...state, displayStates: new Map([...action.displayStates, ...state.displayStates]) };
    case "setDisplayState":
      return { ...state, displayStates: withDisplayState(state.displayStates, action.commentId, action.changes) };
    case "expandAll":
      return { ...state, isExpandingAll: true };
    case "chooseParent":
      return { ...state, parentChoices: new Map(state.parentChoices).set(action.commentId, action.choice) };
    case "reveal":
      return {
        ...state,
        revealTarget: { commentId: action.commentId },
        requestedCommentIds: action.isInPool ? state.requestedCommentIds : union(state.requestedCommentIds, [action.commentId]),
      };
    case "cancelReveal":
      return { ...state, revealTarget: null };
    case "showComment":
      return { ...state, displayStates: withCommentVisible(state.displayStates, action.commentId, action.ancestorIds) };
    case "focusComment":
      return { ...state, revealTarget: null, focusedComment: { commentId: action.commentId } };
    case "endFocus":
      return { ...state, focusedComment: null };
  }
}
