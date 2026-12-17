import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { Chip, type ChipStyles } from '@/components/widgets/Chip';
import Loading from "../vulcan-core/Loading";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { getClassName } from '@/lib/jssStyles';

export const UsersProfileQuery = gql(`
  query SingleUsersItem($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UsersProfile
      }
    }
  }
`);

const styles = defineStyles('SingleUsersItem', (theme: ThemeType) => ({
  chip: {
    marginLeft: 4,
    marginRight: 4,
    marginBottom: 4,
    maxWidth: '100%',
    height: 'auto',
    backgroundColor: theme.palette.greyAlpha(.05),
    [`& .${getClassName<ChipStyles>("Chip", "label")}`]: {
      whiteSpace: 'normal',
      overflowWrap: 'anywhere',
      paddingTop: 3,
      paddingBottom: 3,
    },
  },
  wrapper: {
    display: 'flex',
    flexWrap: 'wrap',
  },
}), { stylePriority: 1 });

export type SingleUsersItemStyles = typeof styles;

const SingleUsersItem = ({userId, removeItem}: {
  userId: string,
  removeItem: (id: string) => void,
}) => {
  const classes = useStyles(styles);
  const { loading, data } = useQuery(UsersProfileQuery, {
    variables: { documentId: userId },
  });
  const document = data?.user?.result;

  if (document && !loading) {
    return <span className="search-results-users-item users-item">
      <Chip
        onDelete={() => removeItem(document._id)}
        className={classes.chip}
        label={document.displayName}
      />
    </span>
  } else {
    return <Loading />
  }
};

export default SingleUsersItem;


