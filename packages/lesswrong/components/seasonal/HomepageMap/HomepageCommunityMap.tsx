import React, { useState, useCallback, useMemo } from 'react';
import { useUserLocation } from '@/components/hooks/useUserLocation';
import { useCurrentUser } from '../../common/withUser';
import { Marker as BadlyTypedMarker, Popup as BadlyTypedPopup } from 'react-map-gl';
import { defaultCenter } from '../../localGroups/CommunityMap';
import { ArrowSVG } from '../../localGroups/Icons';
import { postGetPageUrl } from '../../../lib/collections/posts/helpers';
import { localEvents } from './acxEvents';
import classNames from 'classnames';
import { componentWithChildren } from '../../../lib/utils/componentsWithChildren';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import StyledMapPopup from "../../localGroups/StyledMapPopup";
import GroupLinks from "../../localGroups/GroupLinks";
import HomepageMapFilter from "./HomepageMapFilter";
import { MapboxViewport, WrappedReactMapGL } from '@/components/community/WrappedReactMapGL';

const Popup = componentWithChildren(BadlyTypedPopup);

const PostsListQuery = gql(`
  query HomepageCommunityMap($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsList
      }
    }
  }
`);

const Marker = componentWithChildren(BadlyTypedMarker);

const MAP_BUTTONS_CLASSES = "absolute top-2.5 right-2.5 flex flex-col items-end max-lg:top-6";

export const LocalEventWrapperPopUp = ({localEvent, handleClose}: {
  localEvent: HomepageCommunityEventMarker,
  handleClose: (eventId: string) => void
}) => {
  const { loading, data } = useQuery(PostsListQuery, {
    variables: { documentId: localEvent._id },
  });
  const document = data?.post?.result;

  if (loading) return <Popup
    latitude={localEvent.lat}
    longitude={localEvent.lng}
    closeButton={true}
    closeOnClick={false}
    offsetTop={-15}
    offsetLeft={10}
    onClose={() => handleClose(localEvent._id)}
    captureClick
    captureScroll
    anchor="bottom" >
    <div className="-m-4 flex size-[250px] animate-[mapPlaceholderPulse_1s_ease-in-out_infinite] items-center justify-center bg-panel-default p-2.5"></div>
  </Popup>

  if (!document) return null
  const { htmlHighlight = "" } = document.contentsExcerpt || {}
  const htmlBody = {__html: htmlHighlight};

  return <StyledMapPopup
    lat={localEvent.lat}
    lng={localEvent.lng}
    link={postGetPageUrl(document)}
    title={` [Event] ${document.title} `}
    metaInfo={document.contactInfo}
    cornerLinks={<GroupLinks document={document}/>}
    onClose={() => handleClose(document._id)}
    offsetTop={-15}
    offsetLeft={10}
  >
    <div dangerouslySetInnerHTML={htmlBody} />
  </StyledMapPopup>
}

export const LocalEventMapMarkerWrappersInner = ({localEvents, onMarkerClick}: {
  localEvents: Array<HomepageCommunityEventMarker>,
  onMarkerClick?: () => void,
}) => {
  const [ openWindows, setOpenWindows ] = useState<string[]>([])
  const handleClickArrow = useCallback(
    (id: string) => { 
      setOpenWindows([id]); 
      if (onMarkerClick) onMarkerClick() 
    }
    , [onMarkerClick]
  )
  const handleClose = useCallback((id: string) => { 
      setOpenWindows(openWindows.filter(windowId => windowId !== id))
    }, [openWindows]
  )

  return <React.Fragment>
    {localEvents.map((localEvent, i) => {
      const infoOpen = openWindows.includes(localEvent._id)
      if (!localEvent.lat || !localEvent.lng) return null
      return <React.Fragment key={`mapEvent${localEvent._id}`}>
      <Marker
        latitude={localEvent.lat}
        longitude={localEvent.lng}
        offsetLeft={-7}
        offsetTop={-25}
      >
        <span onClick={() => handleClickArrow(localEvent._id)}>
          <ArrowSVG className={classNames(
            "size-5 cursor-pointer hover:fill-primary-dark hover:opacity-100",
            infoOpen ? "fill-primary-dark opacity-100" : "fill-map-event opacity-80",
          )}/>
        </span>
      </Marker>
      {infoOpen && <LocalEventWrapperPopUp localEvent={localEvent} handleClose={handleClose}/>}
    </React.Fragment>
    })}
  </React.Fragment>
}

export const LocalEventMapMarkerWrappers = LocalEventMapMarkerWrappersInner; 


export const HomepageCommunityMap = ({dontAskUserLocation = false}: {
  dontAskUserLocation?: boolean,
}) => {
  const currentUser = useCurrentUser()
 
  // this is unused in this component, but for Meetup Month it seems good to force the prompt to enter location.
  useUserLocation(currentUser, dontAskUserLocation)

  const [ viewport, setViewport ] = useState({
    latitude: defaultCenter.lat,
    longitude: defaultCenter.lng,
    zoom: 1.1
  })

  const renderedMarkers = useMemo(() => {
    return <>
      <LocalEventMapMarkerWrappers localEvents={localEvents} />
      <div className={classNames(MAP_BUTTONS_CLASSES, "type-body2")}>
        <HomepageMapFilter />
      </div>
    </>
  }, [])

  return <div className="relative h-[440px] w-full shadow-default max-md:mt-0 max-md:-ml-2 [&_.StyledMapPopup-markerPageLink]:text-normal [&_.mapboxgl-popup-content]:bg-panel-default">
    <WrappedReactMapGL
      {...viewport}
      width="100%"
      height="100%"
      onViewportChange={(viewport: MapboxViewport) => setViewport(viewport)}
    >
      {renderedMarkers}
    </WrappedReactMapGL>
  </div>;
}

export default HomepageCommunityMap;
