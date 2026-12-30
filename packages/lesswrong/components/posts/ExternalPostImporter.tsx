import React, { useState, useEffect, useRef } from 'react';
import { useMutation } from "@apollo/client/react";
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { useCurrentUser } from '../common/withUser';
import CKEditor from '@/lib/vendor/ckeditor5-react/ckeditor';
import { getCkPostEditor, getCkCommentEditor } from '@/lib/wrapCkEditor';
import { ckEditorPluginStyles } from '../editor/ckEditorStyles';
import classNames from 'classnames';
import { useMessages } from '../common/withMessages';
import ContentStyles from "../common/ContentStyles";
import { Typography } from "../common/Typography";
import Loading from "../vulcan-core/Loading";
import { gql } from "@/lib/generated/gql-codegen";
import { REVIEW_YEAR } from '@/lib/reviewUtils';
import { makeEditorConfig } from '../editor/editorConfigs';
import LexicalEditor from '../editor/LexicalEditor';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const PostsListUpdateMutation = gql(`
  mutation updatePostExternalPostImporter($selector: SelectorInput!, $data: UpdatePostDataInput!) {
    updatePost(selector: $selector, data: $data) {
      data {
        ...PostsList
      }
    }
  }
`);

const CommentsListMutation = gql(`
  mutation createCommentExternalPostImporter($data: CreateCommentDataInput!) {
    createComment(data: $data) {
      data {
        ...CommentsList
      }
    }
  }
`);

export type ExternalPostImportData = {
  alreadyExists: boolean;
  post: {
    _id: string;
    slug: string | null;
    title: string | null;
    url: string | null;
    postedAt: string | null;
    createdAt: string | null;
    userId: string | null;
    modifiedAt: string | null;
    draft: boolean | null;
    content: string | null;
    coauthorUserIds: string[] | null;
  };
};

const styles = defineStyles('ExternalPostImporter', (theme: ThemeType) => ({
  editorContainer: {
    marginTop: 12,
    marginBottom: 24,
    '& .ck.ck-editor__editable': {
      minHeight: 100,
    },
    padding: 10,
    backgroundColor: theme.palette.grey[120],
  },
  commentEditorContainer: {
    marginTop: 12,
    '& .ck.ck-editor__editable': {
      minHeight: 100,
    },
    padding: 10,
    backgroundColor: theme.palette.grey[120],
  },
}));

const ImportedPostEditor = ({post, onContentChange, useLexical}: {
  post: ExternalPostImportData['post'];
  onContentChange: (updatedContent: string) => void;
  useLexical: boolean;
}) => {
  const classes = useStyles(styles);
  const ckEditorClasses = useStyles(ckEditorPluginStyles);
  const [editorValue, setEditorValue] = useState<string>(post.content || '');
  const ckEditorRef = useRef<CKEditor<any> | null>(null);
  const editorRef = useRef<any>(null);

  useEffect(() => {
    onContentChange(editorValue);
  }, [editorValue, onContentChange]);

  return (
    <div className={classNames(ckEditorClasses.ckWrapper, classes.editorContainer)}>
      <ContentStyles contentType="post">
        {useLexical ? (
          <LexicalEditor
            data={editorValue}
            placeholder="Edit the imported post..."
            onChange={setEditorValue}
            onReady={() => {}}
            commentEditor={false}
          />
        ) : (
          <CKEditor
            isCollaborative={false}
            editor={getCkPostEditor(false)}
            data={editorValue}
            ref={ckEditorRef}
            config={makeEditorConfig({
              // Other configurations as needed
            })}
            onReady={(editor: any) => {
              editorRef.current = editor;
            }}
            onChange={(_event: any, editor: any) => {
              setEditorValue(editor.getData());
            }}
          />
        )}
      </ContentStyles>
    </div>
  );
};

const CommentEditor = ({onPublish, onCancel, useLexical}: {
  onPublish: (commentContent: string) => void;
  onCancel: () => void;
  useLexical: boolean;
}) => {
  const classes = useStyles(styles);
  const ckEditorClasses = useStyles(ckEditorPluginStyles);
  const [commentValue, setCommentValue] = useState<string>('');
  const ckEditorRef = useRef<CKEditor<any> | null>(null);
  const editorRef = useRef<any>(null);

  const isButtonDisabled = commentValue.trim() === '';

  return (
    <div className={classNames(ckEditorClasses.ckWrapper, classes.commentEditorContainer)}>
      <ContentStyles contentType="comment">
        {useLexical ? (
          <LexicalEditor
            data={commentValue}
            placeholder="Write a review about the imported post..."
            onChange={setCommentValue}
            onReady={() => {}}
            commentEditor
          />
        ) : (
          <CKEditor
            isCollaborative={false}
            editor={getCkCommentEditor()}
            data={commentValue}
            ref={ckEditorRef}
            config={makeEditorConfig({
              root: {
                placeholder: 'Write a review about the imported post...',
              },
            })}
            onReady={(editor: any) => {
              editorRef.current = editor;
            }}
            onChange={(_event: any, editor: any) => {
              setCommentValue(editor.getData());
            }}
          />
        )}
        <div className="mt-2.5 flex justify-end">
          <Button
            className="ml-[5px] text-[16px] text-grey-400 hover:opacity-50"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="ml-[5px] text-[16px] text-lw-tertiary-main hover:opacity-50"
            onClick={() => onPublish(commentValue)}
            disabled={isButtonDisabled}
            title={isButtonDisabled ? 'You must write a review before submitting.' : ''}
          >
            Submit Linkpost 
          </Button>
        </div>
      </ContentStyles>
    </div>
  );
};

