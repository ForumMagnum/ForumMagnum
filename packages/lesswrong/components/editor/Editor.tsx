import React, { Component, MutableRefObject } from 'react';
import { userUseMarkdownPostEditor } from '../../lib/collections/users/helpers';
import { COLLAPSIBLE_MARKER_GUTTER } from '../../themes/stylePiping'
import classNames from 'classnames';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import debounce from 'lodash/debounce';
import { isClient } from '../../lib/executionEnvironment';
import type { CollaborativeEditingAccessLevel } from '../../lib/collections/posts/collabEditingPermissions';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import FormLabel from '@/lib/vendor/@material-ui/core/src/FormLabel';
import {checkEditorValid} from './validation'
import ContentStyles from "../common/ContentStyles";
import WarningBanner from "../common/WarningBanner";
import { Typography } from "../common/Typography";
import { MenuItem } from "../common/Menus";
import Loading from "../vulcan-core/Loading";
import LexicalCommentEditor from './LexicalCommentEditor';
import LazyLexicalEditor from './LazyLexicalEditor';
import type { SubmitDataGetters } from '../lexical/Editor';
import dynamic from 'next/dynamic';
import { breakpoints } from '@/lib/breakpoints';

const CKCommentEditor = dynamic(() => import("./CKCommentEditor"), { loading: () => null });
const CKPostEditor = dynamic(() => import("./CKPostEditor"), { loading: () => null });

const postEditorHeight = 400;
const commentEditorHeight = 100;
const commentMinimalistEditorHeight = 28;
const postEditorHeightRows = 15;
const commentEditorHeightRows = 5;

export const styles = (theme: ThemeType) => ({
  root: {
    position: 'relative'
  },
  editor: {
    position: 'relative',
    // Using '*' selectors is a bit dangerous, as is using '!important'
    // This is necessary to catch spoiler-selectors on 'code' elemenents, as implemented in draft-js, 
    // which involved nested spans with manually set style attributes, which can't be overwritten except via 'important'
    //
    // This selector isn't necessary on rendered posts/comments, just the draft-js editor.
    // To minimize potential damage from */important it's only applied here.
    '& .spoiler:not(:hover) *': {
      backgroundColor: `${theme.palette.panelBackground.spoilerBlock} !important`
    },
  },
  label: {
    display: 'block',
    fontSize: 10,
    marginBottom: 6,
  },
  plainEditorContentStyles: {
    marginTop: 0,
  },
  markdownEditor: {
    fontSize: "inherit",
    fontFamily: "inherit",
  },
  postBodyStyles: {
    cursor: "text",
    padding: 0,
  },

  answerStyles: {
    cursor: "text",
    maxWidth:620,
  },

  commentBodyStyles: {
    cursor: "text",
    marginTop: 0,
    marginBottom: 0,
    padding: 0,
    pointerEvents: 'auto'
  },
  commentBodyStylesMinimalist: {
    cursor: "text",
    marginTop: 0,
    marginBottom: 0,
    padding: 0,
    pointerEvents: 'auto',
    '& textarea': {
      marginTop: 0,
      maxHeight: commentMinimalistEditorHeight,
      '&:focus': {
        maxHeight: '128px',
      }
    },
    lineHeight: '1em',
  },
  
  questionWidth: {
    width: 640,
    [breakpoints.down('sm')]: {
      width: '100%'
    }
  },
  postEditorHeight: {
    minHeight: postEditorHeight,
    '& .ck.ck-content': {
      minHeight: postEditorHeight,
    },
    '& .ck-sidebar .ck-content': {
      minHeight: "unset"
    }
  },
  commentEditorHeight: {
    minHeight: commentEditorHeight,
    '& .ck.ck-content': {
      minHeight: commentEditorHeight,
    }
  },
  commentMinimalistEditorHeight: {
    '& .ck-editor__editable': {
      maxHeight: "300px"
    },
    '& .ck.ck-editor__editable_inline>:last-child': {
      marginBottom: 0
    },
  },
  maxHeight: {
    maxHeight: "calc(100vh - 450px)",
    overflowY: "scroll"
  },
  select: {
    marginRight: 12
  },
  placeholder: {
    position: "absolute",
    top: 0,
    color: theme.palette.grey[500],
    whiteSpace: "pre-wrap",
    // Without this pointerEvent code, there's a weird thing where if you try to click the placeholder text, instead of focusing on the editor element, it... doesn't. This is overriding something habryka did to make spoiler tags work. We discussed this for awhile and this seemed like the best option.
    pointerEvents: "none",
    "& *": {
      pointerEvents: "none",
    }
  },
  placeholderCollaborationSpacing: {
    top: 60
  },
  changeDescriptionRow: {
    display: "flex",
    alignItems: "center",
  },
  changeDescriptionLabel: {
    marginLeft: 8,
    marginRight: 8,
    color: theme.palette.text.normal,
  },
  changeDescriptionInput: {
    flexGrow: 1,
  },
  markdownImgErrText: {
    margin: `${24}px 0`,
    color: theme.palette.error.main,
  },
})

