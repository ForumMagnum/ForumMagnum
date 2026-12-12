import type { ForumTypeString } from '@/lib/instanceSettings';
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { getSiteUrl } from '../../lib/vulcan-lib/utils';
import { EmailTokens } from '../../server/collections/emailTokens/collection';
import { randomSecret } from '../../lib/random';
import Users from '../../server/collections/users/collection';
import { siteNameWithArticleSetting } from '../../lib/instanceSettings';
import gql from 'graphql-tag';
import { updateEmailToken } from '../collections/emailTokens/mutations';
import { updateUser } from '../collections/users/mutations';
import type { EmailTokenResult } from '@/components/users/EmailTokenResult';
import type { EmailVerified } from '@/components/osai/EmailVerified';
import { userEmailAddressIsVerified } from '@/lib/collections/users/helpers';
import UsersRepo from '../repos/UsersRepo';
import { createPasswordHash, validatePassword } from '../vulcan-lib/apollo-server/passwordHelpers';
import { invalidateLoginTokensFor } from '../vulcan-lib/apollo-server/authentication';
import { sendRequestedOsaiUpdates } from '../osaiUpdates';

type emailTokenResultComponents = {
  EmailTokenResult: typeof EmailTokenResult,
  EmailVerified: typeof EmailVerified,
};

export type EmailTokenResultComponentName = keyof emailTokenResultComponents;

const PASSWORD_RESET_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export class EmailTokenType<T extends EmailTokenResultComponentName> {
  name: DbEmailTokens['tokenType']
  onUseAction: (user: DbUser, params: any, args: any, context: ResolverContext) => Promise<ComponentProps<emailTokenResultComponents[T]>>
  resultComponentName: T
  reusable: boolean
  path: string
  /** If set, tokens of this type can't be used once they're older than this */
  maxAgeMs: number | null
  
  constructor({ name, onUseAction, resultComponentName, reusable=false, path = "emailToken", maxAgeMs = null }: {
    name: DbEmailTokens['tokenType'],
    onUseAction: (user: DbUser, params: any, args: any, context: ResolverContext) => Promise<ComponentProps<emailTokenResultComponents[T]>>,
    resultComponentName: T,
    reusable?: boolean,
    path?: string,
    maxAgeMs?: number | null,
  }) {
    if(!name || !onUseAction || !resultComponentName)
      throw new Error("EmailTokenType: missing required argument");
    
    this.name = name;
    this.onUseAction = onUseAction;
    this.resultComponentName = resultComponentName;
    this.reusable = reusable;
    this.path = path;
    this.maxAgeMs = maxAgeMs;
  }
  
  generateToken = async (userId: string) => {
    if (!userId) throw new Error("Missing required argument: userId");

    const token = randomSecret();
    await EmailTokens.rawInsert({
      token: token,
      tokenType: this.name,
      userId: userId,
      usedAt: null,
      params: null,
    });
    return token;
  }

  generateLink = async (userId: string, forumType: ForumTypeString) => {
    if (!userId) throw new Error("Missing required argument: userId");

    const token = await this.generateToken(userId);
    const prefix = getSiteUrl(forumType).slice(0,-1);
    return `${prefix}/${this.path}/${token}`;
  }

  /**
   * Returns an existing unused token for this user and token type, or creates
   * a new one if none exists.
   */
  getOrGenerateToken = async (userId: string) => {
    if (!userId) throw new Error("Missing required argument: userId");

    const existing = await EmailTokens.findOne({
      tokenType: this.name,
      userId,
      usedAt: null,
      ...(this.maxAgeMs !== null && { createdAt: { $gt: new Date(Date.now() - this.maxAgeMs) } }),
    });
    if (existing) return existing.token;
    return this.generateToken(userId);
  }

  getOrGenerateLink = async (userId: string, forumType: ForumTypeString) => {
    if (!userId) throw new Error("Missing required argument: userId");

    const token = await this.getOrGenerateToken(userId);
    const prefix = getSiteUrl(forumType).slice(0,-1);
    return `${prefix}/${this.path}/${token}`;
  }
  
  handleToken = async (token: DbEmailTokens, args: any, context: ResolverContext) => {
    const user = await Users.findOne({_id: token.userId});
    if (!user) throw new Error(`Invalid userId on email token ${token._id}`);
    const actionResult = await this.onUseAction(user, token.params, args, context);
    return {
      componentName: this.resultComponentName,
      props: {...actionResult}
    };
  }
}

export type UseEmailTokenResult = Awaited<ReturnType<EmailTokenType<EmailTokenResultComponentName>['handleToken']>>;

