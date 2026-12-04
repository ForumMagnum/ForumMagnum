import React from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import Loading from '../vulcan-core/Loading';
import ErrorMessage from '../common/ErrorMessage';
import EmailPreview from '../notifications/EmailPreview';
import { EmailPreviewQuery } from '../notifications/EmailPreviewQuery';

export const CurationEmailPreview = ({postId}: {
  postId: string,
}) => {
  const { data, loading, error } = useQuery(EmailPreviewQuery, {
    variables: { postId },
    ssr: false,
  });

  if (loading) return <Loading/>;
  if (error) return <ErrorMessage message={error.message}/>;

  const email = data?.EmailPreview?.[0];
  if (!email) return <ErrorMessage message="No curation email preview was returned for this post"/>;

  return <EmailPreview email={email}/>;
}

export default CurationEmailPreview;
