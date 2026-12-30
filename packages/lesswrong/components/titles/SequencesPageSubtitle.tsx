"use client";

import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { useLocation } from '../../lib/routeUtil';
import { getCollectionOrSequenceUrl } from '../../lib/collections/sequences/helpers';
import { HEADER_SUBTITLE_CLASSES } from '../common/HeaderSubtitle';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const SequencesPageTitleFragmentQuery = gql(`
  query SequencesPageTitle($documentId: String) {
    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...SequencesPageTitleFragment
      }
    }
  }
`);

export const SequencesPageSubtitle = () => {
  const { params: {_id} } = useLocation();
  
  const { loading, data } = useQuery(SequencesPageTitleFragmentQuery, {
    variables: { documentId: _id },
    fetchPolicy: 'cache-first',
  });
  const sequence = data?.sequence?.result;
  
  if (!sequence || loading) return null;
  return (<span className={HEADER_SUBTITLE_CLASSES}>
    <Link to={getCollectionOrSequenceUrl(sequence)}>
      {sequence.canonicalCollection?.title ?? sequence.title}
    </Link>
  </span>);
  
  // TODO: An earlier implementation of this had a special case for the core
  // collections. That special case didn't work, but maybe it's worth building
  // a version that does.
}

