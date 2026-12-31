import React from 'react';
import AccountCircleIcon from '@/lib/vendor/@material-ui/icons/src/AccountCircle';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import CloudinaryImage2 from "../common/CloudinaryImage2";

export const PROFILE_IMG_DIAMETER = 36

const IMG_CLASSES = "size-9 rounded-full max-sm:size-[26px]";

const getUserInitials = (displayName: string) => {
  // TODO: include uppercase char that comes after lowercase char
  return displayName.split(/[\s_\-.]/).reduce((prev, next) => {
    if (!next.length || prev.length > 1) {
      return prev
    }
    return `${prev}${next[0]}`
  }, '')
}

/**
 * In most places where we use profile photos, if we don't have one to show, we can just show nothing.
 * So far the only exceptions are in private messaging, search results, and subforums,
 * where we didn't like how the layout looked with that empty space.
 * So this component includes a couple fallbacks in case the user has no photo.
 */
const ProfilePhoto = ({user, noLink=false, className}: {
  user: {
    slug: string,
    profileImageId: string | null,
    displayName?: string
  }|null,
  noLink?: boolean,
  className?: string,
}) => {
  // placeholder icon, in case nothing else is available
  let imgNode = <AccountCircleIcon
    viewBox="3 3 18 18"
    className={classNames(IMG_CLASSES, "text-[36px] text-grey-400 max-sm:text-[26px]")}
  />
  
  // if for some reason we have no user, just show the placeholder icon
  if (!user) {
    return <div className={className}>
      {imgNode}
    </div>
  }
  
  if (user.profileImageId) {
    // use the profile photo if possible
    imgNode = <CloudinaryImage2
      imgProps={{q: '100', h: `${PROFILE_IMG_DIAMETER*2}`, w: `${PROFILE_IMG_DIAMETER*2}`}}
      publicId={user.profileImageId}
      className={classNames(IMG_CLASSES, "shadow-[0_0_2px_0_--alpha(var(--lw-color-grey-alpha)/25%)]")}
    />
  } else if (user.displayName) {
    // if the user has no profile photo, default to using their initials
    // TODO: instead of a single grey background, randomly assign a color
    imgNode = <div className={classNames(
      IMG_CLASSES,
      "flex items-center justify-center overflow-hidden bg-grey-400 font-sans text-[18px] text-grey-0 uppercase max-sm:text-[13px]",
    )}>
      {getUserInitials(user.displayName)}
    </div>
  }
  
  return noLink ? <div className={className}>
    {imgNode}
  </div> : <Link to={`/users/${user.slug}`} className={className}>
    {imgNode}
  </Link>
}


export default ProfilePhoto;
