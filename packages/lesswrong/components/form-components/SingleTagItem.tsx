import React from 'react';
import classNames from 'classnames';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import ForumIcon from "../common/ForumIcon";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { tagChipStyles } from '@/components/tagging/tagChipStyles';

export const TagBasicInfoQuery = gql(`
  query SingleTagItem($documentId: String) {
    tag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagBasicInfo
      }
    }
  }
`);

const styles = defineStyles('SingleTagItem', (theme: ThemeType) => ({
  tag: {
    display: 'inline-flex',
    alignItems: 'baseline',
    columnGap: 4,
    cursor: 'default'
  },
  removeTag: {
    background: 'transparent',
    color: 'inherit',
    position: 'relative',
    minWidth: 15,
    '&:hover': {
      opacity: 0.5
    },
    '& svg': {
      position: 'absolute',
      top: -10,
      left: 2,
      width: 13,
      height: 13,
    },
  },
}), { stylePriority: -1 });

const SingleTagItem = ({documentId, onDelete, className}: {
  documentId: string,
  onDelete: (id: string) => void,
  className?: string,
}) => {
  const classes = useStyles(styles);
  const tagChipClasses = useStyles(tagChipStyles);
  const { loading, data } = useQuery(TagBasicInfoQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.tag?.result;

  if (loading) {
    return <Loading />
  }

  if (document) {
    return <div className={classNames(tagChipClasses.tag, classes.tag, className)}>
      {document.name}
      <button className={classes.removeTag} onClick={() => onDelete(document._id)}>
        <ForumIcon icon="Close" />
      </button>
    </div>
  }

  return null
};

export default SingleTagItem;
