import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames';
import type { CoreReadingCollection } from '../sequences/LWCoreReading';
import LinkCard from "../common/LinkCard";
import CloudinaryImage from "../common/CloudinaryImage";
import UsersName from "../users/UsersName";
import { Typography } from "../common/Typography";

const CollectionsCard = ({ collection, url, mergeTitle=false }: {
  collection: CoreReadingCollection,
  url: string,
  mergeTitle?: boolean,
}) => {
  const cardContentStyle = {borderTopColor: collection.color}

  return <LinkCard className="mr-3 mb-3 w-full max-w-[347px] bg-panel-default hover:shadow-collections-card-hover" to={url}>
    <div className="flex h-[315px] flex-col flex-wrap justify-between p-5 max-md:h-auto max-sm:h-auto max-sm:p-2.5">
      <div className={classNames(
        "pt-3",
        // This gets overwritten by a color from the DB
        "border-t-4 border-grey-alpha",
      )} style={cardContentStyle}>
        {collection.imageId && <div className={classNames(
          "relative mr-[15px] sm:hidden [&_img]:h-[41px] [&_img]:w-[50px]",
          // Used only on XS screens
          "float-left",
        )}>
          <CloudinaryImage
            publicId={collection.imageId}
            width={50}
            height={41}
          />
        </div>}
        <Typography variant="title" className={classNames(mergeTitle && "mr-2.5 inline")}>
          <Link to={url}>{collection.title}</Link>
        </Typography>
        <Typography variant="subheading" className="mb-2 inline-block type-post">
          by <UsersName documentId={collection.userId}/>
        </Typography>
        <Typography variant="body2" className="type-post">
          {collection.summary}
        </Typography>
      </div>
      {collection.imageId && <div className="max-sm:hidden [&_img]:w-[307px] max-md:[&_img]:w-full max-md:[&_img]:max-w-[307px] max-md:[&_img]:overflow-hidden">
        <CloudinaryImage publicId={collection.imageId} width={307} height={86} />
      </div>}
    </div>
  </LinkCard>
}

export default CollectionsCard;


