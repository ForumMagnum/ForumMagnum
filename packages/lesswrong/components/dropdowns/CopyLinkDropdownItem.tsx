import React from 'react';
import DropdownItem from './DropdownItem';
import { useMessages } from '../common/withMessages';

const CopyLinkDropdownItem = ({path}: {
  path: string,
}) => {
  const { flash } = useMessages();

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.origin + path).then(
      () => flash("Link copied to clipboard"),
      () => flash("Failed to copy link"),
    );
  };

  return (
    <DropdownItem
      title="Copy link"
      icon="Link"
      onClick={copyLink}
    />
  );
};

export default CopyLinkDropdownItem;
