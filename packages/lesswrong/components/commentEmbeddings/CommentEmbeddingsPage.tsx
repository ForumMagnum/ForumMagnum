'use client';

import React, { useState } from 'react';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Loading from '../vulcan-core/Loading';
import CommentPool from '../comments/CommentPool/CommentPool';
import { truncatedInitialStates } from '../comments/CommentPool/standardInitialStates';
import { Typography } from '../common/Typography';
import { useCurrentUser } from '../common/withUser';
import { userIsAdmin } from '@/lib/vulcan-users/permissions';
import ErrorAccessDenied from '../common/ErrorAccessDenied';
import type { ErrorLike } from '@apollo/client';

const COMMENT_EMBEDDINGS_SEARCH_QUERY = gql(`
  query CommentEmbeddingsSearchQuery($query: String!, $scoreBias: Float) {
    CommentEmbeddingSearch(query: $query, scoreBias: $scoreBias) {
      ...CommentsListWithParentMetadata
    }
  }
`);

const COMMENT_EMBEDDINGS_SIMILARITY_SEARCH_QUERY = gql(`
  query CommentEmbeddingsSimilaritySearchQuery($commentId: String!, $scoreBias: Float) {
    CommentEmbeddingSimilaritySearch(commentId: $commentId, scoreBias: $scoreBias) {
      ...CommentsListWithParentMetadata
    }
  }
`);

interface SearchInputSectionProps {
  primaryLabel: string;
  primaryPlaceholder: string;
  primaryValue: string;
  onPrimaryChange: (value: string) => void;
  scoreBias: number;
  onScoreBiasChange: (value: number) => void;
  onSearch: () => void;
  onKeyPress: (event: React.KeyboardEvent) => void;
  buttonText: string;
  helpText: string;
  isLoading: boolean;
  primaryInputWidth?: string;
}

const SearchInputSection = ({
  primaryLabel,
  primaryPlaceholder,
  primaryValue,
  onPrimaryChange,
  scoreBias,
  onScoreBiasChange,
  onSearch,
  onKeyPress,
  buttonText,
  helpText,
  isLoading,
  primaryInputWidth,
}: SearchInputSectionProps) => {
  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <TextField
          className={primaryInputWidth === 'full' ? "min-w-[300px] flex-1" : "w-[300px]"}
          label={primaryLabel}
          placeholder={primaryPlaceholder}
          value={primaryValue}
          onChange={(e) => onPrimaryChange(e.target.value)}
          onKeyPress={onKeyPress}
          variant="outlined"
          fullWidth={primaryInputWidth === 'full'}
          InputLabelProps={{
            className: "bg-default px-1",
          }}
        />
        <TextField
          className="w-[150px]"
          label="Score Bias"
          type="number"
          value={scoreBias}
          onChange={(e) => onScoreBiasChange(parseFloat(e.target.value) || 0)}
          onKeyPress={onKeyPress}
          variant="outlined"
          InputLabelProps={{
            className: "bg-default px-1",
          }}
        />
        <Button
          className="h-9"
          variant="contained"
          color="primary"
          onClick={onSearch}
          disabled={!primaryValue.trim() || isLoading}
        >
          {buttonText}
        </Button>
      </div>
      <Typography variant="body2" className="text-[0.875rem] text-grey-600">
        {helpText}
      </Typography>
    </div>
  );
};

interface SearchResultsProps {
  comments: Array<CommentsListWithParentMetadata>;
  loading: boolean;
  error?: ErrorLike | null;
  hasSearched: boolean;
  noResultsMessage: string;
}

