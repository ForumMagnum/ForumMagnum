import { gql } from "@/lib/generated/gql-codegen";

export const LibraryReadingListItemsFragment = gql(`
  fragment LibraryReadingListItemsFragment on LibraryReadingListItem {
    _id
    itemId
    stage
    order
    deleted
    kind
    title
    url
    minutes
    author
    img
    hue
  }
`);
