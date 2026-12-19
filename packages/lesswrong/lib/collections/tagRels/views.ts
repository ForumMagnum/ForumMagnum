import { CollectionViewSet } from '../../../lib/views/collectionViewSet';

declare global {
  interface TagRelsViewTerms extends ViewTermsBase {
    view: TagRelsViewName | 'default'
    tagId?: string
    postId?: string
  }
}

function defaultView(terms: TagRelsViewTerms) {
  return {
    selector: {
      deleted: false,
      baseScore: {$gt: 0},
    },
    options: {
      sort: {baseScore: -1},
    },
  };
}

function postsWithTag(terms: TagRelsViewTerms) {
  return {
    selector: {
      tagId: terms.tagId,
    },
  }
}

function tagsOnPost(terms: TagRelsViewTerms) {
  return {
    selector: {
      postId: terms.postId,
    },
  }
}

export const TagRelsViews = new CollectionViewSet('TagRels', {
  postsWithTag,
  tagsOnPost
}, defaultView);
