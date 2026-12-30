import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { WrappedReactMapGL } from '../../community/WrappedReactMapGL';
import { LocalEventMapMarkerWrappersInner } from '../HomepageMap/HomepageCommunityMap';
import { useQuery } from "@/lib/crud/useQuery";
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { gql } from '@/lib/generated/gql-codegen';
import MagnifyingGlassPlusIcon from '@heroicons/react/24/solid/MagnifyingGlassPlusIcon';
import MagnifyingGlassMinusIcon from '@heroicons/react/24/solid/MagnifyingGlassMinusIcon';
import { Link } from '@/lib/reactRouterWrapper';
import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';

function getCarouselSections() {
  return [
    {
      title: "Meetup Month",
      buttonText: "All",
      subtitle: <div><div>Find events near you, or annouce your own.</div><ul><li>Attend an <Link 
      to="/posts/mve2bunf6YfTeiAvd/meetup-month-1">ACX Everywhere</Link> meetup.</li><li>Host a reading group for <Link to="/posts/mve2bunf6YfTeiAvd/meetup-month-1#If_Anyone_Builds_It_reading_groups">If Anyone Builds It</Link>.</li><li>Hold a ceremony celebrating <Link to="/posts/mve2bunf6YfTeiAvd/meetup-month-1#Petrov_Day">Petrov Day.</Link></li></ul></div>,
    },
    {
      minorTitle: "ACX Everywhere",
      subtitle: <div>Many cities have regular Astral Codex Ten meetup groups. Twice a year, we  advertise their upcoming meetup so that irregular attendees can attend and new readers can learn about them. <Link 
      to="/posts/6umEbXvotXicRPvGs/meetups-everywhere-2025-times-and-places">Learn more here.</Link></div>,
      buttonText: "ACX"
    },
    {
      minorTitle: "If Anyone Builds It",
      subtitle: <div>
        <div><Link to="/posts/mve2bunf6YfTeiAvd/meetup-month-1#If_Anyone_Builds_It_reading_groups">If Anyone Builds It, Everyone Dies</Link> is launching September 16th. You can <Link to="https://airtable.com/appgM36VHCg9MDEU3/shr4mK6ihTss27kzI">sign up here</Link> to get help facilitating a reading group.</div>
        <Link to={`/newPost?eventForm=true&IFANYONE=true`} target="_blank" rel="noopener noreferrer" className={classNames(
          CREATE_EVENT_BUTTON_CLASSES,
          "type-comment",
        )}>
          <span className="mx-2 text-[16px] font-[900]">+</span> CREATE READING GROUP
        </Link>
      </div>,
      buttonText: "If Anyone Builds It",
      shortButtonText: "If Anyone"
    },
    {
      title: "Petrov Day",
      subtitle: <div>
        <div>September 26th is the day Stanislav Petrov didn't destroy the world. Host a <Link to="/posts/mve2bunf6YfTeiAvd/meetup-month-1#Petrov_Day">ceremony</Link> observing the day's significance.</div>
        <Link to={`/newPost?eventForm=true&PETROV=true`} target="_blank" rel="noopener noreferrer" className={classNames(
          CREATE_EVENT_BUTTON_CLASSES,
          "type-comment",
        )}>
          <span className="mx-2 text-[16px] font-[900]">+</span> CREATE PETROV EVENT</Link>
      </div>,
      linkText: "Petrov Day",
      buttonText: "Petrov Day",
      shortButtonText: "Petrov"
    },
    {
      minorTitle: "LessWrong Meetups",
      subtitle: <div>Apart from the specific highlighted events this month, LessWrong has regular meetups in many cities. <Link to="/posts/mve2bunf6YfTeiAvd/meetup-month-1">Learn more here.</Link></div>,
      buttonText: "LW"
    }
  ]
}