export const autosaveInterval = 3000; //milliseconds
const validationInterval = 500; //milliseconds

export type EditorTypeString = "html"|"markdown"|"ckEditorMarkup"|"lexical";
export type LegacyEditorTypeString = EditorTypeString|"draftJS";

export const editorTypeToDisplayMap: Record<LegacyEditorTypeString,{name: string, postfix?: string}> = {
  html: {name: 'HTML', postfix: '[Admin Only]'},
  ckEditorMarkup: {name: "CkEditor"},
  markdown: {name: 'Markdown'},
  draftJS: {name: "DraftJS"},
  lexical: {name: 'LessWrong Docs'},
};

const defaultEditors: EditorTypeString[] = ['lexical', 'ckEditorMarkup']
const adminEditors: EditorTypeString[] = ['html', 'ckEditorMarkup', 'markdown', 'lexical']

/** Returns the list of editors available to the given user. */
export function getEditorsForUser(user: UsersCurrent | DbUser | null): EditorTypeString[] {
  if (user && userIsAdmin(user)) {
    return adminEditors;
  }
  if (userUseMarkdownPostEditor(user)) {
    return ['markdown', ...defaultEditors];
  }
  return defaultEditors;
}

export const getUserDefaultEditor = (user: UsersCurrent|null): EditorTypeString => {
  if (userUseMarkdownPostEditor(user)) return "markdown"
  return "lexical"
}

export function isValidEditorType(editorType: string): editorType is EditorTypeString {
  return editorType in editorTypeToDisplayMap && editorType !== 'draftJS';
}

// Contents of an editor, with `value` in the native format of the editor
// (whichever editor that is): markdown for markdown, HTML for everything
// else. Caveat: a legacy draftJS document holds its raw draftJS JSON here
// (typed loosely upstream) until LastEditedInWarning auto-converts it.
export interface EditorContents {
  type: EditorTypeString,
  value: string,
}

export interface EditorChangeEvent {
  contents: EditorContents,
  autosave: boolean,
}

export interface FormProps {
  commentMinimalistStyle?: boolean
  maxHeight?: boolean,
  fitToContent?: boolean,
}

interface EditorProps {
  ref?: MutableRefObject<Editor|null>,
  currentUser: UsersCurrent|null,
  label?: string,
  formType: "edit"|"new",
  documentId?: string,
  collectionName: CollectionNameString,
  fieldName: string,
  formProps?: FormProps,

  // Whether to use the CkEditor collaborative editor, ie, this is the
  // contents field of a shared post.
  isCollaborative: boolean,

  // If isCollaborative is set, the access level the user should have
  // with CkEditor. Otherwise ignored.
  accessLevel?: CollaborativeEditingAccessLevel,

  value: EditorContents,
  onChange: (change: EditorChangeEvent) => void,
  onFocus?: (event: AnyBecauseTodo, editor: AnyBecauseTodo) => void,
  placeholder?: string,
  commentStyles?: boolean,
  answerStyles?: boolean,
  questionStyles?: boolean,
  commentEditor?: boolean,
  hideControls?: boolean,
  maxHeight?: boolean|null,
  hasCommitMessages?: boolean,
  document?: any,
  _classes: ClassesType<typeof styles>,
}

interface EditorComponentState {
  updateType: string,
  commitMessage: string,
  ckEditorReference: any,
  loading: boolean,
  markdownImgErrs: boolean
  editorWarning?: string
}

export const getBlankEditorContents = (editorType: EditorTypeString): EditorContents => {
  return {
    type: editorType,
    value: "",
  }
}

export const isBlank = (editorContents: EditorContents): boolean => {
  if (!editorContents.value)
    return true;
  return editorContents.value.trim() === "";
}

