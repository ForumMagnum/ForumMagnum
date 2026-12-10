import { CollectionViewSet } from '@/lib/views/collectionViewSet';

declare global {
  interface ApiRateLimitBucketsViewTerms extends ViewTermsBase {
    view: ApiRateLimitBucketsViewName
    // Add your view terms here
  }
}

// Define your view functions here

export const ApiRateLimitBucketsViews = new CollectionViewSet('ApiRateLimitBuckets', {
  // Add your view functions here
});
