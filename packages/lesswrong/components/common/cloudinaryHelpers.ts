import { cloudinaryCloudName } from '@/lib/instanceSettings';

// see their documentation: https://cloudinary.com/documentation/transformation_reference
export type CloudinaryPropsType = {
  dpr?: string, // device pixel ratio
  ar?: string,  // aspect ratio
  w?: string,   // width
  h?: string,   // height
  c?: string,   // crop
  g?: string,   // gravity
  q?: string    // quality
  f?: string    // format
}

function cloudinaryPropsToStr(props: Record<string, string>) {
  let sb: string[] = [];
  for(let k in props)
    sb.push(`${k}_${props[k]}`);
  return sb.join(",");
}

export function makeCloudinaryImageUrl(publicId: string, cloudinaryProps: CloudinaryPropsType) {
  return `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_crop,g_custom/${cloudinaryPropsToStr(cloudinaryProps)}/${publicId}`;
}

export function makeCloudinaryFetchUrl(remoteUrl: string, cloudinaryProps: CloudinaryPropsType) {
  return `https://res.cloudinary.com/${cloudinaryCloudName}/image/fetch/${cloudinaryPropsToStr(cloudinaryProps)}/${encodeURIComponent(remoteUrl)}`;
}

export const getCloudinaryThumbnail = (url: string, width = 300): string => {
  // Check if it's a Cloudinary URL
  if (!url.includes('cloudinary.com')) return url;
  
  // Split the URL at 'upload'
  const parts = url.split('/upload/');
  if (parts.length !== 2) return url;

  // Combine with width transformation
  return `${parts[0]}/upload/w_${width}/${parts[1]}`;
}

const originalUploadPattern = new RegExp(`^(https://res\\.cloudinary\\.com/${cloudinaryCloudName}/image/upload/)(v\\d+/.+)$`);

/**
 * Images uploaded in the editor are linked to by the URL of the original file,
 * which for a screenshot is a large PNG. This returns the URL of a compressed
 * version, in the best format that the browser supports. It has the same size,
 * except that it's scaled down if it's larger than 4096x16000: Cloudinary returns
 * an error instead of converting an image with too many pixels, and WebP can't be
 * taller than 16383. SVGs are left alone, because f_auto converts them to bitmaps.
 */
export function getCompressedImageUrl(url: string): string {
  if (/\.svg([?#]|$)/i.test(url)) return url;
  return url.replace(originalUploadPattern, '$1c_limit,f_auto,h_16000,q_auto,w_4096/$2');
}
