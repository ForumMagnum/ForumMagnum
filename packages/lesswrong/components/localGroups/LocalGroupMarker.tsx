import React from 'react';
import { GroupIconSVG } from './Icons'
import { Marker as BadlyTypedMarker } from 'react-map-gl';
import { componentWithChildren } from '../../lib/utils/componentsWithChildren';
import StyledMapPopup from "./StyledMapPopup";
import GroupLinks from "./GroupLinks";

const Marker = componentWithChildren(BadlyTypedMarker);

const LocalGroupMarker = ({ group, handleMarkerClick, handleInfoWindowClose, infoOpen, location }: {
  group: any,
  handleMarkerClick: any,
  handleInfoWindowClose: any,
  infoOpen: boolean,
  location: any,
}) => {
  if (!location?.geometry?.location?.lat || !location?.geometry?.location?.lng) return null
  const { geometry: {location: {lat, lng}}} = location

  const { html = "" } = group.contents || {}
  const htmlBody = {__html: html};

  const groupIcon = <GroupIconSVG className="size-[15px] fill-map-group opacity-80"/>;

  return <React.Fragment>
    <Marker
      latitude={lat}
      longitude={lng}
      offsetLeft={-8}
      offsetTop={-15}
    >
      <span onClick={() => handleMarkerClick(group._id)}>
        {groupIcon}
      </span>
    </Marker>
    {infoOpen && 
      <StyledMapPopup
        lat={lat}
        lng={lng}
        link={`/groups/${group._id}`}
        title={` [Group] ${group.name}`}
        metaInfo={group.contactInfo}
        cornerLinks={<GroupLinks document={group}/>}
        onClose={() => handleInfoWindowClose(group._id)}
      >
        <div dangerouslySetInnerHTML={htmlBody} />
      </StyledMapPopup>}
  </React.Fragment>
}

export default LocalGroupMarker;