const ROOT_CLASSES = "group/meetup-month-banner absolute top-0 right-0 h-screen w-[50vw] max-[1425px]:hidden [&_.StyledMapPopup-markerPageLink]:text-normal dark:[&_.mapboxgl-canvas]:filter-[invert(1)_brightness(2.5)] [&_.mapboxgl-ctrl-bottom-left]:hidden [&_.mapboxgl-ctrl-bottom-right]:hidden [&_.mapboxgl-ctrl-top-left]:hidden [&_.mapboxgl-ctrl-top-right]:hidden [&_.mapboxgl-popup-content]:bg-panel-default";
const MAP_GRADIENT_CLASSES = "pointer-events-none absolute top-0 right-0 z-1 h-full w-full bg-[radial-gradient(ellipse_at_top,transparent_30%,var(--lw-background-color-default)_100%)] transition-opacity duration-300 ease-out";
const MAP_GRADIENT_RIGHT_CLASSES = "pointer-events-none absolute top-0 right-0 z-1 h-full w-full bg-[linear-gradient(to_left,transparent_35%,var(--lw-background-color-default)_70%)] transition-opacity duration-300 ease-out min-[1620px]:bg-[linear-gradient(to_left,transparent_40%,var(--lw-background-color-default)_100%)]";
const ZOOM_BUTTON_CLASSES = "size-[30px] cursor-pointer opacity-30 hover:opacity-100 [&_svg]:fill-grey-400 dark:[&_svg]:fill-grey-0";
const CREATE_EVENT_BUTTON_CLASSES = "inline-block cursor-pointer border-none pt-2.5 text-[15px] text-primary-main dark:text-primary-light";

export const MeetupMonthQuery = gql(`
  query meetupMonthQuery {
    HomepageCommunityEvents(limit: 500) {
      events {
        _id
        lat
        lng
        types
      }
    }
  }
`);


