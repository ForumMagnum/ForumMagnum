import React, { useState, useCallback } from 'react';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import { getBookAnchor } from '../../lib/collections/books/helpers';
import { BooksForm } from './BooksForm';
import Loading from "../vulcan-core/Loading";
import BooksProgressBar from "./BooksProgressBar";
import SectionTitle from "../common/SectionTitle";
import SectionButton from "../common/SectionButton";
import LargeSequencesItem from "./LargeSequencesItem";
import SequencesPostsList from "./SequencesPostsList";
import { ContentItemBody } from "../contents/ContentItemBody";
import ContentStyles from "../common/ContentStyles";
import SequencesGrid from "./SequencesGrid";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { SuspenseWrapper } from '../common/SuspenseWrapper';

const BookEditQuery = gql(`
  query BooksItem($documentId: String) {
    book(input: { selector: { documentId: $documentId } }) {
      result {
        ...BookEdit
      }
    }
  }
`);

const BooksItem = ({book, canEdit}: {
  book: BookPageFragment,
  canEdit: boolean,
}) => {
  const [edit,setEdit] = useState(false);

  const { html = "" } = book.contents || {}
  const { loading, data } = useQuery(BookEditQuery, {
    variables: { documentId: book._id },
    skip: !edit,
  });
  const editableBook = data?.book?.result ?? undefined;
  
  const showEdit = useCallback(() => {
    setEdit(true);
  }, []);
  const showBook = useCallback(() => {
    setEdit(false);
  }, []);

  if (loading) {
    return <Loading />
  } else if (edit) {
    return <BooksForm
      initialData={editableBook}
      collectionId={book.collectionId}
      onSuccess={showBook}
      onCancel={showBook}
    />
  } else {
    return <div>
        <SectionTitle title={book.title} anchor={getBookAnchor(book)}>
          {canEdit && <SectionButton><a onClick={showEdit}>Edit</a></SectionButton>}
        </SectionTitle>
        {book.subtitle && <div className="mb-5 text-[20px] leading-[1.1] italic">{book.subtitle}</div>}

        <SuspenseWrapper name="BooksItemProgressBar">
          <AnalyticsContext pageElementContext="booksProgressBar">
            <BooksProgressBar book={book} />
          </AnalyticsContext>
        </SuspenseWrapper>

        {html  && <ContentStyles contentType="post" className="mt-2 mb-5">
          <ContentItemBody
            dangerouslySetInnerHTML={{__html: html}}
            description={`book ${book._id}`}
          />
        </ContentStyles>}

        {book.posts && !!book.posts.length && <div className="mr-[25px] mb-[30px] ml-5">
          <SequencesPostsList posts={book.posts} />
        </div>}

        {book.displaySequencesAsGrid && <SequencesGrid sequences={book.sequences}/>}
        <SuspenseWrapper name="BooksItemSequences">
          {!book.displaySequencesAsGrid && book.sequences.map(sequence =>
            <LargeSequencesItem key={sequence._id} sequence={sequence} showChapters={book.showChapters ?? undefined} />
          )}
        </SuspenseWrapper>
    </div>
  }
}

export default BooksItem;


