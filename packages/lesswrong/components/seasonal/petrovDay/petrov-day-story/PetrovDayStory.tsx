"use client";
import CloudinaryImage2 from '@/components/common/CloudinaryImage2';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import React, { useEffect, useState } from 'react';
import { petrovDaySections } from './petrovDaySectionsFinal';
import ContentStyles from '@/components/common/ContentStyles';
import classNames from 'classnames';
import { getOffsetChainTop } from '@/lib/utils/domUtil';
import ForumIcon from '@/components/common/ForumIcon';
import LWTooltip from '@/components/common/LWTooltip';
import { PetrovStoryVariant } from './PetrovStoryComponents';

// allowNonThemeColors

const CANDLES_CLASSES = "pointer-events-none fixed bottom-0 left-[120px] z-12 h-auto max-h-[400px] w-[500px] object-cover object-bottom mix-blend-screen transition-opacity duration-3000 max-lg:left-0 max-lg:z-100 max-sm:w-full";

const ScrollVisibility = ({anchor, start, stop, scroll, children}: {
  anchor: string,
  start: number,
  stop: number,
  scroll: number,
  children: (visible: boolean) => React.ReactNode
}) => {
  const [anchorPos, setAnchorPos] = useState<{top: number, bottom: number}|null>(null);

  useEffect(() => {
    const anchorEl = document.getElementById(anchor);
    if (anchorEl) {
      const top = getOffsetChainTop(anchorEl);
      const bottom = top + anchorEl.clientHeight;
      setAnchorPos({top, bottom});
    } else {
      // eslint-disable-next-line no-console
      console.log(`Element with ID ${anchor} not found`);
    }
  }, [anchor]);

  const isVisible = (!!anchorPos
    && anchorPos.bottom > anchorPos.top
    && scroll > anchorPos.top + start
    && scroll < anchorPos.bottom + stop
  );

  return <>
    {children(isVisible)}
  </>
}

const BackgroundImage = ({isVisible, src, className, maxOpacity=1, inDuration=4, outDuration=0.5}: {
  isVisible: boolean,
  src: string,
  className?: string,
  maxOpacity?: number,
  inDuration?: number,
  outDuration?: number
}) => {
  return <img src={src} className={className}
    loading="lazy"
    style={{
      pointerEvents: 'none',
      opacity: isVisible ? maxOpacity : 0,
      transition: isVisible ? `opacity ${inDuration}s` : `opacity ${outDuration}s`,
    }}
  />
}

const BackgroundVideo = ({isVisible, src, className, maxOpacity=1, inDuration=4, outDuration=0.5, autoPlay=false}: {
  isVisible: boolean,
  src: string,
  className: string,
  maxOpacity?: number,
  inDuration?: number,
  outDuration?: number,
  autoPlay: boolean
}) => {
  return <video autoPlay loop playsInline muted className={className}
    style={{ opacity: isVisible ? maxOpacity : 0, transition: isVisible ? `opacity ${inDuration}s` : `opacity ${outDuration}s` }}
  >
    <source src={src} type="video/mp4" />
  </video>
}

export const PetrovDayPage = () => {
  return <PetrovDayStory variant="page"/>
}