export const getInitialEditorContents = (value: any, document: any, fieldName: string, currentUser: UsersCurrent|null): EditorContents => {
  const initialValue = value?.originalContents || document?.[fieldName]?.originalContents;
  if (initialValue?.type) {
    return {
      type: initialValue.type,
      value: initialValue.data,
    };
  }

  return getBlankEditorContents(getUserDefaultEditor(currentUser));
}

/**
 * Editor's `submitData` is called in `EditorFormComponent`.
 * Curently, the only situation where we (validly) won't have a ckEditorReference is if a podcaster is editing a post to add a podcast episode to it.
 * 
 * Podcasters don't have permissions to edit the contents of a post, so the editor itself isn't rendered (due to the field permissions).
 * 
 * Simply submitting the post was causing an error in `submitData`, since it expects a ckEditorReference if we're attempting to submit the contents of the post.
 * We just shouldn't try to submit post contents if we'll blow up by doing so (or know that we can't ahead of time).
 */
export const shouldSubmitContents = (editorRef: Editor) => {
  const editorType = editorRef.props.value.type;
  const ckEditorReference = editorRef.state.ckEditorReference;

  if (editorType !== 'ckEditorMarkup') return true;
  return !!ckEditorReference;
}

const MINIMALIST_COMMENT_BODY_CLASSES = "pointer-events-auto my-0 cursor-text p-0 leading-[1em] [&_textarea]:mt-0 [&_textarea]:max-h-7 [&_textarea]:focus:max-h-32";

// HACK: This component needs to be able have a ref so that the parent component
// can call its methods, which means it can't have any HoCs. In particular, it
// can't have 'styles' (since that would add a HoC); instead, it exports its
// styles, and has classes provided by whatever wraps it.
export class Editor extends Component<EditorProps,EditorComponentState> {
  throttledSetCkEditor;
  debouncedCheckMarkdownImgErrs;
  debouncedValidateEditor: typeof this.validateCkEditor

  /**
   * For the Lexical editor: functions for getting what `submitData` returns in
   * addition to the HTML. Set by the inner Lexical Editor component via a callback.
   */
  private _lexicalSubmitDataGetters: SubmitDataGetters | null = null;

  /**
   * The most recent HTML value received from the Lexical editor's onChange
   * callback. Used by submitData as a fallback because this.props.value may
   * be stale (React hasn't re-rendered yet after the latest onChange).
   */
  private _latestLexicalHtml: string | null = null;

  constructor(props: EditorProps) {
    super(props)

    this.state = {
      updateType: 'minor',
      commitMessage: "",
      ckEditorReference: null,
      loading: true,
      markdownImgErrs: false,
    }

    this.throttledSetCkEditor = debounce((getValue: () => any) => this.setContents("ckEditorMarkup", getValue()), autosaveInterval);
    this.debouncedCheckMarkdownImgErrs = debounce(this.checkMarkdownImgErrs, validationInterval);
    this.debouncedValidateEditor = debounce(this.validateCkEditor, validationInterval);
  }

  async componentDidMount() {
    if (isClient) {
      this.setState({loading: false})
    }
  }

  focus() {
    this.state.ckEditorReference?.focus();
  }

  clear(currentUser: UsersCurrent | null) {
    const editorType = getUserDefaultEditor(currentUser)
    const contents = getBlankEditorContents(editorType);

    this.props.onChange({
      // @RobertM - We assign a space here because empirically it seems to be the only way to reliably clear the contents of a form
      // The use-case where this was discovered was adding a "cancel" button to the expanded quick takes entry form when adopting quick takes on LW
      // The previous implementation failed for reasons that seem similar to those gestured at by the comment in `EditorFormComponent` -> `cleanupSuccessForm`
      // However, trying something similar to the workaround there _didn't_ work.
      // I still don't understand why this works (and results in an empty form, rather than one with a space character).
      contents: { ...contents, value: ' ' },
      autosave: true,
    });
  }

