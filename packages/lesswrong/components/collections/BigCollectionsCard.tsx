import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import type { CoreReadingCollection } from '../sequences/LWCoreReading';
import CloudinaryImage from "../common/CloudinaryImage";
import LinkCard from "../common/LinkCard";
import UsersName from "../users/UsersName";
import { Typography } from "../common/Typography";

const BigCollectionsCard = ({ collection, url }: {
  collection: CoreReadingCollection,
  url: string,
}) => {
  const cardContentStyle = {borderTopColor: collection.color}

  return <LinkCard className="mb-3 w-full bg-panel-default hover:shadow-collections-card-hover max-md:mr-3 max-md:max-w-[347px]" to={url}>
    <div className="flex h-[318px] flex-wrap justify-between p-5 max-md:h-auto">
      {collection.imageId && <div className="h-[271px] w-[326px] max-md:order-2 max-md:h-[90px] max-md:w-full max-md:max-w-[326px] max-md:overflow-hidden [&_img]:w-[326px] max-md:[&_img]:w-full max-md:[&_img]:max-w-[326px]">
        <CloudinaryImage publicId={collection.imageId} width={326} height={280} />
      </div>}
      <div className={classNames(
        "mb-4 ml-[33px] w-full max-w-[307px] pt-2 max-md:ml-0",
        // This color gets overwritten by a content-specific color from the database
        "border-t-4 border-grey-alpha",
      )} style={cardContentStyle}>
        <Typography variant="title">
          <Link to={url}>{collection.title}</Link>
        </Typography>
        <Typography variant="subheading" className="mb-2 type-post">
          by <UsersName documentId={collection.userId}/>
        </Typography>
        <Typography variant="body2" className="type-post">
          {collection.summary}
        </Typography>
      </div>
    </div>
  </LinkCard>
}

export default BigCollectionsCard;


