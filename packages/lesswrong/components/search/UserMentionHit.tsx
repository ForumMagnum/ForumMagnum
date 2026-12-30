import React from "react"
import classNames from 'classnames';
import FormatDate from "../common/FormatDate";
import MetaInfo from "../common/MetaInfo";

const USER_HIT_LABEL_CLASSES = classNames(
  "mx-2 inline text-[1rem] text-grey-600",
  // To properly switch color on item being selected
  "[.ck-on_&]:text-inherit",
);

const UserMentionHit = ({hit}: {
  hit: SearchUser,
}) => {
  const icon = "👤";
  return <span className="text-inherit">
    {icon} <span>{hit.displayName}</span>
    <MetaInfo className={classNames(USER_HIT_LABEL_CLASSES, "type-body2")}>
      <FormatDate date={hit.createdAt} tooltip={false}/>
    </MetaInfo>
    <MetaInfo className={classNames(USER_HIT_LABEL_CLASSES, "type-body2")}>
      {hit.karma || 0} karma
    </MetaInfo>
  </span>
}

export default UserMentionHit;