  /**
   * `includeYjsState` defaults to false because the Yjs snapshot is only
   * load-bearing in save/update mutations, which are much less frequent
   * than submitData calls in general.
   */
  submitData = async ({ includeYjsState = false }: { includeYjsState?: boolean } = {}) => {
    let data: string | null = null
    let dataWithDiscardedSuggestions: string | undefined
    let yjsState: string | null = null
    const { updateType, commitMessage, ckEditorReference } = this.state
    const type = this.getCurrentEditorType()
    switch(this.props.value.type) {
      case "markdown":
      case "html":
        data = this.props.value.value;
        break
      case "lexical":
        data = this._latestLexicalHtml ?? this.props.value.value;
        dataWithDiscardedSuggestions = this._lexicalSubmitDataGetters?.getDataWithDiscardedSuggestions();
        // For Lexical posts, capture the current Yjs state so
        // the revision created by updatePost has a restorable snapshot.
        if (includeYjsState) {
          yjsState = this._lexicalSubmitDataGetters?.getYjsState() ?? null;
        }
        break
      case "ckEditorMarkup":
        if (!ckEditorReference) throw Error("Can't submit ckEditorMarkup without attached CK Editor")
        data = ckEditorReference.getData()
        if (ckEditorReference.plugins.has("TrackChangesData"))  {
          // Suggested-edits made by the TrackChanges plugin should be treated as private, until they've actually been 
          // accepted by a post-author/editor. getDataWithDiscardedSuggestions is ckEditor's preferred tool for reliably
          // stripping out all suggestions from the body.
          dataWithDiscardedSuggestions = await ckEditorReference.plugins.get( 'TrackChangesData' ).getDataWithDiscardedSuggestions()
        }
        break
    }

    return {
      originalContents: {type, data, ...(yjsState ? { yjsState } : {})},
      commitMessage, updateType,
      dataWithDiscardedSuggestions
    };
  }

  setContents = (editorType: EditorTypeString, value: string) => {
    switch (editorType) {
      case "html": {
        if (this.props.value.value === value)
          return;
        this.props.onChange({
          contents: {type: editorType, value},
          autosave: true,
        });
        break;
      }
      case "markdown": {
        if (this.props.value.value === value)
          return;
        this.props.onChange({
          contents: {type: editorType, value},
          autosave: true,
        });
        this.debouncedCheckMarkdownImgErrs()
        break;
      }
      case "ckEditorMarkup": {
        this.props.onChange({
          contents: {type: editorType, value},
          autosave: true,
        })
        break;
      }
      case "lexical": {
        this._latestLexicalHtml = value;
        if (this.props.value.value === value)
          return;
        this.props.onChange({
          contents: {type: editorType, value},
          autosave: true,
        });
        break;
      }
    }
  }


  getCurrentEditorType = (): EditorTypeString => {
    return this.props.value.type;
  }


  renderUpdateTypeSelect = () => {
    const { currentUser, formType, hideControls } = this.props
    if (hideControls) return null
    if (!currentUser || !currentUser.isAdmin || formType !== "edit") { return null }
    return <Select
      value={this.state.updateType}
      onChange={(e) => {
        this.setState({ updateType: e.target.value })
      }}
      className="mr-3"
      disableUnderline
    >
      <MenuItem value={'major'}>Major Update</MenuItem>
      <MenuItem value={'minor'}>Minor Update</MenuItem>
      <MenuItem value={'patch'}>Patch</MenuItem>
    </Select>
  }
  
  renderCommitMessageInput = () => {
    const { hideControls, hasCommitMessages } = this.props
    
    if (!hasCommitMessages) return null;
    if (hideControls) return null
    
    return <div className="flex items-center">
      <span className="mx-2 type-comment text-normal">
        Edit summary (Briefly describe your changes):{" "}
      </span>
      <Input
        className="grow"
        value={this.state.commitMessage}
        onChange={(ev) => {
          this.setState({ commitMessage: ev.target.value });
        }}
      />
    </div>
  }


  renderEditorComponent = (contents: EditorContents) => {
    switch (contents.type) {
      case "ckEditorMarkup":
        return this.renderCkEditor(contents)
      case "markdown":
        return this.renderPlaintextEditor(contents)
      case "html":
        return this.renderPlaintextEditor(contents)
      case "lexical":
        return this.renderLexicalEditor(contents)
    }
  }

  renderPlaceholder = (showPlaceholder: boolean, isCollaborative: boolean) => {
    const { placeholder } = this.props
    const {className, contentType} = this.getBodyStyles();

    if (showPlaceholder) {
      return <ContentStyles contentType={contentType} className={classNames(
        "pointer-events-none absolute whitespace-pre-wrap text-grey-500 **:pointer-events-none",
        className,
        isCollaborative ? "top-[60px]" : "top-0",
      )}>
        { placeholder }
      </ContentStyles>
    }
  }

