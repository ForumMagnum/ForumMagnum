import React, { ReactNode } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { Popup as BadlyTypedPopup } from 'react-map-gl';
import { componentWithChildren } from '../../lib/utils/componentsWithChildren';
import ContentStyles from '../common/ContentStyles';

const Popup = componentWithChildren(BadlyTypedPopup);

export const StyledMapPopupContent = ({
  children, link, title,
  metaInfo, cornerLinks, hideBottomLinks
}: {
  children?: ReactNode,
  link: string,
  title: string|ReactNode,
  metaInfo?: ReactNode,
  cornerLinks?: ReactNode,
  hideBottomLinks?: boolean
}) => {
  return (
    <div className="w-[250px] cursor-auto type-body2 select-text">
      <Link to={link}><h5 className="mt-[3.5px] mr-2.5 mb-0 text-[15px]"> {title} </h5></Link>
      <ContentStyles contentType={"comment"} className="w-[250px] cursor-auto select-text">
        <div className="my-2.5 max-h-[150px] scrollbar-thin [scrollbar-color:var(--lw-color-grey-400)_transparent] overflow-y-auto wrap-anywhere [&::-webkit-scrollbar]:w-0.5 [&::-webkit-scrollbar-thumb]:rounded-[2px] [&::-webkit-scrollbar-thumb]:bg-grey-400 hover:[&::-webkit-scrollbar-thumb]:bg-grey-600 [&::-webkit-scrollbar-track]:bg-transparent">{children}</div>
      </ContentStyles>
     
      {metaInfo && <div className="my-2.5 font-normal text-dim60">{metaInfo}</div>}
      {!hideBottomLinks && <div className="flex justify-between">
        <Link className="StyledMapPopup-markerPageLink flex-none font-normal text-dim40" to={link}> Full link </Link>
        <div>{cornerLinks}</div>
      </div>}
    </div>
  );
};

const StyledMapPopup = ({
  children, link, title,
  metaInfo, cornerLinks, lat, lng,
  onClose, offsetTop=-20, offsetLeft, hideBottomLinks
}: {
  children?: ReactNode,
  link: string,
  title: string|ReactNode,
  metaInfo?: ReactNode,
  cornerLinks?: ReactNode,
  lat: number,
  lng: number,
  onClose: () => void,
  offsetTop?: number,
  offsetLeft?: number,
  hideBottomLinks?: boolean
}) => {
  return <Popup
    latitude={lat}
    longitude={lng}
    closeButton={true}
    closeOnClick={false}
    offsetTop={offsetTop}
    offsetLeft={offsetLeft}
    onClose={onClose}
    captureClick
    captureScroll
    anchor="bottom" >
      <StyledMapPopupContent
        link={link}
        title={title}
        metaInfo={metaInfo}
        cornerLinks={cornerLinks}
        hideBottomLinks={hideBottomLinks}
      >
        {children}
      </StyledMapPopupContent>
  </Popup>
}

export default StyledMapPopup;
