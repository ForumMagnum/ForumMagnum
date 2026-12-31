import React, { RefObject, useState } from 'react';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
import SplashImageEditingOptions from "./SplashImageEditingOptions";
import ImageCropPreview from "./ImageCropPreview";
import LWDialog from "../../../common/LWDialog";

const CHANGE_IMAGE_BOX_CLASSES = "flex cursor-pointer items-center justify-center rounded-[4px] bg-panel-review-gold p-2 text-always-white";

const SplashImageEditing = ({ imgRef, imageFlipped, setImageFlipped, post }: { imgRef: RefObject<HTMLImageElement|null>, imageFlipped: boolean, setImageFlipped: (imageFlipped: boolean) => void, post: PostsWithNavigation|PostsWithNavigationAndRevision}) => {
  const [optionsOpen, setOptionsOpen] = useState(false);

  const [flipMutation] = useMutation(gql(`
    mutation flipSplashArtImage($reviewWinnerArtId: String!) {
      flipSplashArtImage(reviewWinnerArtId: $reviewWinnerArtId)
    }
  `)); 

  const toggleImageFlip = async () => {
    if (!post.reviewWinner?.reviewWinnerArt?._id) {
      return;
    }
    
    setImageFlipped(!imageFlipped);
    await flipMutation({ variables: { reviewWinnerArtId: post.reviewWinner.reviewWinnerArt._id } }); 
  }

  return <div className="absolute top-[200px] right-[25px] z-2 flex flex-col gap-2 px-2 pb-2 opacity-0 hover:opacity-100 max-lg:hidden">
    <div className={CHANGE_IMAGE_BOX_CLASSES} onClick={toggleImageFlip}>Flip image</div>
    <ImageCropPreview imgRef={imgRef} flipped={imageFlipped} />
    <div className={CHANGE_IMAGE_BOX_CLASSES} onClick={() => setOptionsOpen(true)}>Change image</div>
    <LWDialog
      open={optionsOpen}
      onClose={() => setOptionsOpen(false)}
      maxWidth={false}
      paperClassName="w-[calc(100vw_-_80px)]"
    >
      <SplashImageEditingOptions post={post}/>
    </LWDialog>
  </div>
}

export default SplashImageEditing;
