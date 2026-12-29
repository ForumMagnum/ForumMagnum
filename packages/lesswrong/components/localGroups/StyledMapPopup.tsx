import React, { ReactNode } from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import { Popup as BadlyTypedPopup } from 'react-map-gl';
import { componentWithChildren } from '../../lib/utils/componentsWithChildren';
import ContentStyles from '../common/ContentStyles';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

const Popup = componentWithChildren(BadlyTypedPopup);

const styles = defineStyles("StyledMapPopup", (theme: ThemeType) => ({
  root: {
    width: 250,
    userSelect: 'text',
    cursor: 'auto'
  },
  groupMarkerName: {
    fontSize: "15px",
    marginTop: "3.5px",
    marginBottom: "0px",
    marginRight: 10
  },
  markerBody: {
    marginTop: 10,
    marginBottom: 10,
    maxHeight: 150,
    overflowY: 'auto',
    wordBreak: 'break-word',
    // Nicer scrollbar
    '&::-webkit-scrollbar': {
      width: '2px'
    },
    '&::-webkit-scrollbar-track': {
      background: 'transparent'
    },
    '&::-webkit-scrollbar-thumb': {
      background: theme.palette.grey[400],
      borderRadius: '2px',
      '&:hover': {
        background: theme.palette.grey[600]
      }
    },
    scrollbarWidth: 'thin', // Firefox
    scrollbarColor: `${theme.palette.grey[400]} transparent` // Firefox
    
  },
  contactInfo: {
    marginBottom: "10px",
    marginTop: "10px",
    fontWeight: 400,
    color: theme.palette.text.dim60,
  },
  markerPageLink: {
    fontWeight: 400,
    color: theme.palette.text.dim40,
    flex: 'none'
  },
  linksWrapper: {
    display: 'flex',
    justifyContent: 'space-between'
  },
}));

export type StyledMapPopupStyles = typeof styles;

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
  const classes = useStyles(styles);
  return (
    <div className={classNames("type-body2", classes.root)}>
      <Link to={link}><h5 className={classes.groupMarkerName}> {title} </h5></Link>
      <ContentStyles contentType={"comment"} className={classes.root}>
        <div className={classes.markerBody}>{children}</div>
      </ContentStyles>
     
      {metaInfo && <div className={classes.contactInfo}>{metaInfo}</div>}
      {!hideBottomLinks && <div className={classes.linksWrapper}>
        <Link className={classes.markerPageLink} to={link}> Full link </Link>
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
