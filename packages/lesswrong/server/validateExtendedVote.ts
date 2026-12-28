import { z } from "zod";
import fromPairs from "lodash/fromPairs";
import { reactBallotAxes, reactBallotStandaloneReactions } from "@/lib/voting/constants";
import { namesAttachedReactionsByName } from "@/lib/voting/reactions";
import { isValidVoteType } from "@/lib/voting/voteTypes";
import type { VotingSystemName } from "@/lib/voting/votingSystemNames";

const voteTypeSchema = z.string().refine(isValidVoteType, "Invalid vote type");

const reactsVoteSchema = z.array(z.object({
  react: z.string().refine(reactName => Object.hasOwn(namesAttachedReactionsByName, reactName), "Unrecognized reaction"),
  vote: z.enum(["created", "seconded", "disagreed"]),
  quotes: z.array(z.string()).optional(),
}));

const extendedVoteSchemas: Record<VotingSystemName, z.ZodObject|null> = {
  default: null,
  twoAxis: z.object({
    agreement: voteTypeSchema.optional(),
  }),
  namesAttachedReactions: z.object({
    agreement: voteTypeSchema.optional(),
    reacts: reactsVoteSchema.optional(),
  }),
  reactionsAndLikes: z.object({
    reacts: reactsVoteSchema.optional(),
  }),
  reactsBallot: z.object({
    ...fromPairs(reactBallotAxes.map(({ name }) => [name, voteTypeSchema.optional()])),
    ...fromPairs(reactBallotStandaloneReactions.map(({ name }) => [name, z.boolean().optional()])),
  }),
};

/**
 * Checks an extended vote as received from a client, which can be any JSON,
 * before it is stored. Throws if it isn't a well-formed vote for the voting
 * system. Otherwise returns it with unrecognized fields removed.
 */
export function validateExtendedVote(votingSystemName: VotingSystemName, extendedVote: unknown) {
  const schema = extendedVoteSchemas[votingSystemName];
  if (!schema || extendedVote === null || extendedVote === undefined) {
    return null;
  }
  const result = schema.safeParse(extendedVote);
  if (!result.success) {
    throw new Error(`Invalid vote: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}
