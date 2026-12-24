import React, { useState, useRef, useEffect } from 'react';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import { useCurrentUser } from '@/components/common/withUser';
import { useImageContext } from '../ImageContext';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import dynamic from 'next/dynamic';

const SplashImageEditing = dynamic(() => import('./SplashImageEditing'), { ssr: false });

const styles = defineStyles("BestOfLWPostsPageSplashImage", (theme: ThemeType) => ({
  root: {
    position: 'relative',
  },
  backgroundImageWrapper: {
    position: 'fixed',
    width: 'calc(100vw + 400px)',
    top: -100,
    right: -200,
    [breakpoints.down('sm')]: {
      top: -220,
      right: 0,
    },
  },
  backgroundImage: {
    position: 'absolute',
    objectFit: 'cover',
    objectPosition: 'right',
    top: 0,
    right: 0,
    height: "100vh",
    width: "100vw",
    [breakpoints.down('sm')]: {
      objectPosition: 'center',
      width: '200vw',
    },
  },
  overlayY: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100vw',
    height: '100vh',
    background: `linear-gradient(180deg, ${theme.palette.panelBackground.default} 0px, ${theme.palette.panelBackground.translucent} 165px,  transparent 45%, ${theme.palette.panelBackground.default} 87%)`,
    pointerEvents: 'none',
    bottom: 0,
    left: 'auto',
    [breakpoints.up('lg')]: {
      width: '100vw',
    },
    [breakpoints.down('sm')]: {
      width: 'calc(100vw + 200px)',
      background: `linear-gradient(180deg, ${theme.palette.panelBackground.default} 0px, ${theme.palette.panelBackground.translucent} 300px,  transparent 45%, ${theme.palette.panelBackground.default} 87%)`,
    },
  },
  overlayX: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100vw',
    height: '100vh',
    background: `linear-gradient(-90deg, transparent 48%, ${theme.palette.panelBackground.default} 95%)`,
    pointerEvents: 'none',
    [breakpoints.down('sm')]: {
      display: 'none',
    }
  },
  overlayDiag: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100vw',
    height: '100vh',
    background: `linear-gradient(225deg, transparent 48%, ${theme.palette.panelBackground.default} 95%)`,
    pointerEvents: 'none', 
    [breakpoints.down('sm')]: {
      display: 'none',
    }
  },
}));

export const BestOfLWPostsPageSplashImage = ({post}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision
}) => {
  const classes = useStyles(styles);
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

  return <div className={classes.root}>
      <div className={classes.backgroundImageWrapper} style={{opacity}}>
        <img ref={imgRef} src={backgroundImage} className={classes.backgroundImage} alt="Background Image" /> 
        <div className={classes.overlayY} />
        <div className={classes.overlayX} />
        <div className={classes.overlayDiag} />
    </div>
      {userIsAdminOrMod(currentUser) && <SplashImageEditing imgRef={imgRef} imageFlipped={imageFlipped} setImageFlipped={setImageFlipped} post={post} />}
    </div>
}
