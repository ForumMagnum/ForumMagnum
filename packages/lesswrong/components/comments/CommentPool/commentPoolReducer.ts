import { withCommentExpanded, withCommentVisible, withDisplayState, type CommentDisplayState, type CommentDisplayStates } from "./commentPoolDisplay";

/** Wrapped in an object so that choosing the same comment a second time counts as a change */
interface TargetComment {
  commentId: string
}

/** That the user chose to show or hide the comment that another one is a reply to */
export interface ParentChoice {
  parentCommentId: string
  isShown: boolean
}

export interface CommentPoolState {
  displayStates: CommentDisplayStates
  /** By the ID of the reply */
  parentChoices: ReadonlyMap<string, ParentChoice>
  isExpandingAll: boolean
  /** Comments that the pool should load even though they weren't in the list that it was given */
  requestedCommentIds: string[]
  /** A comment that's going to be shown and scrolled to, once it's loaded */
  revealTarget: TargetComment|null
  /** The comment that was just scrolled to, which is highlighted */
  focusedComment: TargetComment|null
}

export type CommentPoolAction =
  | { type: "addDisplayStates", displayStates: CommentDisplayStates }
  | { type: "setDisplayState", commentId: string, changes: Partial<CommentDisplayState> }
  | { type: "expandComment", commentId: string }
  | { type: "expandAll" }
  | { type: "chooseParent", commentId: string, choice: ParentChoice }
  | { type: "reveal", commentId: string }
  | { type: "requestComment", commentId: string }
  | { type: "cancelReveal" }
  /** Expand a comment and uncollapse everything it's in */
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
    case "expandComment":
      return { ...state, displayStates: withCommentExpanded(state.displayStates, action.commentId) };
    case "expandAll":
      return { ...state, isExpandingAll: true };
    case "chooseParent":
      return { ...state, parentChoices: new Map(state.parentChoices).set(action.commentId, action.choice) };
    case "reveal":
      return { ...state, revealTarget: { commentId: action.commentId } };
    case "requestComment":
      return { ...state, requestedCommentIds: [...state.requestedCommentIds, action.commentId] };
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
