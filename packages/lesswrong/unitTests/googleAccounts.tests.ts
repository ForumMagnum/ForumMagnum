import { getOrCreateGoogleUser } from '../server/authentication/googleAccounts';
import { ConflictingAccountsError } from '../server/authentication/conflictingAccountsError';
import { isGoogleEmailAuthoritative, parseGoogleUserProfile, type GoogleUserProfile } from '../lib/auth/googleOAuth';

const mockFindGoogleUser = jest.fn();
const mockFindAllByEmail = jest.fn();
const mockUpdateUser = jest.fn();
const mockCreateUser = jest.fn();
const mockGetUnusedSlug = jest.fn();
const mockSlugify = jest.fn();
const mockCreateAnonymousContext = jest.fn();

jest.mock('@/server/collections/users/collection', () => ({
  Users: { findOne: (...args: unknown[]) => mockFindGoogleUser(...args) },
}));
jest.mock('@/server/commonQueries', () => ({
  usersFindAllByEmail: (...args: unknown[]) => mockFindAllByEmail(...args),
  userFindOneByEmail: jest.fn(),
}));
jest.mock('@/server/collections/users/mutations', () => ({
  createUser: (...args: unknown[]) => mockCreateUser(...args),
  updateUser: (...args: unknown[]) => mockUpdateUser(...args),
}));
jest.mock('@/server/utils/slugUtil', () => ({
  getUnusedSlugByCollectionName: (...args: unknown[]) => mockGetUnusedSlug(...args),
}));
jest.mock('@/lib/utils/slugify', () => ({ slugify: (...args: unknown[]) => mockSlugify(...args) }));
jest.mock('@/server/vulcan-lib/createContexts', () => ({
  createAnonymousContext: (...args: unknown[]) => mockCreateAnonymousContext(...args),
}));

const existingUser = { _id: 'existing-user', email: 'victim@example.net' } as DbUser;
const externalEmailProfile: GoogleUserProfile = {
  id: 'attacker-google-id',
  email: 'victim@example.net',
  verified_email: true,
  name: 'External Email Account',
};

describe('Google OAuth user profiles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindGoogleUser.mockResolvedValue(null);
    mockFindAllByEmail.mockResolvedValue([existingUser]);
    mockUpdateUser.mockResolvedValue(existingUser);
    mockCreateUser.mockResolvedValue(existingUser);
    mockGetUnusedSlug.mockResolvedValue('external-email-account');
    mockSlugify.mockReturnValue('external-email-account');
    mockCreateAnonymousContext.mockReturnValue({});
  });

  it('does not auto-link an existing account by a non-authoritative external email', async () => {
    await expect(getOrCreateGoogleUser(externalEmailProfile, 'LessWrong')).rejects.toBeInstanceOf(ConflictingAccountsError);
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it.each([
    { email: 'user@gmail.com', verified_email: true, name: 'Gmail User', id: 'gmail-id' },
    { email: 'user@example.org', verified_email: true, hd: 'example.org', name: 'Workspace User', id: 'workspace-id' },
  ])('links an existing account when Google is authoritative for $email', async profile => {
    const result = await getOrCreateGoogleUser(profile, 'LessWrong');
    expect(result.user).toBe(existingUser);
    expect(mockUpdateUser).toHaveBeenCalledTimes(1);
  });

  it('does not mark an external email as verified when creating a user', async () => {
    mockFindAllByEmail.mockResolvedValue([]);

    await getOrCreateGoogleUser(externalEmailProfile, 'LessWrong');

    expect(mockCreateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          emails: [{ address: externalEmailProfile.email, verified: false }],
        }),
      }),
      {},
    );
  });

  it('ignores malformed required profile fields', () => {
    expect(() => parseGoogleUserProfile({ email: 'user@gmail.com', verified_email: true })).toThrow(
      'Invalid Google user profile response',
    );
  });

  it('uses the email as a display name when Google omits name', () => {
    expect(parseGoogleUserProfile({ id: 'user-id', email: 'user@gmail.com', verified_email: true }).name).toBe(
      'user@gmail.com',
    );
  });

  it('requires both verification and an authoritative Google domain', () => {
    expect(isGoogleEmailAuthoritative(externalEmailProfile)).toBe(false);
    expect(isGoogleEmailAuthoritative({ email: 'user@gmail.com', verified_email: true })).toBe(true);
    expect(isGoogleEmailAuthoritative({ email: 'user@example.org', verified_email: true, hd: 'example.org' })).toBe(true);
  });
});
