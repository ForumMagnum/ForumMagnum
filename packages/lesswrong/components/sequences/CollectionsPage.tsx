import React, { useState, useCallback, useMemo } from 'react';
import { userCanDo, userOwns } from '../../lib/vulcan-users/permissions';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { Link } from '../../lib/reactRouterWrapper';
import { useCurrentUser } from '../common/withUser';
import SingleColumnSection, { SECTION_WIDTH } from '../common/SingleColumnSection';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { BooksForm } from './BooksForm';
import Loading from "../vulcan-core/Loading";
import CollectionsEditForm from "./CollectionsEditForm";
import BooksItem from "./BooksItem";
import SectionFooter from "../common/SectionFooter";
import SectionButton from "../common/SectionButton";
import { ContentItemBody } from "../contents/ContentItemBody";
import { Typography } from "../common/Typography";
import ContentStyles from "../common/ContentStyles";
import ErrorBoundary from "../common/ErrorBoundary";
import CollectionTableOfContents from "./CollectionTableOfContents";
import ToCColumn from "../posts/TableOfContents/ToCColumn";
import { CollectionsPageFragmentQuery } from './queries';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const CollectionsEditFragmentQuery = gql(`
  query CollectionsEdit($documentId: String) {
    collection(input: { selector: { documentId: $documentId } }) {
      result {
        ...CollectionsEditFragment
      }
    }
  }
`);

const PADDING = 36
const COLLECTION_WIDTH = SECTION_WIDTH + (PADDING * 2)

const styles = defineStyles('CollectionsPage', (theme: ThemeType) => ({
  root: {
    padding: 32,
    position: "relative",
    [breakpoints.down('sm')]: {
      paddingTop: 70,
      marginTop: -50,
      marginLeft: -8,
      marginRight: -8
    },
    [breakpoints.down('xs')]: {
      padding: "66px 8px 16px",
    }
  },
  section: {
    marginBottom: 50,
    background: theme.palette.background.pageActiveAreaBackground,
    borderRadius: theme.borderRadius.default,
    padding: PADDING,
    [breakpoints.down('xs')]: {
      padding: 20,
      marginBottom: 24,
    },
    maxWidth: COLLECTION_WIDTH,
    marginLeft: "auto",
    marginRight: "auto",
    position: "relative",
    zIndex: theme.zIndexes.singleColumnSection,
    ["@media (min-width: 960px)"]: {
      width: 650
    },
    ["@media (min-width: 1030px)"]: {
      width: 780
    },
    ["@media (min-width: 1100px)"]: {
      // HACK
      width: COLLECTION_WIDTH
    }
  },
  startReadingButton: {
    background: theme.palette.buttons.startReadingButtonBackground,
    fontWeight: 500,
    fontSize: "14px",
    fontFamily: theme.typography.commentStyle.fontFamily
  },
  title: {
    ...theme.typography.headerStyle,
    fontWeight: "bold",
    textTransform: "uppercase",
    borderTopStyle: "solid",
    borderTopWidth: 4,
    paddingTop: 12,
    [breakpoints.down('xs')]: {
      fontSize: "clamp(24px, 7vw, 32px)",
      lineHeight: 1.1,
      textWrap: "balance",
    },
    lineHeight: 1,
    marginTop: 0,
  },
  description: {
    marginTop: 24,
    marginBottom: 24,
    lineHeight: 1.45,
    maxWidth: 700,
  },
  tocWrapper: {
    paddingRight: 10,
  },
}));

const CollectionsPage = ({documentId}: {
  documentId: string,
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const [edit, setEdit] = useState(false);
  const [addingBook, setAddingBook] = useState(false);
  const { loading, data } = useQuery(CollectionsPageFragmentQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.collection?.result;

  const { data: editData } = useQuery(CollectionsEditFragmentQuery, {
    variables: { documentId: documentId },
    skip: !edit,
  });

  const editDocument = useMemo(() => {
    const result = editData?.collection?.result;
    if (!result) return result;

    return {
      ...result,
      createdAt: new Date(result.createdAt),
    }
  }, [editData?.collection?.result]);

  const showEdit = useCallback(() => {
    setEdit(true);
  }, []);
  const showCollection = useCallback(() => {
    setEdit(false);
  }, []);
  if (loading || !document || (edit && !editDocument)) {
    return <Loading />;
  } else if (edit && editDocument) {
    return <CollectionsEditForm
      initialData={editDocument}
      successCallback={showCollection}
      cancelCallback={showCollection}
    />
  } else {
    const startedReading = false; //TODO: Check whether user has started reading sequences
    const collection = document;
    const canEdit = userCanDo(currentUser, 'collections.edit.all') || (userCanDo(currentUser, 'collections.edit.own') && userOwns(currentUser, collection))
    const { html = "" } = collection.contents || {}
    
    // Workaround: MUI Button takes a component option and passes extra props to
    // that component, but has a type signature which fails to include the extra
    // props
    const ButtonUntyped = Button as any;
    
    // hidden wordcount logged for admin convenience 
    // we don't show to users because it'd be too intimidating
    // (more info in BooksProgressBar for users)
    // const posts = collection.books?.flatMap(book => book?.sequences.flatMap(sequence => sequence.chapters?.flatMap(chapter => chapter?.posts)))
    // this shouldn't be enabled in production
    // const wordCount = posts.reduce((i, post) => i + (post?.contents?.wordCount || 0), 0)
    // // eslint-disable-next-line no-console
    // console.log(`${wordCount.toLocaleString()} words`)

    return (<ErrorBoundary>
      <div className={classes.root}>
      <ToCColumn
        tableOfContents={<div className={classes.tocWrapper}>
          <CollectionTableOfContents collection={document}/>
        </div>}
      >
        <div className={classes.section}>
          {collection.title && <Typography variant="display3" className={classes.title}>{collection.title}</Typography>}

          {canEdit && <SectionButton><a onClick={showEdit}>Edit</a></SectionButton>}

          <ContentStyles contentType="post" className={classes.description}>
            {html && <ContentItemBody dangerouslySetInnerHTML={{__html: html}} description={`collection ${document._id}`}/>}
          </ContentStyles>

          {!collection.hideStartReadingButton &&
            <ButtonUntyped
              className={classes.startReadingButton}
              component={Link} to={document.firstPageLink}
            >
              {startedReading ? "Continue Reading" : "Start Reading"}
            </ButtonUntyped>
          }
        </div>
        <div>
          {collection.books?.map(book => <div className={classes.section} key={`collectionsPage${book?._id}`}>
            <BooksItem key={book?._id} book={book} canEdit={canEdit} />
          </div>)}
        </div>
        
        {canEdit && <SectionFooter>
          <SectionButton>
            <a onClick={() => setAddingBook(true)}>Add Book</a>
          </SectionButton>
        </SectionFooter>}
        {addingBook && <SingleColumnSection>
          <BooksForm
            collectionId={collection._id}
            onSuccess={() => setAddingBook(false)}
            onCancel={() => setAddingBook(false)}
          />
        </SingleColumnSection>}
      </ToCColumn>
      
    </div></ErrorBoundary>);
  }
}

export default CollectionsPage



