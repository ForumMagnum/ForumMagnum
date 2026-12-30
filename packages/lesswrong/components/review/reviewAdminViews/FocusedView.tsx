import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { PostWithArtGrid } from '@/components/posts/PostsPage/BestOfLessWrong/PostWithArtGrid';
import { getCloudinaryThumbnail } from '@/components/common/cloudinaryHelpers';
import { ImageProvider } from '@/components/posts/PostsPage/ImageContext';
import GenerateImagesButton from '../GenerateImagesButton';
import classNames from 'classnames';
import groupBy from 'lodash/groupBy';
import {
  type AdminViewProps,
  type PostProcessingStatus,
  type ReviewPostWithStatus,
  STATUS_LABELS,
  STATUS_COLORS,
} from './types';
import { CoordinateEditingView } from './CoordinateEditor';

const NAV_BUTTON_CLASSES = "cursor-pointer rounded-sm border border-grey-alpha/10 bg-transparent px-3 py-1 text-[12px] hover:bg-grey-alpha/5 disabled:cursor-default disabled:opacity-30";
const MODE_TOGGLE_CLASSES = "cursor-pointer rounded-sm border border-grey-alpha/10 px-2.5 py-[3px] text-[11px] hover:bg-grey-alpha/5";

const ALL_STATUSES: PostProcessingStatus[] = ['needs-selection', 'needs-upscale', 'needs-coordinates', 'review'];

function getFirstDisplayedImageId(images: ReviewWinnerArtImages[]): string | null {
  if (images.length === 0) return null;
  const byPrompt = groupBy(images, img => img.splashArtImagePrompt);
  const firstPrompt = Object.keys(byPrompt)[0];
  if (!firstPrompt) return null;
  return byPrompt[firstPrompt]?.[0]?._id ?? null;
}

/** Returns true if the active image is NOT the first image of the first prompt group shown in UI. */
function hasDeliberateSelection(item: ReviewPostWithStatus): boolean {
  if (!item.activeImage) return false;
  const firstDisplayedImageId = getFirstDisplayedImageId(item.images);
  if (!firstDisplayedImageId) return false;
  return item.activeImage._id !== firstDisplayedImageId;
}

/** Returns the most recent createdAt timestamp across all images for a post. */
function getMostRecentArtTimestamp(item: ReviewPostWithStatus): number {
  if (item.images.length === 0) return 0;
  return Math.max(...item.images.map(img => new Date(img.createdAt).getTime()));
}

type EditMode = 'coordinates' | 'images';

