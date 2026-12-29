import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { defineStyles, useStyles } from '../../hooks/useStyles';
import { WrappedReactMapGL } from '../../community/WrappedReactMapGL';
import { LocalEventMapMarkerWrappersInner } from '../HomepageMap/HomepageCommunityMap';
import { useQuery } from "@/lib/crud/useQuery";
import { SuspenseWrapper } from '@/components/common/SuspenseWrapper';
import { gql } from '@/lib/generated/gql-codegen';
import { getClassName, type JssStyles } from '@/lib/jssStyles';
import MagnifyingGlassPlusIcon from '@heroicons/react/24/solid/MagnifyingGlassPlusIcon';
import MagnifyingGlassMinusIcon from '@heroicons/react/24/solid/MagnifyingGlassMinusIcon';
import { Link } from '@/lib/reactRouterWrapper';
import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import { breakpoints } from '@/lib/breakpoints';
import type { StyledMapPopupStyles } from '@/components/localGroups/StyledMapPopup';

const smallBreakpoint = 1525

function getCarouselSections(classes: JssStyles) {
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
        <Link to={`/newPost?eventForm=true&IFANYONE=true`} target="_blank" rel="noopener noreferrer" className={classNames("type-comment", classes.createEventButton)}>
          <span className={classes.createEventButtonIcon}>+</span> CREATE READING GROUP
        </Link>
      </div>,
      buttonText: "If Anyone Builds It",
      shortButtonText: "If Anyone"
    },
    {
      title: "Petrov Day",
      subtitle: <div>
        <div>September 26th is the day Stanislav Petrov didn't destroy the world. Host a <Link to="/posts/mve2bunf6YfTeiAvd/meetup-month-1#Petrov_Day">ceremony</Link> observing the day's significance.</div>
        <Link to={`/newPost?eventForm=true&PETROV=true`} target="_blank" rel="noopener noreferrer" className={classNames("type-comment", classes.createEventButton)}>
          <span className={classes.createEventButtonIcon}>+</span> CREATE PETROV EVENT</Link>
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

const meetupTypeColors = {
  acx: safeForDarkMode("#5f86c9"),
  ifanyone: safeForDarkMode("#b64d4d"),
  petrov: "light-dark(#444, #eee)",
} as const;

const styles = defineStyles("MeetupMonthBanner", (theme: ThemeType) => ({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '50vw',
    height: '100vh',
    "& .mapboxgl-popup-content": {
      background: theme.palette.panelBackground.default,
    },
    [`& .${getClassName<StyledMapPopupStyles>("StyledMapPopup", "markerPageLink")}`]: {
      color: theme.palette.text.normal,
    },
    '& .mapboxgl-canvas': { 
      //filter: 'light-dark(, invert(1) brightness(0.9)) !important',
      filter: theme.dark ? 'invert(1) brightness(2.5)' : '',
    },
    '& .mapboxgl-ctrl-bottom-right': {
      display: 'none',
    },
    '& .mapboxgl-ctrl-bottom-left': {
      display: 'none',
    },
    '& .mapboxgl-ctrl-top-right': {
      display: 'none',
    },
    '& .mapboxgl-ctrl-top-left': {
      display: 'none',
    },
    '&:hover': {
      '& $mapButtons': {
        opacity: 1,
      },
    },
    [breakpoints.down(1425)]: {
      display: 'none',
    },
  },
  title: {
    fontSize: 45,
    fontWeight: 500,
    fontFamily: theme.typography.headerStyle.fontFamily,
    fontVariant: 'small-caps',
    color: theme.palette.text.primary,
    zIndex: 2,
    transition: 'opacity 0.3s ease-out',
    marginBottom: 0,
    lineHeight: 1.2,
  },
  minorTitle: {
    fontSize: 38,
    fontWeight: 500,
    [breakpoints.down(smallBreakpoint)]: {
      fontSize: 34,
    },
    fontFamily: theme.typography.headerStyle.fontFamily,
    fontVariant: 'small-caps',
    color: theme.palette.text.primary,
    zIndex: 2,
    transition: 'opacity 0.3s ease-out',
    marginBottom: 0,
    lineHeight: 1.2,
  },
  textContainer: {
    width: 320,
    marginRight: 20,
    [breakpoints.up(smallBreakpoint)]: {
      width: 370,
      marginRight: 0,
    },
    zIndex: 4,
    lineHeight: 1.5,
    transition: 'transform 0.5s ease-in-out, opacity 0.5s ease-in-out',
    transform: 'translateX(0)',
    opacity: 1,
    marginBottom: 14,
    '&.transitioning': {
      transform: 'translateX(-100%)',
      opacity: 0,
    },
    '& a': {
      color: theme.palette.link.color,
    },
  },
  subtitle: {
    fontSize: 15,
    height: 90,
    [breakpoints.up(smallBreakpoint)]: {
      fontSize: 18,
      height: 120,
    },
    '& a': {
      color: `light-dark(${theme.palette.primary.main},${theme.palette.primary.light})`,
    },
    fontWeight: 500,
    marginTop: 12,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    textShadow: `0 0 5px light-dark(${theme.palette.background.default}, transparent), 0 0 10px light-dark(${theme.palette.background.default}, transparent), 0 0 15px light-dark(${theme.palette.background.default}, transparent)`,
    fontFamily: theme.typography.postStyle.fontFamily,
    color: theme.palette.text.primary,
    transition: 'opacity 0.3s ease-out',
    '& li': {
      marginLeft: -10
    },
    '& ul': {
      margin: 0,
    },
  },
  meetupTypes: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: 320,
    marginRight: 20,
    [breakpoints.up(smallBreakpoint)]: {
      width: 370,
      marginRight: 0,
    },
    gap: 8,
    paddingTop: 10,
  },
  meetupType: {
    // border: `1px solid ${theme.palette.grey[600]}`,
    background: theme.palette.grey[400],
    color: theme.palette.text.alwaysWhite,
    borderRadius: 4,
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 7,
    paddingBottom: 7,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 400,
    '&:hover': {
      opacity: 0.5
    },
    fontFamily: theme.typography.body2.fontFamily,
    // color: theme.palette.text.alwaysWhite,
    transition: 'opacity 0.1s ease-out',
    marginBottom: 10,
    display: 'flex',
    alignItems: 'center',
    '& a': {
      textDecoration: 'underline',
      // color: theme.palette.primary.main,
    },
    '& a:hover': {
      textDecoration: 'none',
    },
  },
  activeMeetupType: {
    background: theme.palette.primary.main,
    color: theme.palette.text.alwaysWhite,
  },
  activeAcxMeetupType: {
    background: meetupTypeColors.acx,
    color: theme.palette.text.alwaysWhite,
  },
  activeIfanyoneMeetupType: {
    background: meetupTypeColors.ifanyone,
    color: theme.palette.text.alwaysWhite,
  },
  activePetrovMeetupType: {
    background: meetupTypeColors.petrov,
    color: theme.palette.grey[100],
  },
  date: {
    fontSize: 16,
    fontWeight: 400,
    color: theme.palette.text.primary,
    transition: 'opacity 0.3s ease-out',
    marginBottom: 10,
    opacity: 0.8,
  },
  mapGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100%',
    height: '100%',
    background: `radial-gradient(ellipse at top, transparent 30%, ${theme.palette.background.default} 100%)`,
    zIndex: 1,
    pointerEvents: 'none',
    transition: 'opacity 0.3s ease-out',
  },
  mapGradientRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100%',
    height: '100%',
    background: `linear-gradient(to left, transparent 35%, ${theme.palette.background.default} 70%)`,
    [breakpoints.up(1620)]: {
      background: `linear-gradient(to left, transparent 40%, ${theme.palette.background.default} 100%)`,
    },
    zIndex: 1,
    pointerEvents: 'none',
    transition: 'opacity 0.3s ease-out',
  },
  mapContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100%',
    height: '100%',
    transition: 'opacity 0.3s ease-out',
  },
  mapButtonsContainer: {
    position: "absolute",
    pointerEvents: "none",
    top: 130,
    right: 9,
    zIndex: 4,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 'calc(100% - 400px)',
    [breakpoints.up(smallBreakpoint)]: {
      width: 'calc(100% - 300px)',
    },
  },
  mapButtons: {
    alignItems: "center",
    pointerEvents: "auto",
    display: "flex",
    width: 110,
    gap: 12,
    justifyContent: "center",
    border: `1px solid ${theme.palette.grey[300]}`,
    borderRadius: 10,
    padding: 12,
    opacity: 0,
    '&&:hover': {
      opacity: 1,
    },
    [breakpoints.down('md')]: {
      top: 24
    },
    marginBottom: "auto",
  },
  zoomButton: {
    width: 30,
    height: 30,
    opacity: .3,
    '& svg': {
      fill: `light-dark(${theme.palette.grey[400]},${theme.palette.grey[0]})`,
    },
    '&:hover': {
      opacity: 1,
    },
    cursor: 'pointer',
  },
  contentContainer: {
    width: 'calc(100% - 400px)',
    [breakpoints.up(smallBreakpoint)]: {
      width: 'calc(100% - 300px)',
    },
    paddingTop: 120,
    paddingBottom: 80,
    position: 'absolute',
    zIndex: 1,
    right: 0,
    bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  carouselSection: {
    position: 'absolute',
    bottom: 0,
    display: 'block',
    opacity: 1,
    transition: 'opacity 0.15s ease-in-out, transform 0.3s ease-in-out',
    transform: 'translateX(0)',
  },
  createEventButton: {
    color: `light-dark(${theme.palette.primary.main},${theme.palette.primary.light})`,
    paddingTop: 10,
    fontSize: 15,
    display: 'inline-block',
    cursor: 'pointer',
    border: 'none',
  },
  createEventButtonIcon: {
    // display: 'none',
    fontSize: 16,
    fontWeight: 900,
    marginRight: 8,
    marginLeft: 8,
  },
  acxMode: {
    '& svg': {
      fill: meetupTypeColors.acx + ' !important',
    },
  },
  ifanyoneMode: {
    '& svg': {
      fill: meetupTypeColors.ifanyone + ' !important',
    },
  },
  petrovMode: {
    '& svg': {
      fill: meetupTypeColors.petrov + ' !important',
    },
  },
  buttonText: {
    display: 'inline-block',
    [breakpoints.down(smallBreakpoint)]: {
      display: 'none',
    },
  },
  shortButtonText: {
    display: 'none',
    [breakpoints.down(smallBreakpoint)]: {
      display: 'inline-block',
    },
  },
}));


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
  const classes = useStyles(styles);
  const [isLoading, setIsLoading] = useState(true);
  const [everClickedMap, setEverClickedMap] = useState(false);
  const carouselSections = useMemo(() => getCarouselSections(classes), [classes]);
  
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
    return <div className={classes.root}>
      <div className={classes.mapGradient} />
      <div className={classes.mapGradientRight} />
    </div>;
  }

  return <div className={classNames(classes.root)}>
    <div className={classes.mapGradient}/>
    <div className={classes.mapGradientRight} />
    <div 
      className={classes.mapContainer} 
      onClick={() => setEverClickedMap(true)}
    >
      <div className={classes.mapButtonsContainer}>
        <div className={classes.mapButtons} onClick={() => setEverClickedMap(true)}>
          <MagnifyingGlassMinusIcon className={classes.zoomButton} onClick={handleZoomOut} />
          <MagnifyingGlassPlusIcon className={classes.zoomButton} onClick={handleZoomIn} />
        </div>
      </div>
      <div className={classes.contentContainer}>
        <div className={classes.textContainer} onClick={() => setEverClickedMap(true)}>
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

            return <div key={index} className={classes.carouselSection} style={{
              display: shouldRender ? 'block' : 'none',
              opacity,
              transition: !isSettingUp ? 'opacity 0.15s ease-in-out, transform 0.3s ease-in-out' : 'none',
              transform: `translateX(${translateX})`,
            }}>
              {section.title && <h1 className={classes.title}>{section.title}</h1>}
              {section.minorTitle && <h3 className={classes.minorTitle}>{section.minorTitle}</h3>}
              {section.subtitle && <div className={classes.subtitle}>{section.subtitle}</div>}
            </div>
          })}
        </div>
        <div className={classes.meetupTypes}> 
          {carouselSections.map((section, index) => {
            const isActive = index === activeIndex
            return (
              <div
                className={classNames(classes.meetupType, {
                  [classes.activeAcxMeetupType]: index === acxCarouselIndex && isActive,
                  [classes.activeIfanyoneMeetupType]: index === ifanyoneCarouselIndex && isActive,
                  [classes.activePetrovMeetupType]: index === petrovCarouselIndex && isActive,
                  [classes.activeMeetupType]: isActive
                })}
                key={index}
                onClick={() => {
                  handleMeetupTypeClick(index);
                }}
              >
                <span className={classes.buttonText}>{section.buttonText}</span>
                <span className={classes.shortButtonText}>{section.shortButtonText ?? section.buttonText}</span>
              </div>
            );
          })}
        </div>
      </div>
      <span className={classNames({[
        classes.acxMode]: filterKey === 'SSC',
        [classes.ifanyoneMode]: filterKey === 'IFANYONE',
        [classes.petrovMode]: filterKey === 'PETROV'
      })}>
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