export default function MeetupMonthBannerInner() {
  const [isLoading, setIsLoading] = useState(true);
  const [everClickedMap, setEverClickedMap] = useState(false);
  const carouselSections = useMemo(() => getCarouselSections(), []);
  
  const defaultViewport = useMemo(() => ({
    latitude: 20, 
    longitude: -70,
    zoom: 1.1
  }), [])

  const [viewport, setViewport] = useState(defaultViewport)

  useEffect(() => {
    const initializeMap = () => {
      setViewport({
        latitude: defaultViewport.latitude,
        longitude: defaultViewport.longitude,
        zoom: defaultViewport.zoom
      });
      setIsLoading(false);
    };

    void initializeMap();
  }, [defaultViewport]);

  const { data } = useQuery(MeetupMonthQuery)

  const events = useMemo(() => data?.HomepageCommunityEvents.events ?? [], [data?.HomepageCommunityEvents.events]);

  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isSettingUp, setIsSettingUp] = useState(false)
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(3)
  const [nextCarouselIndex, setNextCarouselIndex] = useState<number | null>(null)

  
  const acxCarouselIndex = 1 
  const ifanyoneCarouselIndex = 2 
  const petrovCarouselIndex = 3 
  const lwCarouselIndex = 4
  const activeIndex = nextCarouselIndex ?? currentCarouselIndex
  const filterKey = activeIndex === acxCarouselIndex ? 'SSC' : activeIndex === ifanyoneCarouselIndex ? 'IFANYONE' : activeIndex === petrovCarouselIndex ? 'PETROV' : activeIndex === lwCarouselIndex ? 'LW' : undefined

  const renderedMarkers = useMemo(() => {
    if (filterKey) {
      return <LocalEventMapMarkerWrappersInner  localEvents={events.filter(event => (event.types ?? []).includes(filterKey))} />
    }
    return <LocalEventMapMarkerWrappersInner  onMarkerClick={() => setEverClickedMap(true)} localEvents={events} />
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, events])
  
  const handleZoomIn = useCallback(() => {
    setViewport(prev => ({
      ...prev,
      zoom: Math.min(prev.zoom + 0.5, 20),
    }))
  }, [])
  
  const handleZoomOut = useCallback(() => {
    // Prevent zooming out beyond a safe threshold – when zooming too far out Mapbox starts repeating the
    // world map horizontally which causes the markers to render offset from their real positions.
    // We empirically found zoom < 1 to be problematic, so clamp the minimum zoom to 1.
    setViewport(prev => ({
      ...prev,
      zoom: Math.max(prev.zoom - 0.5, 1),
    }))
  }, [])

  const handleMeetupTypeClick = useCallback((index: number) => {
    if (index === currentCarouselIndex) return

    setIsSettingUp(true)
    setNextCarouselIndex(index)

    setTimeout(() => {
      setIsSettingUp(false)
      setIsTransitioning(true)
      setTimeout(() => {
        setIsTransitioning(false)
        setCurrentCarouselIndex(index)
        setNextCarouselIndex(null)
      }, 300)
    }, 10)
  }, [currentCarouselIndex])

  // Automatically rotate carousel unless the user has clicked on the map
  // useEffect(() => {
  //   const intervalId = setInterval(() => {
  //     if (everClickedMap) return
  //     const nextIndex = (currentCarouselIndex + 1) % carouselSections.length
  //     handleMeetupTypeClick(nextIndex)
  //   }, 30 * 1000)
  //   return () => clearInterval(intervalId)
  // }, [currentCarouselIndex, handleMeetupTypeClick, carouselSections.length, everClickedMap])

  if (isLoading) {
    return <div className={ROOT_CLASSES}>
      <div className={MAP_GRADIENT_CLASSES} />
      <div className={MAP_GRADIENT_RIGHT_CLASSES} />
    </div>;
  }

  return <div className={ROOT_CLASSES}>
    <div className={MAP_GRADIENT_CLASSES}/>
    <div className={MAP_GRADIENT_RIGHT_CLASSES} />
    <div 
      className="absolute top-0 right-0 h-full w-full transition-opacity duration-300 ease-out"
      onClick={() => setEverClickedMap(true)}
    >
      <div className="pointer-events-none absolute top-[130px] right-[9px] z-4 flex w-[calc(100%_-_400px)] items-center justify-center min-[1525px]:w-[calc(100%_-_300px)]">
        <div className="pointer-events-auto mb-auto flex w-[110px] items-center justify-center gap-3 rounded-[10px] border border-grey-300 p-3 opacity-0 group-hover/meetup-month-banner:opacity-100 hover:opacity-100 max-lg:top-6" onClick={() => setEverClickedMap(true)}>
          <MagnifyingGlassMinusIcon className={ZOOM_BUTTON_CLASSES} onClick={handleZoomOut} />
          <MagnifyingGlassPlusIcon className={ZOOM_BUTTON_CLASSES} onClick={handleZoomIn} />
        </div>
      </div>
      <div className="absolute right-0 bottom-0 z-1 flex w-[calc(100%_-_400px)] flex-col items-center justify-end pt-[120px] pb-20 min-[1525px]:w-[calc(100%_-_300px)]">
        <div className="z-4 mr-5 mb-3.5 w-80 translate-x-0 leading-[1.5] opacity-100 transition-[transform,translate,rotate,scale,opacity] duration-500 ease-in-out min-[1525px]:mr-0 min-[1525px]:w-[370px] [&_a]:text-link-color [&.transitioning]:-translate-x-full [&.transitioning]:opacity-0" onClick={() => setEverClickedMap(true)}>
          {carouselSections.map((section, index) => {
            
            const aboutToTransition = isSettingUp && index === nextCarouselIndex
            const isTransitioningOut = (!isSettingUp && isTransitioning && index === currentCarouselIndex)
            const isTransitioningIn = (!isSettingUp && isTransitioning && index === nextCarouselIndex)
            
            let translateX = '0'
            if (isTransitioningOut) {
              translateX = '-100%'
            } else if (aboutToTransition) {
              // New section is staged off-screen to the right
              translateX = '100%'
            } else if (isTransitioningIn) {
              // During the active transition the new section animates to center
              translateX = '0'
            }

            const shouldRender = index === currentCarouselIndex || index === nextCarouselIndex
            
            const opacity = (aboutToTransition || isTransitioningOut) ? 0 : 1;

            return <div key={index} className="absolute bottom-0 block translate-x-0 opacity-100 [transition:opacity_0.15s_ease-in-out,transform_0.3s_ease-in-out]" style={{
              display: shouldRender ? 'block' : 'none',
              opacity,
              transition: !isSettingUp ? 'opacity 0.15s ease-in-out, transform 0.3s ease-in-out' : 'none',
              transform: `translateX(${translateX})`,
            }}>
              {section.title && <h1 className="z-2 mb-0 font-header text-[45px] leading-[1.2] font-medium text-primary transition-opacity duration-300 ease-out [font-variant:small-caps]">{section.title}</h1>}
              {section.minorTitle && <h3 className="z-2 mb-0 font-header text-[38px] leading-[1.2] font-medium text-primary transition-opacity duration-300 ease-out [font-variant:small-caps] max-[1525px]:text-[34px]">{section.minorTitle}</h3>}
              {section.subtitle && <div className="mt-3 flex h-[90px] flex-col justify-center font-serif text-[15px] font-medium text-primary transition-opacity duration-300 ease-out text-shadow-[0_0_5px_light-dark(var(--lw-background-color-default),transparent),0_0_10px_light-dark(var(--lw-background-color-default),transparent),0_0_15px_light-dark(var(--lw-background-color-default),transparent)] min-[1525px]:h-[120px] min-[1525px]:text-[18px] [&_a]:text-primary-main dark:[&_a]:text-primary-light [&_li]:-ml-2.5 [&_ul]:m-0">{section.subtitle}</div>}
            </div>
          })}
        </div>
        <div className="mr-5 flex w-80 flex-row items-center justify-start gap-2 pt-2.5 min-[1525px]:mr-0 min-[1525px]:w-[370px]">
          {carouselSections.map((section, index) => {
            const isActive = index === activeIndex
            return (
              <div
                className={classNames(
                  "mb-2.5 flex cursor-pointer items-center rounded-[4px] px-2.5 py-[7px] font-sans text-[14px] font-normal transition-opacity duration-100 ease-out hover:opacity-50 [&_a]:underline! [&_a]:hover:no-underline!",
                  !isActive && "bg-grey-400",
                  index === acxCarouselIndex && isActive && safeForDarkMode("bg-[#5f86c9]"),
                  index === ifanyoneCarouselIndex && isActive && safeForDarkMode("bg-[#b64d4d]"),
                  index === petrovCarouselIndex && isActive && "bg-[light-dark(#444,#eee)]",
                  index === petrovCarouselIndex && isActive ? "text-grey-100" : "text-always-white",
                  isActive && index !== acxCarouselIndex && index !== ifanyoneCarouselIndex && index !== petrovCarouselIndex && "bg-primary-main",
                )}
                key={index}
                onClick={() => {
                  handleMeetupTypeClick(index);
                }}
              >
                <span className="inline-block max-[1525px]:hidden">{section.buttonText}</span>
                <span className="hidden max-[1525px]:inline-block">{section.shortButtonText ?? section.buttonText}</span>
              </div>
            );
          })}
        </div>
      </div>
      <span className={classNames(
        filterKey === 'SSC' && safeForDarkMode("[&_svg]:fill-[#5f86c9]!"),
        filterKey === 'IFANYONE' && safeForDarkMode("[&_svg]:fill-[#b64d4d]!"),
        filterKey === 'PETROV' && "[&_svg]:fill-[light-dark(#444,#eee)]!",
      )}>
        <WrappedReactMapGL
          {...viewport}
          width="100%"
          height="100%"
          onViewportChange={setViewport}
          scrollZoom={false}
        >
          {renderedMarkers}
        </WrappedReactMapGL>
      </span>
    </div>
  </div>;
}

export const MeetupMonthBanner = () => {
  return <SuspenseWrapper name="MeetupMonthBanner">
    <MeetupMonthBannerInner />
  </SuspenseWrapper>
}
