'use client';

import React, { useState, useCallback } from 'react';
import LWDialog from './LWDialog';
import { DialogContent } from '../widgets/DialogContent';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ContentStyles from './ContentStyles';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import LazyLexicalEditor from '@/components/editor/LazyLexicalEditor';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import PostsTooltip from '../posts/PostsPreviewTooltip/PostsTooltip';
import { MARKETPLACE_POST_ID } from '@/lib/collections/homePageDesigns/constants';
import { useNavigate } from '@/lib/routeUtil';
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const publishHomePageDesignMutation = gql(`
  mutation PublishHomePageDesign($input: PublishHomePageDesignInput!) {
    publishHomePageDesign(input: $input) {
      data {
        _id
        publicId
        commentId
      }
    }
  }
`);

const PublishDesignDialog = ({ publicId, onClose }: {
  publicId: string;
  onClose: () => void;
}) => {
  const navigate = useNavigate();
  const [title, setTitle] = useState<string>('');
  const [descriptionHtml, setDescriptionHtml] = useState<string>('');
  const [publish, { loading }] = useMutation(publishHomePageDesignMutation);

  const handlePublish = useCallback(async () => {
    if (!title.trim() || !descriptionHtml.trim()) return;
    const result = await publish({
      variables: {
        input: { publicId, title, descriptionHtml },
      },
    });
    const commentId = result.data?.publishHomePageDesign?.data?.commentId;
    onClose();
    if (commentId) {
      navigate(`/posts/${MARKETPLACE_POST_ID}?commentId=${commentId}`);
    }
  }, [title, descriptionHtml, publicId, publish, onClose, navigate]);

  const marketplaceUrl = `/posts/${MARKETPLACE_POST_ID}`;

  return (
    <LWDialog open={true} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogContent>
        <div>
          <div className="mb-3 text-[18px] font-semibold">Publish to Marketplace</div>
          <div className="mb-4 text-[14px] leading-[1.5] text-grey-700 [&_a]:text-primary-main">
            This will post a comment with a link to your design in
            the <PostsTooltip postId={MARKETPLACE_POST_ID}><a href={marketplaceUrl} target="_blank" rel="noopener noreferrer">home page marketplace</a></PostsTooltip>.
            Your comment will appear immediately, but your design will go through
            a brief automated review (usually under a minute). If the review flags
            an issue, your comment will be removed and you'll receive a message
            letting you know.
          </div>
          <TextField
            className="mb-3 box-border w-full rounded-[4px] border border-grey-alpha/20 bg-panel-default px-3 py-2 font-sans text-[14px] text-normal outline-none focus:border-primary-main"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title for your design"
            InputProps={{
              disableUnderline: true,
            }}
          />
          <div className="mb-4 min-h-[120px] rounded-[4px] border border-grey-alpha/20 p-2">
            <ContentStyles contentType='comment'>
              <LazyLexicalEditor
                data=""
                placeholder="Describe your design..."
                onChange={setDescriptionHtml}
                commentEditor
              />
            </ContentStyles>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button onClick={onClose}>
              Cancel
            </Button>
            <Button
              className={safeForDarkMode("bg-primary-main text-always-white hover:bg-[#4e8a54] disabled:opacity-50")}
              onClick={handlePublish}
              disabled={!title.trim() || !descriptionHtml.trim() || loading}
              variant="contained"
            >
              {loading ? 'Publishing...' : 'Publish'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </LWDialog>
  );
};

export default PublishDesignDialog;
