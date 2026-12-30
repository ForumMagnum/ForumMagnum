import React from 'react';
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";
import Loading from "../vulcan-core/Loading";

const UsersAutoCompleteHit = ({document}: {
  document: SearchUser
}) => {
  if (document) {
    return <div className="cursor-pointer">
      <MetaInfo>
        {document.displayName}
      </MetaInfo>
      <MetaInfo>
        {document.karma} karma
      </MetaInfo>
      <MetaInfo>
        <FormatDate date={document.createdAt}/>
      </MetaInfo>
    </div>
  } else {
    return <Loading />
  }
};

export default UsersAutoCompleteHit;


