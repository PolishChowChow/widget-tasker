import * as AuthSession from 'expo-auth-session';
import { env } from '@/config/env';
import { AppError } from '@/lib/errors';
import { PROVIDERS } from './providers';
import type { AuthorizationGrant, ProviderId } from './types';

/**
 * Opens the provider's sign-in page (authorization code + PKCE) and returns the code.
 * The code is exchanged for tokens on the backend: client secrets (GitHub requires one)
 * must never ship inside the app. Returns null when the user closes the window.
 */
export async function authorize(provider: ProviderId): Promise<AuthorizationGrant | null> {
  if (env.authMode === 'mock') {
    return { provider, code: `demo-${provider}`, redirectUri: 'mobile://oauth' };
  }

  const config = PROVIDERS[provider];
  if (!config.clientId) {
    throw new AppError('providerNotConfigured', [config.label, config.clientIdVariable]);
  }

  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'mobile', path: 'oauth' });
  const request = new AuthSession.AuthRequest({
    clientId: config.clientId,
    scopes: config.scopes,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
  });
  const result = await request.promptAsync(config.discovery);

  switch (result.type) {
    case 'success':
      return { provider, code: result.params.code, codeVerifier: request.codeVerifier, redirectUri };
    case 'error':
      // The provider's own description when it gives one (in its language), ours otherwise.
      if (result.error?.description) throw new Error(result.error.description);
      throw new AppError('signInFailed');
    default:
      return null; // cancel / dismiss / locked
  }
}
