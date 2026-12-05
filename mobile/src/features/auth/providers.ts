import type { DiscoveryDocument } from 'expo-auth-session';
import { env } from '@/config/env';
import type { ProviderId } from './types';

export interface ProviderConfig {
  id: ProviderId;
  label: string;
  /** FontAwesome icon name */
  icon: 'google' | 'windows' | 'github';
  clientId: string;
  clientIdVariable: string;
  scopes: string[];
  discovery: DiscoveryDocument;
}

export const PROVIDER_ORDER: ProviderId[] = ['google', 'microsoft', 'github'];

export const PROVIDERS: Record<ProviderId, ProviderConfig> = {
  google: {
    id: 'google',
    label: 'Google',
    icon: 'google',
    clientId: env.oauth.google,
    clientIdVariable: 'EXPO_PUBLIC_GOOGLE_CLIENT_ID',
    scopes: ['openid', 'profile', 'email'],
    discovery: {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
    },
  },
  microsoft: {
    id: 'microsoft',
    label: 'Microsoft',
    icon: 'windows',
    clientId: env.oauth.microsoft,
    clientIdVariable: 'EXPO_PUBLIC_MICROSOFT_CLIENT_ID',
    scopes: ['openid', 'profile', 'email', 'offline_access'],
    discovery: {
      authorizationEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      tokenEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    },
  },
  github: {
    id: 'github',
    label: 'GitHub',
    icon: 'github',
    clientId: env.oauth.github,
    clientIdVariable: 'EXPO_PUBLIC_GITHUB_CLIENT_ID',
    scopes: ['read:user', 'user:email'],
    discovery: {
      authorizationEndpoint: 'https://github.com/login/oauth/authorize',
      tokenEndpoint: 'https://github.com/login/oauth/access_token',
    },
  },
};