async function getAndValidateToken(token: string) {
  const results = await EmailTokens.find({ token }).fetch();
  if (results.length !== 1)
    throw new Error("Invalid email token");
  const tokenObj = results[0];
  
  const tokenType = emailTokenTypesByName[tokenObj.tokenType];
  if (!tokenType)
    throw new Error("Email token has invalid type");
  
  if (tokenObj.usedAt && !tokenType.reusable)
    throw new Error("This email link has already been used.");
  
  if (tokenType.maxAgeMs !== null && Date.now() - tokenObj.createdAt.getTime() > tokenType.maxAgeMs)
    throw new Error("This email link has expired.");
  
  return { tokenObj, tokenType }
}

/**
 * Core logic for validating and executing an email token. Shared between the
 * GraphQL mutation and the API route handler.
 */
export async function executeEmailToken(token: string, context: ResolverContext, args?: any): Promise<UseEmailTokenResult & { userId: string }> {
  const { tokenObj, tokenType } = await getAndValidateToken(token);
  const tokenContext = createAnonymousContext({forumType: context.forumType});
  const resultProps = await tokenType.handleToken(tokenObj, args, tokenContext);
  await updateEmailToken({
    data: { usedAt: new Date() },
    selector: { _id: tokenObj._id }
  }, tokenContext);
  return { ...resultProps, userId: tokenObj.userId };
}

export const emailTokensGraphQLTypeDefs = gql`
  extend type Mutation {
    useEmailToken(token: String, args: JSON): JSON
    getClaudeAccessLink: String
  }
`

export const emailTokensGraphQLMutations = {
  async useEmailToken(root: void, {token, args}: {token: string, args: any}, context: ResolverContext) {
      try {
        const { userId, ...resultProps } = await executeEmailToken(token, context, args);
        return resultProps;
      } catch(e) {
        //eslint-disable-next-line no-console
        console.error(`error when using email token: `, e);
        return {
          componentName: "EmailTokenResult",
          props: {
            message: e.message,
          }
        };
      }
    },

  async getClaudeAccessLink(root: void, _args: {}, context: ResolverContext) {
    const { currentUser } = context;
    if (!currentUser) throw new Error("Must be logged in");
    return emailTokenTypesByName.confirmClaudeAccess.getOrGenerateLink(currentUser._id, context.forumType);
  },
};

export const emailTokenTypesByName = {
  unsubscribeAll: new EmailTokenType({
    name: "unsubscribeAll",
    onUseAction: async (user: DbUser, _params, _args, context) => {
      await updateUser({
        data: { unsubscribeFromAll: true },
        selector: { _id: user._id }
      }, context);
      return {message: `You have been unsubscribed from all emails on ${siteNameWithArticleSetting.get(context)}.` };
    },
    resultComponentName: "EmailTokenResult",
  }),

  unsubscribeFromAiDigest: new EmailTokenType({
    name: "unsubscribeFromAiDigest",
    onUseAction: async (user: DbUser, _params, _args, context) => {
      await updateUser({
        data: { emailSubscribedToAiDigest: false },
        selector: { _id: user._id }
      }, context);
      return {message: "You have been unsubscribed from Content for You."};
    },
    resultComponentName: "EmailTokenResult",
  }),

  verifyEmail: new EmailTokenType({
    name: "verifyEmail",
    onUseAction: async (user) => {
      if (userEmailAddressIsVerified(user)) return {message: "Your email address is already verified"}
      await new UsersRepo().verifyEmail(user._id);
      await sendRequestedOsaiUpdates(user);
      return {message: "Your email has been verified" };
    },
    resultComponentName: "EmailVerified"
  }),
  
  resetPassword: new EmailTokenType({
    name: "resetPassword",
    onUseAction: async (user, _params, args) => {
      if (!args) throw Error("Using a reset-password token requires providing a new password")
      const { password } = args
      const validatePasswordResponse = validatePassword(password)
      if (!validatePasswordResponse.validPassword) throw Error(validatePasswordResponse.reason)

      await new UsersRepo().resetPassword(user._id, await createPasswordHash(password));
      await invalidateLoginTokensFor(user._id);
      return {message: "Your new password has been set. Try logging in again." };
    },
    resultComponentName: "EmailTokenResult",
    path: "resetPassword", // Defined in routes.ts
    maxAgeMs: PASSWORD_RESET_TOKEN_MAX_AGE_MS,
  }),

  confirmClaudeAccess: new EmailTokenType({
    name: "confirmClaudeAccess",
    onUseAction: async (user) => {
      await Users.rawUpdateOne(
        { _id: user._id },
        { $set: { claudeLinkedAt: new Date() } }
      );
      return { message: `Claude access confirmed. You can now use Claude to interact with your posts by clicking the "Claude" button in the editor's settings panel.` };
    },
    resultComponentName: "EmailTokenResult",
    path: "api/agent/confirmClaudeAccess",
  }),
} satisfies Record<DbEmailTokens['tokenType'], EmailTokenType<EmailTokenResultComponentName>>;
