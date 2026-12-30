import React, { useState } from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import classNames from 'classnames';
import { makeCloudinaryImageUrl } from '../common/cloudinaryHelpers';
import { ImageType, useImageUpload } from '../hooks/useImageUpload';
import { formPreviewSizeByImageType } from './ImageUpload';
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const BUTTON_CLASSES = classNames(
  "ImageUpload2-button m-[5px] py-2.5 text-[14px] normal-case",
  safeForDarkMode("bg-[rgba(0,0,0,0.6)] hover:bg-[rgba(0,0,0,0.8)]"),
  // text is always against a dark background, even in dark mode
  "text-always-white",
);

/**
 * An image upload control shown on the image itself: the current image (or
 * `placeholderUrl`) as the background of a box in the image type's preview
 * shape, with the upload and remove buttons centred on it. With
 * `fillContainer`, the box fills its container instead of taking the preview
 * shape, for when the container already has the image's shape (e.g. the
 * image area of a card).
 */

const ImageUpload2 = ({name, value, updateValue, clearField, label, croppingAspectRatio, placeholderUrl, fillContainer=false}: {
  name: string,
  value: string | null | undefined,
  updateValue: (value: string) => void,
  clearField: Function,
  label: string,
  croppingAspectRatio?: number,
  placeholderUrl?: string,
  fillContainer?: boolean,
}) => {
  const {uploadImage} = useImageUpload({
    imageType: name as ImageType,
    onUploadSuccess: (publicImageId: string) => {
      setImageId(publicImageId);
      updateValue(publicImageId);
    },
    onUploadError: (error: Error) => {
      // eslint-disable-next-line no-console
      console.error("Image Upload failed:", error);
    },
    croppingAspectRatio,
  });

  const removeImg = () => {
    clearField()
    setImageId(null)
  }

  const [imageId, setImageId] = useState(value)
  
  const formPreviewSize = formPreviewSizeByImageType[name as keyof typeof formPreviewSizeByImageType]
  if (!formPreviewSize) throw new Error("Unsupported image upload type")
    
  const imageStyle: React.CSSProperties = fillContainer ? {} : {
    aspectRatio: formPreviewSize.width === 'auto' ? '1.91' : `${formPreviewSize.width} / ${formPreviewSize.height}`
  }

  const imageUrl = imageId ? makeCloudinaryImageUrl(imageId, {
    c: "fill",
    dpr: "auto",
    q: "auto",
    f: "auto",
    g: "auto:faces"
  }) : placeholderUrl
  
  if (imageUrl) {
    imageStyle.backgroundImage = `url(${imageUrl})`
  }

  return (
    <div className={classNames("[&_img]:mb-2 [&_img]:block", fillContainer && "h-full")}>
      <div
        className={classNames(
          "ImageUpload2-imageBackground flex bg-cover bg-center",
          // fallback to plain background if no image is given
          "bg-grey-25",
          fillContainer && "h-full",
        )}
        style={imageStyle}
      >
        <div className="m-auto">
          <Button
            onClick={uploadImage}
            className={classNames(BUTTON_CLASSES, "image-upload-button")}
          >
            {imageId ? `Change` : label }
          </Button>
          {imageId &&
            <Button className={BUTTON_CLASSES} title="Remove" onClick={removeImg}>
              Remove
            </Button>
          }
        </div>
      </div>
    </div>
  );
};

export default ImageUpload2;

