import { TupleSet, UnionOf } from "../utils/typeGuardUtils";

export const votingSystemNames = new TupleSet([
  'default',
  'twoAxis',
  'namesAttachedReactions',
  'reactionsAndLikes',
  'reactsBallot',
] as const);

export type VotingSystemName = UnionOf<typeof votingSystemNames>;
