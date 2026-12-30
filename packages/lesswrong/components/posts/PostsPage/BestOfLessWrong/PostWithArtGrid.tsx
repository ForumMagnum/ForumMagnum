import React, { useEffect, useState } from "react";
import { getCloudinaryThumbnail } from '@/components/common/cloudinaryHelpers';
import groupBy from "lodash/groupBy";
import { useImageContext } from "../ImageContext";
import GenerateImagesButton from "@/components/review/GenerateImagesButton";
import { cleanPromptForDisplay, SELECTION_DEFAULT_COORDINATES } from '@/components/review/reviewAdminViews/types';
import classNames from "classnames";
import LWTooltip from "../../../common/LWTooltip";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const SplashArtCoordinatesEditMutation = gql(`
  mutation createSplashArtCoordinatePostWithArtGrid($data: CreateSplashArtCoordinateDataInput!) {
    createSplashArtCoordinate(data: $data) {
      data {
        ...SplashArtCoordinatesEdit
      }
    }
  }
`);

const UpscaleReviewWinnerArtMutation = gql(`
  mutation upscaleReviewWinnerArtPostWithArtGrid($reviewWinnerArtId: String!) {
    upscaleReviewWinnerArt(reviewWinnerArtId: $reviewWinnerArtId) {
      ...ReviewWinnerArtImages
    }
  }
`);

type Post = {_id: string, slug: string, title: string}

export const PostWithArtGrid = ({post, images, defaultExpanded = false, fadeNonUpscaled = false, refetchImages}: {post: Post, images: ReviewWinnerArtImages[], defaultExpanded?: boolean, fadeNonUpscaled?: boolean, refetchImages?: () => void}) => {
  const imagesByPrompt = groupBy(images, (image) => image.splashArtImagePrompt);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { selectedImageInfo, setImageInfo } = useImageContext();

  const [createSplashArtCoordinateMutation] = useMutation(SplashArtCoordinatesEditMutation);
  const [upscaleReviewWinnerArtMutation] = useMutation(UpscaleReviewWinnerArtMutation);
  const [upscalingImageId, setUpscalingImageId] = useState<string | null>(null);

  const handleSaveCoordinates = async (image: ReviewWinnerArtImages) => {
    const { error } = await createSplashArtCoordinateMutation({
      variables: {
        data: {
          reviewWinnerArtId: image._id,
          ...SELECTION_DEFAULT_COORDINATES,
        }
      } });

    if (error) {
      // eslint-disable-next-line no-console
      console.error('Error saving coordinates', error);
    } else {
      setImageInfo(image);
    }
  }

  const handleUpscale = async (e: React.MouseEvent, image: ReviewWinnerArtImages) => {
    e.stopPropagation();
    setUpscalingImageId(image._id);
    try {
      await upscaleReviewWinnerArtMutation({
        variables: { reviewWinnerArtId: image._id },
        onCompleted: () => {
          refetchImages?.();
        },
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error upscaling image', err);
    } finally {
      setUpscalingImageId(null);
    }
  };

  useEffect(() => {
    if (!selectedImageInfo) {
      const newImageInfos = images.filter(image => 
        image.activeSplashArtCoordinates && 
        image.activeSplashArtCoordinates.reviewWinnerArtId === image?._id
      );
      const newImageInfo = newImageInfos.sort((a, b) => {
        const dateA = a.activeSplashArtCoordinates?.createdAt ? new Date(a.activeSplashArtCoordinates.createdAt).getTime() : 0;
        const dateB = b.activeSplashArtCoordinates?.createdAt ? new Date(b.activeSplashArtCoordinates.createdAt).getTime() : 0;
        return dateB - dateA;
      })[0];
      if (newImageInfo) {
        setImageInfo(newImageInfo);
      }
    }
  }, [selectedImageInfo, setImageInfo, images]);

  return <div>
    {!defaultExpanded && <div className="mb-2.5 cursor-pointer text-primary-main hover:opacity-50" onClick={() => setExpanded(!expanded)}>{expanded ? 'Collapse' : `Expand (${images.length})`}</div>}

    {expanded && Object.entries(imagesByPrompt).map(([prompt, promptImages]) => {
      const corePrompt = cleanPromptForDisplay(prompt)
      return <div key={prompt} className="mt-[3px] max-w-full border-t border-grey-alpha/20 pt-2.5">
        <h3>{corePrompt}</h3>
        <div className="ml-2.5">
          <GenerateImagesButton 
            postId={post._id}
            prompt={prompt}
            allowCustomPrompt={false}
            buttonText="Generate More With This Prompt"
          />
          <div className="flex w-full flex-wrap gap-2.5 type-body2" >
            {promptImages.map((image) => {
              const smallUrl = getCloudinaryThumbnail(image.splashArtImageUrl, 400);
              const tooltipImageUrl = image.upscaledImageUrl
                ? getCloudinaryThumbnail(image.upscaledImageUrl, 800)
                : getCloudinaryThumbnail(image.splashArtImageUrl, 800);

              const tooltip = <img src={tooltipImageUrl} className="relative h-fit w-[800px] bg-page-active-area-background shadow-lw-card" />

              const canUpscale = image.midjourneyJobId && !image.upscaledImageUrl;
              const isUpscaling = upscalingImageId === image._id;

              return <LWTooltip key={image._id} title={tooltip} tooltip={false}>
                <div className={classNames(
                  "relative w-[400px] transition-opacity duration-150",
                  fadeNonUpscaled && !image.upscaledImageUrl && "opacity-25",
                )}>
                  <img className={classNames(
                    "block h-[200px] w-full cursor-pointer object-cover",
                    selectedImageInfo?._id === image._id && "border-2 border-grey-900",
                  )} src={smallUrl} onClick={() => handleSaveCoordinates(image)} />
                  <div className="mt-[3px] flex items-center justify-between gap-1.5">
                    <span className="type-body2 text-[10px] text-grey-400">{image._id}</span>
                    <span>
                      {image.upscaledImageUrl && (
                        <span className="rounded-sm bg-primary-main px-1.5 py-px type-body2 text-[11px] font-semibold text-always-white">2x</span>
                      )}
                      {canUpscale && (
                        <button
                          className="cursor-pointer rounded-sm border-none bg-grey-alpha/8 px-2 py-0.5 type-body2 text-[11px] text-primary-main hover:bg-grey-alpha/18"
                          onClick={(e) => handleUpscale(e, image)}
                        >
                          {isUpscaling ? 'Upscaling...' : 'Upscale'}
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              </LWTooltip>
            })} 
          </div>
        </div>
      </div>
    })}
  </div>
}