export default function PetrovDayStory({variant}: {
  variant: "sidebar"|"page"
}) {
  // Track whether the overall page has been scrolled, and whether the story container itself has been scrolled
  const [pageScrolled, setPageScrolled] = React.useState(false);
  const [storyScrolled, setStoryScrolled] = React.useState(false);
  const [storyScrollPosition, setStoryScrollPosition] = useState(0);
  const loadImages = storyScrolled;

  // Ref to the story container so we can programmatically scroll it (sidebar variant)
  const storyContainerRef = React.useRef<HTMLDivElement>(null);

  // Smoothly scroll to the top when the arrow-up icon is clicked
  const handleScrollToTop = () => {
    if (variant === "page") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      storyContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Disable page scrolling when the Petrov Day story itself is being scrolled
  React.useEffect(() => {
    if (storyScrolled && variant === "sidebar") {
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'contain';
    } else {
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
    };
  }, [storyScrolled, variant]);

  // Handle top-level window scroll for fading out the entire story
  React.useEffect(() => {
    const handleWindowScroll = () => {
      if (variant === "page") {
        setStoryScrolled(window.scrollY > 0);
        setStoryScrollPosition(window.scrollY);
      } else {
        setPageScrolled(window.scrollY > 0);
      }
    };
    window.addEventListener('scroll', handleWindowScroll);
    return () => window.removeEventListener('scroll', handleWindowScroll);
  }, [variant]);

  // Handle scrolling within the Petrov Day story container
  const handleStoryScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop } = e.currentTarget;
    if (variant === "sidebar") {
      setStoryScrolled(scrollTop > 0);
      setStoryScrollPosition(scrollTop);
    }
  };

  const showArrowUp = storyScrollPosition > 200 && storyScrollPosition < 2500 && variant==="sidebar";

  return (
    <AnalyticsContext pageSectionContext="petrovDayStory">
      <div
        className={classNames(
          "flex flex-col items-center justify-start",
          variant==="sidebar" && "group/root-sidebar relative h-screen scrollbar-none overflow-x-hidden overflow-y-scroll transition-[opacity,filter,-webkit-filter] duration-500 max-[1400px]:hidden [&::-webkit-scrollbar]:hidden",
          // Prevent scroll chaining so the page doesn't continue scrolling into the rest of the site
          variant==="sidebar" && "overscroll-contain",
          (variant==="sidebar" && !storyScrolled) ? "w-[calc(90vw_-_950px)]" : "w-screen",
        )}
        ref={storyContainerRef}
        {...(variant==="sidebar" && {
          style: {
            opacity: (pageScrolled && variant==="sidebar") ? 0 : 1,
            pointerEvents: (pageScrolled && variant==="sidebar") ? 'none' : 'auto'
          },
          onScroll: handleStoryScroll
        })}
      >
        <LWTooltip title="Back to top">
          <ForumIcon icon="Close" className="fixed top-[135px] left-[35px] z-20 -translate-y-1/2 cursor-pointer text-grey-500 transition-opacity duration-2000 [--icon-size:100px] hover:opacity-100!" onClick={handleScrollToTop}style={{
              opacity: showArrowUp ? .5 : 0,
              pointerEvents: (storyScrolled) ? 'auto' : 'none'
            }}
          />
        </LWTooltip>
        <div className={classNames(
          "pointer-events-none fixed inset-y-0 right-0 z-1 h-screen bg-[linear-gradient(to_left,transparent_0%,var(--lw-background-color-default)_100%)]",
          variant==="page" ? "w-full max-w-none" : "w-[calc(90vw_-_950px)]",
        )} />
        <div className="fixed inset-y-0 right-0 z-4 h-screen w-screen bg-always-black transition-opacity duration-500" style={{
          opacity: (storyScrolled) ? 1 : 0,
          pointerEvents: (storyScrolled || variant==="page") ? 'auto' : 'none'
        }}/>
        
        <div className="pointer-events-none fixed inset-y-0 right-0 z-1 h-screen w-screen" />

        {loadImages && <>
        <ScrollVisibility
          anchor="one-unlit-candle"
          start={-500} stop={1500}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundImage
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/one-unlit-candle.jpg"
            maxOpacity={1} inDuration={6} outDuration={6}
          />}
        </ScrollVisibility>

{/* 
        <BackgroundVideo start={1000} stop={5500} scroll={storyScrollPosition} 
          src="/petrov/1-candle.mp4" className={classes.candles} /> */}

        <ScrollVisibility
          anchor="prometheus"
          start={-1000} stop={2000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/1-candle.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="2nd-candle"
          start={-350} stop={350}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/2-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="3rd-candle"
          start={-350} stop={350}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/3-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="3brd-candle"
          start={-350} stop={350}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/3b-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="3c-candle"
          start={-1000} stop={1000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/3-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="4th-candle"
          start={-1000} stop={250}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            isVisible={visible}
            className={CANDLES_CLASSES}
            autoPlay={storyScrolled}
            src="/petrov/4-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="4bth-candle"
          start={-500} stop={500}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/4b-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="4cth-candle"
          start={-500} stop={3000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/4-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="5th-candle"
          start={-500} stop={500}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/5-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="bad-candle"
          start={-500} stop={250}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/5+bad.candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="7th-candle"
          start={-500} stop={250}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/7-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="last-candle"
          start={-500} stop={10000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundVideo
            autoPlay={storyScrolled}
            isVisible={visible}
            className={CANDLES_CLASSES}
            src="/petrov/8-candles.mp4" inDuration={4} outDuration={4}
          />}
        </ScrollVisibility>


        <ScrollVisibility
          anchor="hominid-skulls"
          start={-500} stop={1000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundImage
            isVisible={visible}
            className="fixed top-[10vh] left-[10vw] z-10 h-[60vh] max-xl:h-[50vh] max-md:hidden"
            src="/petrov/hominid-skulls.jpg"
            maxOpacity={0.8}
             inDuration={6} outDuration={2}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="rosetta-stone"
          start={-500} stop={500}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundImage
            isVisible={visible}
            className="fixed top-[7vh] left-[10vw] z-10 h-[80vh] object-cover object-right mix-blend-screen transition-opacity duration-500 max-md:hidden"
            src="/petrov/rosetta-stone.jpg"
            maxOpacity={0.5} inDuration={6} outDuration={6}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="arkhipov"
          start={-1000} stop={100}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundImage
            isVisible={visible}
            className="fixed top-[14vh] left-[12vw] z-10 h-[60vh] max-md:hidden"
            src="/petrov/arkhipov.jpg"
            maxOpacity={0.75} inDuration={6} outDuration={3}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="petrov1"
          start={-1000} stop={1000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundImage
            isVisible={visible}
            className="fixed top-[14vh] left-[5vw] z-10 h-[60vh] max-md:hidden"
            src="/petrov/petrov.jpg"
            maxOpacity={0.75} inDuration={6} outDuration={6}
          />}
        </ScrollVisibility>

        <ScrollVisibility
          anchor="coda"
          start={-1000} stop={1000}
          scroll={storyScrollPosition}
        >
          {visible => <BackgroundImage
            isVisible={visible}
            className="fixed top-[0vh] left-[0vw] z-5 max-md:hidden"
            src="/petrov/earth.jpg"
            maxOpacity={0.75} inDuration={6} outDuration={6}
          />}
        </ScrollVisibility>
        </>}

        <div className={classNames(
          "fixed top-0 right-0 h-screen object-cover object-right transition-[opacity,filter] duration-500",
          variant==="page" && "w-screen",
        )} style={{
          opacity: (storyScrolled) ? 0 : 1,

         }}>
          <CloudinaryImage2 
            loading="lazy"
            className={classNames(
              "relative z-0 h-full w-full object-cover opacity-50 transition-[opacity,filter,-webkit-filter] duration-500 max-md:max-w-none min-[1400px]:group-hover/root-sidebar:opacity-100",
              variant==="page" ? "max-w-none object-top-right" : "max-w-[calc(90vw_-_950px)] object-right",
            )}
            publicId="petrovBig_cblm82"
            darkPublicId={"petrovBig_cblm82"}
          />
        </div>
        <PetrovDayContents variant={variant} storyScrolled={storyScrolled}/>
      </div>
      
    </AnalyticsContext>
  );
}

const PetrovDayContents = React.memo(({variant, storyScrolled}: {
  variant: "sidebar"|"page",
  storyScrolled: boolean,
}) => {
  return <div className="z-15 ml-auto w-full">
    <PetrovStoryVariant.Provider value={variant}>
    <div className={classNames(
      // note: it's important for the height here to be set such
      // that it reliably puts the opening paragraphs slightly-intersecting
      // with the bottom of the page, so readers know to scroll down.
      "relative z-1 w-screen",
      variant==="page" ? "h-[calc(100vh_-_443px)]" : "h-[calc(100vh_-_267px)]",
    )}/>
    {petrovDaySections.map((item, index: number) => (
      <div key={index} className="relative flex flex-col items-end justify-end pr-[200px] max-[1900px]:px-20 max-[1550px]:px-[50px] max-[1480px]:pr-6 max-[1480px]:pl-0 max-sm:items-center max-sm:pr-4" id={index.toString()}>
        <ContentStyles
          contentType="postHighlight"
          className={classNames(
            "transition-[color] duration-500 max-sm:mr-0 max-sm:px-2.5 [&_blockquote]:text-[#e0e0e0] [&_em]:opacity-75",
            // ContentStyles gives headings an explicit dark grey, which is unreadable once the story turns black
            "[&_h1]:mb-3 [&_h1]:text-[60px] [&_h1]:text-inherit [&_h1]:uppercase max-[1900px]:[&_h1]:text-[50px] max-[1600px]:[&_h1]:text-[40px] [&_h2]:text-[22px] [&_h2]:text-inherit [&_h3]:my-[42px]! [&_h3]:text-[16px] [&_h3]:text-inherit [&_h3]:opacity-70",
            item.isPrelude && variant==="sidebar" ? "mr-0 w-[400px] max-[1900px]:w-[350px] max-[1550px]:w-[290px]" : "mr-[100px] w-[500px] max-lg:mr-5 max-lg:w-[400px] max-sm:w-full",
            storyScrolled && "text-[#eee]",
          )}
        >
          {item.getContents()}
        </ContentStyles>
        {index !== petrovDaySections.length - 1 && <div className={classNames(
          "my-[200px] w-[200px] border-b border-[#f5f5f5] text-[#eee] opacity-50 max-sm:my-[100px] max-sm:mr-0",
          (variant==="page" || !item.isPrelude) ? "mr-[260px] max-lg:mr-[130px]" : "mr-20",
        )}/>}
      </div>
    ))}
    </PetrovStoryVariant.Provider>
  </div>
})
