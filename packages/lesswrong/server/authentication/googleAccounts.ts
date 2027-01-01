import type { ForumTypeString } from "@/lib/instanceSettings";
import { isGoogleEmailAuthoritative, type GoogleUserProfile } from '@/lib/auth/googleOAuth';
import { Users } from '../collections/users/collection';
import { createUser, updateUser } from '../collections/users/mutations';
import { usersFindAllByEmail } from '../commonQueries';
import { getUnusedSlugByCollectionName } from '../utils/slugUtil';
import { slugify } from '@/lib/utils/slugify';
import { createAnonymousContext } from '../vulcan-lib/createContexts';
import { ConflictingAccountsError, OAuthLoginResult, otherUserHasEmail } from './conflictingAccountsError';

export async function getOrCreateGoogleUser(profile: GoogleUserProfile, forumType: ForumTypeString): Promise<OAuthLoginResult> {
  const emailIsAuthoritative = isGoogleEmailAuthoritative(profile);

  // First, try to find user by Google ID
  const user = await Users.findOne({ 'services.google.id': profile.id });

  if (user) {
    // Sync email if changed
    if (profile.email && user.email !== profile.email && emailIsAuthoritative) {
      if (await otherUserHasEmail(profile.email, user._id)) {
        // Another account already has this email, so we can't sync it. Let
        // the login go through without changing the email, and warn the user.
        // eslint-disable-next-line no-console
        console.warn(`Not syncing Google email ${profile.email} to user ${user._id}: another user already has that email`);
        return { user, conflictingAccounts: true };
      }
      const updatedUser = await updateUser({
        selector: { _id: user._id },
        data: {
          email: profile.email,
          emails: [{
            address: profile.email,
            verified: emailIsAuthoritative
          }]
        }
      }, createAnonymousContext({ forumType }));
      
      return { user: updatedUser, conflictingAccounts: false };
    }
    
    return { user, conflictingAccounts: false };
  }
  
  // If we didn't find them by their Google Id, check if there exists a user with this email
  if (profile.email) {
    const matchingUsers = await usersFindAllByEmail(profile.email);
    
    if (matchingUsers.length > 1) {
      throw new ConflictingAccountsError(`Multiple existing users found with email ${profile.email}`);
    }
    
    if (matchingUsers.length === 1) {
      if (!emailIsAuthoritative) {
        throw new ConflictingAccountsError(
          'Google is not authoritative for this external email address; sign in to the existing account before linking Google'
        );
      }

      const matchingUser = matchingUsers[0];
      // We do a bit of type erasure because `updateUser` only wants to accept top-level fields,
      // even though we can update nested fields.
      const servicePath: string = 'services.google';
      const updatedUser = await updateUser({
        data: { [servicePath]: profile },
        selector: { _id: matchingUser._id },
      }, createAnonymousContext({ forumType }));
      
      return { user: updatedUser, conflictingAccounts: false };
    }

    // If there's no matching user by email, continue on to create a new user
  }
  
  const username = await getUnusedSlugByCollectionName('Users', slugify(profile.name));
  const services = { google: profile };
  const emails = profile.email
    ? [{ address: profile.email, verified: emailIsAuthoritative }]
    : [];
  
  const newUser = await createUser({
    data: {
      email: profile.email,
      username,
      displayName: profile.name,
      emailSubscribedToCurated: true,
      // These two are spread into the object because this gets around
      // typescript complaining that they don't exist on `CreateUserInput`,
      // which is true, but we need to create them anyways.
      // However, unlike casting the entire `data` object to `AnyBecauseHard`,
      // this preserves type-checking for the rest of the field assignments.
      ...{ services, emails },
    }
  }, createAnonymousContext({ forumType }));
  
  return { user: newUser, conflictingAccounts: false };
}
