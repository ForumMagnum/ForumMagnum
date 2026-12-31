import { accessFilterMultiple, getDenormalizedCountOfReferencesGetValue } from './utils/schemaUtils';
import { getWithLoader } from './loaders';
import GraphQLJSON from '@/lib/vendor/graphql-type-json';

export type PermissionResult = {
  fail: false,
  reason?: never
} | {
  fail: true,
  reason: string
}

export interface CollectionVoteOptions {
  timeDecayScoresCronjob: boolean,
  userCanVoteOn?: (
    user: DbUser,
    document: DbVoteableType,
    voteType: string|null,
    extendedVote: any,
    context: ResolverContext,
  ) => PermissionResult|Promise<PermissionResult>,
}


export const currentUserVoteResolver = <N extends CollectionNameString>({ field, currentUserField, join }: SqlResolverArgs<N>) => join({
  table: "Votes",
  type: "left",
  on: {
    userId: currentUserField("_id"),
    documentId: field("_id"),
    cancelled: "FALSE",
  },
  resolver: (votesField) => votesField("voteType"),
});

export const currentUserExtendedVoteResolver = <N extends CollectionNameString>({ field, currentUserField, join }: SqlResolverArgs<N>) => join({
  table: "Votes",
  type: "left",
  on: {
    userId: currentUserField("_id"),
    documentId: field("_id"),
    cancelled: "FALSE",
  },
  resolver: (votesField) => votesField("extendedVoteType"),
});

export const DEFAULT_CURRENT_USER_VOTE_FIELD = {
  graphql: {
    outputType: "String",
    canRead: ["guests"],
    resolver: async (document, args, context) => {
      const votes = await getCurrentUserVotes(document, context);
      if (!votes.length) return null;
      return votes[0].voteType ?? null;
    },
    sqlResolver: currentUserVoteResolver,
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

export const DEFAULT_CURRENT_USER_EXTENDED_VOTE_FIELD = {
  graphql: {
    outputType: "JSON",
    canRead: ["guests"],
    resolver: async (document, args, context) => {
      const votes = await getCurrentUserVotes(document, context);
      if (!votes.length) return null;
      return votes[0].extendedVoteType || null;
    },
    sqlResolver: currentUserExtendedVoteResolver,
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

// This has an inlined collection name in the `getValue` filter function, so unfortunately it needs to be a function.
export function defaultVoteCountField<N extends VoteableCollectionName>(collectionName: N) {
  const filterFn = (vote: DbVote) => !vote.cancelled && vote.voteType !== "neutral" && vote.collectionName === collectionName;

  const fieldSpec = {
    database: {
      type: "DOUBLE PRECISION",
      defaultValue: 0,
      denormalized: true,
      canAutoDenormalize: true,
      canAutofillDefault: true,
      getValue: getDenormalizedCountOfReferencesGetValue({
        collectionName: collectionName,
        fieldName: "voteCount",
        foreignCollectionName: "Votes",
        foreignFieldName: "documentId",
        filterFn,
      }),
      nullable: false,
    },
    graphql: {
      outputType: "Float!",
      canRead: ["guests"],
      onCreate: () => 0,
      countOfReferences: {
        foreignCollectionName: "Votes",
        foreignFieldName: "documentId",
        filterFn,
        resyncElastic: false,
      },
      validation: {
        optional: true,
      },
    },
  } satisfies CollectionFieldSpecification<N>;

  return fieldSpec;
}

export const DEFAULT_BASE_SCORE_FIELD = {
  database: {
    type: "DOUBLE PRECISION",
    defaultValue: 0,
    canAutofillDefault: true,
    nullable: false,
  },
  graphql: {
    outputType: "Float!",
    canRead: ["guests"],
    filterable: true,
    validation: {
      optional: true,
    },
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

export const DEFAULT_EXTENDED_SCORE_FIELD = {
  database: {
    type: "JSONB",
    nullable: true,
  },
  graphql: {
    outputType: GraphQLJSON,
    canRead: ["guests"],
    validation: {
      optional: true,
    },
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

export const DEFAULT_SCORE_FIELD = {
  database: {
    type: "DOUBLE PRECISION",
    defaultValue: 0,
    canAutofillDefault: true,
    nullable: false,
  },
  graphql: {
    outputType: "Float!",
    canRead: ["guests"],
    validation: {
      optional: true,
    },
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

export const DEFAULT_INACTIVE_FIELD = {
  database: {
    type: "BOOL",
    defaultValue: false,
    canAutofillDefault: true,
    nullable: false,
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

// Tabs opened before the client stopped using these fields still query them, and
// a query fails entirely if it has a field that isn't in the schema.
// TODO: Once those tabs are gone, make the fields that use this database-only.
export function hiddenFromApi<T extends CollectionFieldSpecification<VoteableCollectionName> & {graphql: object}>(field: T) {
  return {
    ...field,
    graphql: { ...field.graphql, canRead: [], forceIncludeInExecutableSchema: true },
  };
}

export const DEFAULT_AF_BASE_SCORE_FIELD = {
  database: {
    type: "DOUBLE PRECISION",
    nullable: true,
  },
  graphql: {
    outputType: "Float",
    canRead: ["guests"],
    validation: {
      optional: true,
    },
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

export const DEFAULT_AF_EXTENDED_SCORE_FIELD = {
  database: {
    type: "JSONB",
    nullable: true,
  },
  graphql: {
    outputType: GraphQLJSON,
    canRead: ["guests"],
    validation: {
      optional: true,
    },
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

export const DEFAULT_AF_VOTE_COUNT_FIELD = {
  database: {
    type: "DOUBLE PRECISION",
    nullable: true,
  },
  graphql: {
    outputType: "Float",
    canRead: ["guests"],
    validation: {
      optional: true,
    },
  },
} satisfies CollectionFieldSpecification<VoteableCollectionName>;

const postOrCommentIsAf = (_user: DbUser|null, document: DbPost|DbComment) => document.af;

// AF votes are also recorded on non-AF posts and comments. Exposing their totals
// would reveal information about who voted.
export function onlyReadableOnAf<T extends CollectionFieldSpecification<"Posts"|"Comments"> & {graphql: object}>(field: T) {
  return {
    ...field,
    graphql: { ...field.graphql, canRead: [postOrCommentIsAf] },
  };
}

export async function getCurrentUserVotes<T extends DbVoteableType>(document: T, context: ResolverContext): Promise<Partial<DbVote>[]> {
  const { Votes, currentUser } = context;
  if (!currentUser) return [];
  const votes = await getWithLoader(context, Votes,
    `votesByUser${currentUser._id}`,
    {
      userId: currentUser._id,
      cancelled: false,
    },
    "documentId", document._id
  );
  
  if (!votes.length) return [];
  return await accessFilterMultiple(currentUser, 'Votes', votes, context);
}

export async function getAllVotes<T extends DbVoteableType>(document: T, context: ResolverContext): Promise<Partial<DbVote>[]> {
  const { Votes, currentUser } = context;
  const votes = await getWithLoader(context, Votes,
    "votesByDocument",
    {
      cancelled: false,
    },
    "documentId", document._id
  );
  
  if (!votes.length) return [];
  return await accessFilterMultiple(currentUser, 'Votes', votes, context);
}