export function FocusedView({posts, refetchImages}: AdminViewProps) {
  const [selectedPostId, setSelectedPostId] = useState<string | null>(posts[0]?.post._id ?? null);
  const [statusFilter, setStatusFilter] = useState<PostProcessingStatus | 'all'>('needs-upscale');
  const [editMode, setEditMode] = useState<EditMode>(statusFilter === 'needs-coordinates' ? 'coordinates' : 'images');

  const filteredPosts = useMemo(() => {
    const filtered = statusFilter === 'all'
      ? posts
      : posts.filter(p => p.status === statusFilter);

    // For "needs-upscale", sort posts where the user has deliberately selected
    // a non-default image (i.e. not the first image of the first prompt) to the top
    if (statusFilter === 'needs-upscale') {
      return [...filtered].sort((a, b) => {
        const aDeliberate = hasDeliberateSelection(a);
        const bDeliberate = hasDeliberateSelection(b);
        if (aDeliberate && !bDeliberate) return -1;
        if (!aDeliberate && bDeliberate) return 1;
        return getMostRecentArtTimestamp(b) - getMostRecentArtTimestamp(a);
      });
    }

    return filtered;
  }, [posts, statusFilter]);

  const selectedPost = filteredPosts.find(p => p.post._id === selectedPostId) ?? filteredPosts[0] ?? null;
  const currentIndex = selectedPost ? filteredPosts.indexOf(selectedPost) : -1;

  useEffect(() => {
    if (!selectedPost && filteredPosts.length > 0) {
      setSelectedPostId(filteredPosts[0].post._id);
    }
  }, [selectedPost, filteredPosts]);

  const goNext = useCallback(() => {
    if (currentIndex < filteredPosts.length - 1) {
      setSelectedPostId(filteredPosts[currentIndex + 1].post._id);
    }
  }, [currentIndex, filteredPosts]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setSelectedPostId(filteredPosts[currentIndex - 1].post._id);
    }
  }, [currentIndex, filteredPosts]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      }
      if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  return <div className="flex min-h-[600px] gap-4">
    <div className="sticky top-20 max-h-[calc(100vh_-_160px)] w-[260px] min-w-[260px] overflow-y-auto border-r border-grey-alpha/10">
      <div className="mb-1 border-b border-grey-alpha/10 px-2 pt-1 pb-2">
        <select
          className="w-full rounded-sm border border-grey-alpha/10 bg-transparent px-1 py-0.5 type-body2 text-[12px]"
          value={statusFilter}
          onChange={e => {
            const newFilter = e.target.value as PostProcessingStatus | 'all';
            setStatusFilter(newFilter);
            setEditMode(newFilter === 'needs-coordinates' ? 'coordinates' : 'images');
          }}
        >
          <option value="all">All ({posts.length})</option>
          {ALL_STATUSES.map(s => {
            const count = posts.filter(p => p.status === s).length;
            if (count === 0) return null;
            return <option key={s} value={s}>{STATUS_LABELS[s]} ({count})</option>;
          })}
        </select>
      </div>
      {filteredPosts.map(item => {
        const thumbUrl = item.activeImage
          ? getCloudinaryThumbnail(item.activeImage.splashArtImageUrl, 60)
          : item.images[0]
            ? getCloudinaryThumbnail(item.images[0].splashArtImageUrl, 60)
            : null;
        return <div
          key={item.post._id}
          className={classNames(
            "flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1.5 hover:bg-grey-alpha/5",
            selectedPost?.post._id === item.post._id && "bg-grey-alpha/10 font-semibold",
          )}
          onClick={() => setSelectedPostId(item.post._id)}
        >
          <span className="size-2 min-w-2 rounded-full" style={{backgroundColor: STATUS_COLORS[item.status]}} />
          <span className="flex-1 truncate type-body2 text-[12px]">{item.post.title}</span>
          <span className="min-w-4 text-right type-body2 text-[10px] text-grey-500">{item.images.length}</span>
          {thumbUrl && <img className="h-3.5 w-7 rounded-[2px] object-cover" src={thumbUrl} />}
        </div>;
      })}
    </div>
    <div className="min-w-0 flex-1">
      {selectedPost ? <>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="m-0 type-body2 text-[18px] font-semibold">
              <Link to={postGetPageUrl(selectedPost.post)} target="_blank">
                {selectedPost.post.title}
              </Link>
            </h2>
            <span
              className="rounded-[10px] px-2 py-0.5 type-body2 text-[11px] font-medium text-always-white"
              style={{backgroundColor: STATUS_COLORS[selectedPost.status]}}
            >
              {STATUS_LABELS[selectedPost.status]}
            </span>
            {' '}
            <span style={{fontSize: 12, color: '#888'}}>{selectedPost.images.length} images</span>
          </div>
          <div className="flex gap-1">
            {selectedPost.activeImage && <>
              <button
                className={classNames(
                  MODE_TOGGLE_CLASSES,
                  "type-body2",
                  editMode === 'images' ? "bg-grey-alpha/12 font-semibold" : "bg-transparent",
                )}
                onClick={() => setEditMode('images')}
              >
                Images
              </button>
              <button
                className={classNames(
                  MODE_TOGGLE_CLASSES,
                  "type-body2",
                  editMode === 'coordinates' ? "bg-grey-alpha/12 font-semibold" : "bg-transparent",
                )}
                onClick={() => setEditMode('coordinates')}
              >
                Coordinates
              </button>
            </>}
            <button className={classNames(NAV_BUTTON_CLASSES, "type-body2")} onClick={goPrev} disabled={currentIndex <= 0}>
              Prev (k)
            </button>
            <span style={{fontSize: 12, alignSelf: 'center'}}>
              {currentIndex + 1}/{filteredPosts.length}
            </span>
            <button className={classNames(NAV_BUTTON_CLASSES, "type-body2")} onClick={goNext} disabled={currentIndex >= filteredPosts.length - 1}>
              Next (j)
            </button>
          </div>
        </div>
        {editMode === 'images' ? (
          <ImageProvider key={selectedPost.post._id}>
            <GenerateImagesButton
              postId={selectedPost.post._id}
              allowCustomPrompt={true}
              buttonText="Generate More Images"
              onComplete={refetchImages}
            />
            <PostWithArtGrid
              post={selectedPost.post}
              images={selectedPost.images}
              defaultExpanded={true}
              fadeNonUpscaled={statusFilter === 'needs-coordinates'}
              refetchImages={refetchImages}
            />
          </ImageProvider>
        ) : selectedPost.activeImage ? (
          <CoordinateEditingView
            key={selectedPost.activeImage._id}
            image={selectedPost.activeImage}
            post={selectedPost.post}
            onSaved={refetchImages}
          />
        ) : null}
      </> : <div className="p-10 text-center type-body2 text-grey-500">
        No posts match the current filter.
      </div>}
    </div>
  </div>;
}
