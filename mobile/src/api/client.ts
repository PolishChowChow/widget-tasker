import { create } from 'axios';
import { env } from '@/config/env';
import { tokenStorage } from '@/features/auth/tokenStorage';

/**
 * The API version this build speaks. EXPO_PUBLIC_API_URL stays the unversioned base
 * (…/api), so a new version is a change here, not in every deployment's settings.
 * Health checks are not versioned (/api/health).
 */
export const API_VERSION = 'v1';

export const api = create({ baseURL: `${env.apiUrl}/${API_VERSION}`, timeout: 10_000 });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