  renderCkEditor = (contents: EditorContents) => {
    const { editorWarning } = this.state
    const { ckEditorReference } = this.state
    const value = (typeof contents?.value === 'string') ? contents.value : ckEditorReference?.getData();
    const {
      documentId,
      collectionName,
      fieldName,
      currentUser,
      commentEditor,
      formType,
      isCollaborative,
      onFocus,
      document,
    } = this.props;
    const PostOrCommentEditor = commentEditor ? CKCommentEditor : CKPostEditor;
    if (!PostOrCommentEditor) {
      return <Loading />
    } else {
      const editorProps = {
        data: value,
        documentId: documentId,
        collectionName, fieldName,
        formType: formType,
        userId: currentUser?._id,
        placeholder: this.props.placeholder ?? undefined,
        onChange: (_event: AnyBecauseTodo, editor: AnyBecauseTodo) => {
          this.debouncedValidateEditor(editor.model.document)
          // If transitioning from empty to nonempty or nonempty to empty,
          // bypass throttling. These cases don't have the performance
          // implications that motivated having throttling in the first place,
          // and this prevents a timing bug with form-clearing on submit.
          if (!editor.data.model.hasContent(editor.model.document.getRoot('main'))) {
            this.throttledSetCkEditor.cancel();
            this.setContents("ckEditorMarkup", editor.getData());
          } else {
            this.throttledSetCkEditor(() => editor.getData())
          }
        },
        onFocus,
        onReady: (editor: any) => this.setState({ckEditorReference: editor}),
        document,
      }

      // if document is shared with at least one user, it will render the collaborative ckEditor (note: this costs a small amount of money per document)
      //
      // requires _id because before the draft is saved, ckEditor loses track of what you were writing when turning collaborate on and off (and, meanwhile, you can't actually link people to a shared draft before it's saved anyhow)
      // TODO: figure out a better solution to this problem.

      return <div
        className={this.getHeightClass()}
        onClick={this.interceptDetailsBlockClick.bind(this)}
      >
        {editorWarning && <WarningBanner message={editorWarning} />}
        {isCollaborative
          ? <CKPostEditor key="ck-collaborate"
              {...editorProps}
              isCollaborative={true}
              accessLevel={this.props.accessLevel}
            />
          : <PostOrCommentEditor key="ck-default" { ...editorProps } />}
      </div>
    }
  }

  setLexicalSubmitDataGetters = (getters: SubmitDataGetters | null) => {
    this._lexicalSubmitDataGetters = getters;
  }

  renderLexicalEditor = (contents: EditorContents) => {
    const { placeholder, commentEditor, documentId, collectionName } = this.props;
    const value = (typeof contents?.value === 'string') ? contents.value : "";
    const PostOrCommentEditor = collectionName === "Comments" ? LexicalCommentEditor : LazyLexicalEditor;

    return <div className={this.getHeightClass()}>
      <PostOrCommentEditor
        data={value}
        placeholder={placeholder}
        onChange={(newValue: string) => {
          this.setContents("lexical", newValue);
        }}
        onReady={() => {
          // Lexical editor is ready
        }}
        onSubmitDataGetters={this.setLexicalSubmitDataGetters}
        commentEditor={commentEditor}
        documentId={documentId}
        collectionName={collectionName}
        fieldName={this.props.fieldName}
        accessLevel={this.props.accessLevel}
        fitToContent={this.props.formProps?.fitToContent}
      />
    </div>
  }

  /**
   * When we click on a .detailsBlockTitle element, we want to toggle whether
   * the corresponding .detailsBlock is open or closed. We do this with our own
   * event handler, rather than a <details> tag (which is used outside the
   * editor), because we need finer control of click targets; we don't want
   * clicking on the text in the title to open/close the block, since you're
   * probably trying to place the cursor, and that's disruptive.
   */
  interceptDetailsBlockClick = (ev: React.MouseEvent<HTMLElement>) => {
    // Get the exact element that was clicked on. We can't use ev.target for
    // this because React gives us the element that the event handler was bound
    // to, but we want a more specific target than that.
    //
    // Normally getting the actual target would be problematic, because it can
    // point to a child of the element of interest such as a text node. But in
    // this case, that's what we want--click events on the text node inside the
    // title should not trigger expand/collapse, but clicks on the background
    // should.
    const target = ev.nativeEvent?.target;
    if (!target) return;

    // HACK: Pointer events don't distinguish between clicking on a ::before
    // pseudo-element and clicking on its parent, but we know the expand-arrow
    // will fill the left edge of the title block, so use `offsetX`.
    if ((target as HTMLElement).classList?.contains("detailsBlockTitle")
      && ev.nativeEvent.offsetX < COLLAPSIBLE_MARKER_GUTTER
    ) {
      const parentElement = (target as HTMLElement).parentElement;
      if (parentElement?.classList.contains("detailsBlock")) {
        if (parentElement.classList.contains("closed")) {
          parentElement.classList.remove("closed");
        } else {
          parentElement.classList.add("closed");
        }
      }
    }
  }

