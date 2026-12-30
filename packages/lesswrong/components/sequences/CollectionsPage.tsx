import React, { useState, useCallback, useMemo } from 'react';
import { userCanDo, userOwns } from '../../lib/vulcan-users/permissions';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { Link } from '../../lib/reactRouterWrapper';
import { useCurrentUser } from '../common/withUser';
import SingleColumnSection from '../common/SingleColumnSection';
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

const CollectionsEditFragmentQuery = gql(`
  query CollectionsEdit($documentId: String) {
    collection(input: { selector: { documentId: $documentId } }) {
      result {
        ...CollectionsEditFragment
      }
    }
  }
`);

const SECTION_CLASSES = "relative z-single-column-section mx-auto mb-[50px] max-w-[837px] bg-page-active-area-background p-9 md:w-[650px] min-[1030px]:w-[780px] min-[1100px]:w-[837px]";

const CollectionsPage = ({documentId}: {
  documentId: string,
}) => {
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
      <div className="relative p-8 max-md:-mx-2 max-md:-mt-[50px] max-md:pt-[70px]">
      <ToCColumn
        tableOfContents={<div className="pr-2.5">
          <CollectionTableOfContents collection={document}/>
        </div>}
      >
        <div className={SECTION_CLASSES}>
          {collection.title && <Typography variant="display3" className="mt-0 border-t-4 pt-2.5 font-header leading-none font-bold uppercase">{collection.title}</Typography>}

          {canEdit && <SectionButton><a onClick={showEdit}>Edit</a></SectionButton>}

          <ContentStyles contentType="post" className="mt-[30px] mb-[25px] max-w-[700px] leading-[1.25]">
            {html && <ContentItemBody dangerouslySetInnerHTML={{__html: html}} description={`collection ${document._id}`}/>}
          </ContentStyles>

          {!collection.hideStartReadingButton &&
            <ButtonUntyped
              className="bg-panel-darken05 font-sans text-[14px] font-medium"
              component={Link} to={document.firstPageLink}
            >
              {startedReading ? "Continue Reading" : "Start Reading"}
            </ButtonUntyped>
          }
        </div>
        <div>
          {collection.books?.map(book => <div className={SECTION_CLASSES} key={`collectionsPage${book?._id}`}>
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


