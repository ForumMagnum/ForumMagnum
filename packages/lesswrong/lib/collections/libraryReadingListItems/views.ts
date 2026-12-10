import type { ApolloClient } from '@apollo/client';
import { CollectionViewSet } from '@/lib/views/collectionViewSet';

declare global {
  interface LibraryReadingListItemsViewTerms extends ViewTermsBase {
    view: LibraryReadingListItemsViewName
  }
}

function myLibraryReadingList(terms: LibraryReadingListItemsViewTerms, _: ApolloClient, context: ResolverContext) {
  if (!context.currentUser) {
    throw new Error("Cannot view your reading list when not logged in");
  }
  return {
    selector: { userId: context.currentUser._id, deleted: false },
    options: { sort: { order: 1 } },
  };
}

export const LibraryReadingListItemsViews = new CollectionViewSet('LibraryReadingListItems', {
  myLibraryReadingList,
});