  validateCkEditor = (document: AnyBecauseTodo) => {
    const result = checkEditorValid(document, this.props.currentUser, this.props.commentEditor)
    this.setState({editorWarning: result.message})
  }

  checkMarkdownImgErrs = () => {
    if (this.props.value.type === "markdown") {
      const markdownValue = this.props.value.value;
      // match markdown image tags of the form
      // ![](http://example.com/example.jpg)
      // ![Alt text](http://example.com/example.jpg)
      const httpImageRE = /!\[[^\]]*?\]\(http:/g
      this.setState({
        markdownImgErrs: httpImageRE.test(markdownValue)
      })
    }
  }

  getRows() {
    const {commentStyles} = this.props;
    if (commentStyles) {
      return commentEditorHeightRows;
    }
    return postEditorHeightRows;
  }

  renderPlaintextEditor = (contents: EditorContents) => {
    const {markdownImgErrs} = this.state;
    const {questionStyles, formProps} = this.props;
    const {contentType} = this.getBodyStyles();
    const value = contents.value || "";
    return <div>
      { this.renderPlaceholder(!value, false) }
      <ContentStyles contentType={contentType} className={classNames(
        "mt-0",
        formProps?.commentMinimalistStyle && MINIMALIST_COMMENT_BODY_CLASSES,
      )}>
        <Input
          className={classNames(
            "[font-family:inherit] [font-size:inherit]",
            this.getBodyStyles(),
            questionStyles && "w-[640px] max-md:w-full",
            formProps?.commentMinimalistStyle && MINIMALIST_COMMENT_BODY_CLASSES,
          )}
          value={value}
          onChange={(ev) => {
            this.setContents(contents.type, ev.target.value);
          }}
          multiline={true}
          rows={this.getRows()}
          rowsMax={99999}
          fullWidth={true}
          disableUnderline={true}
        />
      </ContentStyles>
      {markdownImgErrs && contents.type === 'markdown' && <Typography component='aside' variant='body2' className="mx-0 my-6 text-error-main">
        Your Markdown contains at least one link to an image served over an insecure HTTP{' '}
        connection. You should update all links to images so that they are served over a{' '}
        secure HTTPS connection (i.e. the links should start with <em>https://</em>).
      </Typography>}
    </div>
  }

  getBodyStyles = (): {className: string, contentType: "comment"|"answer"|"post"} => {
    const {
      commentStyles,
      answerStyles,
    } = this.props
    if (commentStyles && answerStyles) {
      return {
        className: "max-w-[620px] cursor-text",
        contentType: "answer",
      }
    }
    if (commentStyles) {
      return {
        className: "pointer-events-auto my-0 cursor-text p-0",
        contentType: "comment",
      }
    }
    return {
      className: "cursor-text p-0",
      contentType: "post",
    }
  }

  getHeightClass = () => {
    const {
      _classes: classes,
      commentStyles,
      maxHeight,
      formProps,
    } = this.props;

    if (formProps?.commentMinimalistStyle) {
      return classes.commentMinimalistEditorHeight;
    }

    const fitToContent = !!formProps?.fitToContent;
    return classNames(
      commentStyles && !fitToContent && "EditorFormComponent-commentEditorHeight min-h-[100px] [&_.ck.ck-content]:min-h-[100px]",
      !commentStyles && !fitToContent && "min-h-[400px] [&_.ck-sidebar_.ck-content]:min-h-auto [&_.ck.ck-content]:min-h-[400px]",
      maxHeight && "max-h-[calc(100vh_-_450px)] overflow-y-scroll",
    );
  }

  render() {
    const { loading } = this.state
    const {label} = this.props;
    const {className, contentType} = this.getBodyStyles();

    return <div>
      <ContentStyles className={classNames("relative [&_.spoiler:not(:hover)_*]:bg-panel-spoiler-block!", className)} contentType={contentType}>
        {label &&
          <FormLabel className="mb-1.5 block text-[10px]">{label}</FormLabel>
        }
        {loading
          ? <Loading/>
          : this.renderEditorComponent(this.props.value)
        }
        {this.renderUpdateTypeSelect()}
      </ContentStyles>
      {this.renderCommitMessageInput()}
    </div>
  }
};