const SearchResults = ({
  comments,
  loading,
  error,
  hasSearched,
  noResultsMessage,
}: SearchResultsProps) => {
  return (
    <div className="mt-6">
      {error && (
        <Typography variant="body1" className="mb-4 text-error-main">
          Error: {error.message}
        </Typography>
      )}

      {loading && (
        <div className="flex justify-center p-8">
          <Loading />
        </div>
      )}

      {!loading && hasSearched && comments.length === 0 && (
        <div className="p-8 text-center text-grey-600">
          <Typography variant="body2">
            {noResultsMessage}
          </Typography>
        </div>
      )}

      {!loading && comments.length > 0 && (
        <div>
          <Typography variant="body2" className="mb-4">
            Found {comments.length} result{comments.length !== 1 ? 's' : ''}
          </Typography>
          {comments.map(comment => (
            <div key={comment._id} className="mb-4">
              <CommentPool
                treeOptions={{
                  condensed: false,
                  post: comment.post ?? undefined,
                  tag: comment.tag ?? undefined,
                  showPostTitle: true,
                }}
                comments={[comment]}
                getInitialStates={truncatedInitialStates}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const CommentEmbeddingsPage = () => {
  const currentUser = useCurrentUser();
  
  // Text search state
  const [searchQuery, setSearchQuery] = useState('');
  const [scoreBias, setScoreBias] = useState<number>(0);
  const [executeSearch, setExecuteSearch] = useState(false);
  const [searchVariables, setSearchVariables] = useState<{ query: string; scoreBias: number } | null>(null);

  // Similarity search state
  const [commentId, setCommentId] = useState('');
  const [similarityScoreBias, setSimilarityScoreBias] = useState<number>(0);
  const [executeSimilaritySearch, setExecuteSimilaritySearch] = useState(false);
  const [similaritySearchVariables, setSimilaritySearchVariables] = useState<{ commentId: string; scoreBias: number } | null>(null);

  // Text search query
  const { data, loading, error } = useQuery(COMMENT_EMBEDDINGS_SEARCH_QUERY, {
    variables: searchVariables ?? { query: '', scoreBias: 0 },
    skip: !executeSearch,
  });

  // Similarity search query
  const { data: similarityData, loading: similarityLoading, error: similarityError } = useQuery(COMMENT_EMBEDDINGS_SIMILARITY_SEARCH_QUERY, {
    variables: similaritySearchVariables ?? { commentId: '', scoreBias: 0 },
    skip: !executeSimilaritySearch,
  });

  if (!userIsAdmin(currentUser)) {
    return <ErrorAccessDenied explanation='You must be an admin to search comments by embedding' />;
  }

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setSearchVariables({ query: searchQuery, scoreBias });
      setExecuteSearch(true);
      // Clear similarity search when doing text search
      setExecuteSimilaritySearch(false);
    }
  };

  const handleSimilaritySearch = () => {
    if (commentId.trim()) {
      setSimilaritySearchVariables({ commentId, scoreBias: similarityScoreBias });
      setExecuteSimilaritySearch(true);
      // Clear text search when doing similarity search
      setExecuteSearch(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      handleSearch();
    }
  };

  const handleSimilarityKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      handleSimilaritySearch();
    }
  };

  const comments = data?.CommentEmbeddingSearch ?? [];
  const similarComments = similarityData?.CommentEmbeddingSimilaritySearch ?? [];

  return (
    <div className="mx-auto my-0 max-w-[1200px] p-6">
      <Typography variant="display2" className="mb-6">
        Comment Embeddings Search
      </Typography>

      <SearchInputSection
        primaryLabel="Search Query"
        primaryPlaceholder="Enter your search query..."
        primaryValue={searchQuery}
        onPrimaryChange={setSearchQuery}
        scoreBias={scoreBias}
        onScoreBiasChange={setScoreBias}
        onSearch={handleSearch}
        onKeyPress={handleKeyPress}
        buttonText="Search"
        helpText="Search for comments using semantic similarity. The score bias adjusts the relevance threshold."
        isLoading={loading}
        primaryInputWidth="full"
      />

      <SearchResults
        comments={comments}
        loading={loading}
        error={error}
        hasSearched={executeSearch}
        noResultsMessage="No comments found for your search query."
      />

      <div className="mt-10 mb-6 border-t border-grey-300 pt-6">
        <Typography variant="display1" className="mb-4">
          Find Similar Comments
        </Typography>

        <SearchInputSection
          primaryLabel="Comment ID"
          primaryPlaceholder="Enter a comment ID..."
          primaryValue={commentId}
          onPrimaryChange={setCommentId}
          scoreBias={similarityScoreBias}
          onScoreBiasChange={setSimilarityScoreBias}
          onSearch={handleSimilaritySearch}
          onKeyPress={handleSimilarityKeyPress}
          buttonText="Find Similar"
          helpText="Find comments similar to a specific comment by entering its ID."
          isLoading={similarityLoading}
          primaryInputWidth="fixed"
        />

        <SearchResults
          comments={similarComments}
          loading={similarityLoading}
          error={similarityError}
          hasSearched={executeSimilaritySearch}
          noResultsMessage="No similar comments found."
        />
      </div>
    </div>
  )
}

export default CommentEmbeddingsPage;
