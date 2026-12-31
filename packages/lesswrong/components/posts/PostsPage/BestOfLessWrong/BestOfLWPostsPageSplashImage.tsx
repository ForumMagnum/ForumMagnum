import React, { useState, useRef, useEffect } from 'react';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import { useCurrentUser } from '@/components/common/withUser';
import { useImageContext } from '../ImageContext';
import dynamic from 'next/dynamic';

const SplashImageEditing = dynamic(() => import('./SplashImageEditing'), { ssr: false });

export const BestOfLWPostsPageSplashImage = ({post}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision
}) => {
  const { selectedImageInfo, setImageInfo } = useImageContext();

  const url = (
    selectedImageInfo?.upscaledImageUrl
    || post.reviewWinner?.reviewWinnerArt?.upscaledImageUrl
    || selectedImageInfo?.splashArtImageUrl
    || post.reviewWinner?.reviewWinnerArt?.splashArtImageUrl
  );
  const [backgroundImage, setBackgroundImage] = useState(url);

  const [imageFlipped, setImageFlipped] = useState(false);
  const [opacity, setOpacity] = useState(1);
  
  const currentUser = useCurrentUser();
  
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (post.reviewWinner?.reviewWinnerArt) {
      setImageInfo(post.reviewWinner?.reviewWinnerArt);
    }
  }, [post.reviewWinner?.reviewWinnerArt, setImageInfo]);

  useEffect(() => {
    const newBackgroundImage = (
      selectedImageInfo?.upscaledImageUrl
      || post.reviewWinner?.reviewWinnerArt?.upscaledImageUrl
      || selectedImageInfo?.splashArtImageUrl
      || post.reviewWinner?.reviewWinnerArt?.splashArtImageUrl
    );

    if (newBackgroundImage) {
      const updatedUrl = newBackgroundImage.replace('upload/', imageFlipped ? 'upload/a_hflip/' : 'upload/');
      setBackgroundImage(updatedUrl);
    }
  }, [post, selectedImageInfo, imageFlipped]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      // Start fading at 100px scroll, complete fade by 400px
      const newOpacity = Math.max(0, 1 - ((scrollPosition - 100) / 400));
      setOpacity(newOpacity);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return <div className="relative">
      <div className="fixed -top-[100px] -right-[200px] w-[calc(100vw_+_400px)] max-md:-top-[220px] max-md:right-0" style={{opacity}}>
        <img ref={imgRef} src={backgroundImage} className="absolute top-0 right-0 h-screen w-screen object-cover object-right max-md:w-[200vw] max-md:object-center" alt="Background Image" />
        <div className="pointer-events-none absolute inset-y-0 right-0 left-auto h-screen w-screen bg-[linear-gradient(180deg,var(--lw-background-color-panel-default)_0px,var(--lw-background-color-panel-translucent)_165px,transparent_45%,var(--lw-background-color-panel-default)_87%)] max-md:w-[calc(100vw_+_200px)] max-md:bg-[linear-gradient(180deg,var(--lw-background-color-panel-default)_0px,var(--lw-background-color-panel-translucent)_300px,transparent_45%,var(--lw-background-color-panel-default)_87%)]" />
        <div className="pointer-events-none absolute top-0 right-0 h-screen w-screen bg-[linear-gradient(-90deg,transparent_48%,var(--lw-background-color-panel-default)_95%)] max-md:hidden" />
        <div className="pointer-events-none absolute top-0 right-0 h-screen w-screen bg-[linear-gradient(225deg,transparent_48%,var(--lw-background-color-panel-default)_95%)] max-md:hidden" />
    </div>
      {userIsAdminOrMod(currentUser) && <SplashImageEditing imgRef={imgRef} imageFlipped={imageFlipped} setImageFlipped={setImageFlipped} post={post} />}
    </div>
}
