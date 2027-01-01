import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import crypto from 'crypto';
import { googleClientIdSetting, googleOAuthSecretSetting } from '@/server/databaseSettings';
import { NextRequest } from 'next/server';
import { getSiteUrlFromReq } from '@/server/utils/getSiteUrl';
import { combineUrls } from '../vulcan-lib/utils';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  refresh_token?: string;
  id_token?: string;
}

export interface GoogleUserProfile {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  hd?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  locale?: string;
}

export function parseGoogleUserProfile(value: unknown): GoogleUserProfile {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid Google user profile response');
  }

  const profile = value as Record<string, unknown>;
  if (
    typeof profile.id !== 'string' || !profile.id.trim() ||
    typeof profile.email !== 'string' || !profile.email.trim() ||
    typeof profile.verified_email !== 'boolean' ||
    (profile.hd !== undefined && typeof profile.hd !== 'string')
  ) {
    throw new Error('Invalid Google user profile response');
  }

  return {
    id: profile.id,
    email: profile.email,
    verified_email: profile.verified_email,
    name: typeof profile.name === 'string' && profile.name.trim() ? profile.name : profile.email,
    hd: typeof profile.hd === 'string' ? profile.hd : undefined,
    given_name: typeof profile.given_name === 'string' ? profile.given_name : undefined,
    family_name: typeof profile.family_name === 'string' ? profile.family_name : undefined,
    picture: typeof profile.picture === 'string' ? profile.picture : undefined,
    locale: typeof profile.locale === 'string' ? profile.locale : undefined,
  };
}

/**
 * Google is authoritative for Gmail and verified Workspace addresses. A
 * verified external address may have changed owners since the Google account
 * was created, so it is not sufficient for linking an existing site account.
 */
export function isGoogleEmailAuthoritative(profile: Pick<GoogleUserProfile, 'email' | 'verified_email' | 'hd'>): boolean {
  const email = profile.email.trim().toLowerCase();
  const isGmailAddress = /^[^@\s]+@gmail\.com$/.test(email);
  return profile.verified_email && (isGmailAddress || Boolean(profile.hd?.trim()));
}

export function generateOAuthState(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function getGoogleAuthUrl(request: NextRequest, state: string, returnTo?: string): string {
  const forumType = getForumTypeForRequest(request);
  const siteUrl = getSiteUrlFromReq(request);
  const clientId = googleClientIdSetting.get(forumType);
  if (!clientId) throw new Error('Google OAuth not configured');

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: combineUrls(siteUrl, '/auth/google/callback'),
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    state: state,
    prompt: 'select_account consent',
  });

  if (returnTo) {
    params.set('state', `${state}:${encodeURIComponent(returnTo)}`);
  }

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForTokens(request: NextRequest, code: string): Promise<GoogleTokenResponse> {
  const forumType = getForumTypeForRequest(request);
  const siteUrl = getSiteUrlFromReq(request);
  const clientId = googleClientIdSetting.get(forumType);
  const clientSecret = googleOAuthSecretSetting.get(forumType);
  
  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth credentials not configured');
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: combineUrls(siteUrl, '/auth/google/callback'),
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to exchange code: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchGoogleUserProfile(accessToken: string): Promise<GoogleUserProfile> {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch user profile: ${response.statusText}`);
  }

  const profile: unknown = await response.json();
  return parseGoogleUserProfile(profile);
}