const ExternalPostImporter = () => {
  const [value, setValue] = useState('');
  const [post, setPost] = useState<ExternalPostImportData['post'] | null>(null);
  const [postContent, setPostContent] = useState<string>('');
  const [published, setPublished] = useState<boolean>(false);
  const [alreadyExists, setAlreadyExists] = useState<boolean>(false);
  const [publishingPost, setPublishingPost] = useState<boolean>(false);
  const { flash } = useMessages();

  const currentUser = useCurrentUser();
  const editorType = 'lexical' as const;

  const [importUrlAsDraftPost, { data, loading, error }] = useMutation(gql(`
    mutation importUrlAsDraftPost($url: String!) {
      importUrlAsDraftPost(url: $url) {
        alreadyExists
        post {
          _id
          slug
          title
          content
          url
          postedAt
          createdAt
          modifiedAt
          userId
          draft
          coauthorUserIds
        }
      }
    }
  `));

  // postedAt, createdAt, modifiedAt, userId, draft, coauthorStatuses

  const [create] = useMutation(CommentsListMutation);

  const [updatePost] = useMutation(PostsListUpdateMutation);

  useEffect(() => {
    if (data && data.importUrlAsDraftPost && data.importUrlAsDraftPost.post) {
      const importedPost = data.importUrlAsDraftPost.post;
      setPost(importedPost);
      setPostContent(importedPost.content ?? '');
      setAlreadyExists(!!data.importUrlAsDraftPost.alreadyExists);
    }
    if (error) {
      flash(error.message);
    }
  }, [data, error, flash]);

  const handlePublish = async (commentContent: string) => {
    if (!post || !currentUser) return;

    try {
      setPublishingPost(true);
      // Create the comment
      const commentData = {
        postId: post._id,
        reviewingForReview: REVIEW_YEAR.toString(),
        contents: {
          originalContents: {
            data: commentContent,
            type: editorType,
          },
        },
      };

      await create({ variables: { data: commentData } });

      // Update and publish the post using useUpdate
      await updatePost({
        variables: {
          selector: { _id: post._id },
          data: {
            contents: {
              originalContents: {
                data: postContent,
                type: editorType,
              },
            },
            draft: false,
            // Keeps publishing from resetting the postedAt that the server set when importing
            wasEverUndrafted: true,
          }
        }
      });

      setPublished(true);
      setValue('');
      window.scrollTo(0, 0);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error publishing post and submitting review: ', error);
      flash(error instanceof Error ? error.message : 'Error publishing post and submitting review');
    } finally {
      setPublishingPost(false);
    }
  };

  const importLinkpostKeyPress = async (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      await importUrlAsDraftPost({ variables: { url: value } });
    }
  };

  const handleImportDifferentPost = () => {
    setPost(null);
    setPostContent('');
    setValue('');
    setPublished(false);
    // Reset any errors if necessary
  };

  /*
    Component can be in one of three states:
    1. Awaiting new link
    2. Displaying imported content for review
    3. Displaying success message

    Implemented desired behavior per the comment.
  */

  return (
    <div className="flex w-full flex-col rounded-sm px-4 py-3">
      {/* State 3: Display success message beneath input form */}
      {published && post && (
        <ContentStyles contentType="comment" className="mb-8 text-[1.6rem]">
          Your linkpost and review have been published.{' '}
            <a href={`/posts/${post._id}/${post.slug}`}>Click here to see them live.</a>
        </ContentStyles>
      )}

      {alreadyExists && post && (
        <ContentStyles contentType="comment" className="mb-8 text-[1.6rem]">
          This post has already been nominated. <a href={`/posts/${post._id}/${post.slug}`}>Click here to see it live.</a>
        </ContentStyles>
      )}

      {/* State 1 and State 3: Display message and input form */}
      {(!post || published || (post && alreadyExists)) && (
        <>
          <Typography variant="body2">
            {`${published ? 'Or nominate another' : 'Nominate a'} post from offsite that you think is relevant to the community's intellectual progress.`}
          </Typography>
          <div className="mt-[1em] flex gap-2">
            <input
              className="grow rounded-sm bg-grey-100 px-2 py-3 font-medium shadow-[0_0_10px_var(--lw-color-inverse-grey-alpha),0_0_0_10px_var(--lw-color-inverse-grey-alpha)] hover:bg-grey-200 focus:bg-grey-200"
              type="url"
              placeholder="Post URL"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
              }}
              onKeyDown={importLinkpostKeyPress}
            />
            <Button
              onClick={() => importUrlAsDraftPost({ variables: { url: value } })}
              className="w-[120px]"
            >
              {loading ? <Loading className="-mt-2" /> : <>Import Post</>}
            </Button>
          </div>
          {error && <div className="text-center leading-[18px] text-error-main">{error.message}</div>}
        </>
      )}


      {/* State 2: Display imported content and editor, hide message and form */}
      {!alreadyExists && post && !published && (
        <div className="flex flex-col p-4">
          <Typography variant="body2" className="italic">
            Importing post from <a href={post.url ?? ''} target="_blank" rel="noopener noreferrer">{post.url ?? 'error: unknown'}</a>
            <br />
            You can edit the linkpost here:
          </Typography>
          <div className="mt-5 font-serif text-[2.5em] font-medium">{post.title}</div>
          <ImportedPostEditor
            post={post}
            onContentChange={setPostContent}
            useLexical={editorType === 'lexical'}
          />
          <Typography variant="body2">
            To nominate a linkpost for the Annual Review, you must write your own review it.<br />
            Please explain why you think this post or paper is significant to LessWrong's intellectual progress.
          </Typography>
          <CommentEditor
            onPublish={handlePublish}
            onCancel={handleImportDifferentPost}
            useLexical={editorType === 'lexical'}
          />
          {publishingPost && <Loading />}
        </div>
      )}
    </div>
  );
};

export default ExternalPostImporter;


