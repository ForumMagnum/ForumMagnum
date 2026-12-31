import React, { useCallback, useState } from 'react';
import without from 'lodash/without';
import LocalEventMarker from "./LocalEventMarker";
import LocalGroupMarker from "./LocalGroupMarker";
import { WrappedReactMapGL } from '../community/WrappedReactMapGL';

const SmallMapPreview = ({post, group, zoom}: {
  post: PostsList,
  group?: AnyBecauseTodo,
  zoom?: number,
}) => {
  const document = post || group;
  const googleLocation = document.googleLocation;
  const center = googleLocation?.geometry?.location;

  const [openWindows, setOpenWindows] = useState<AnyBecauseTodo[]>([]);
  const [viewport, setViewport] = useState(
    center
      ? {latitude: center.lat, longitude: center.lng, zoom: zoom || 13}
      : undefined
  );

  const onMarkerClick = useCallback((id: string) => {
    setOpenWindows((openWindows) => [...openWindows, id]);
  }, []);

  const onInfoWindowClose = useCallback((id: string) => {
    setOpenWindows((openWindows) => without(openWindows, id));
  }, []);


  if (!viewport) {
    return null;
  }

  return (
    <div className="h-[200px] max-w-[300px] pt-[5px]">
      <WrappedReactMapGL
        {...viewport}
        width="100%"
        height="100%"
        onViewportChange={setViewport}
      >
        {post && <LocalEventMarker
          key={post._id}
          event={post}
          location={post.googleLocation}
          handleMarkerClick={onMarkerClick}
          handleInfoWindowClose={onInfoWindowClose}
          infoOpen={openWindows.includes(post._id)}
        /> }
        {group && <LocalGroupMarker
          key={group._id}
          group={group}
          location={group.googleLocation}
          handleMarkerClick={onMarkerClick}
          handleInfoWindowClose={onInfoWindowClose}
          infoOpen={openWindows.includes(group._id)}
        />}
      </WrappedReactMapGL>
    </div>
  );
}

export default SmallMapPreview;


