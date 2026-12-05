import type { Session } from '@/features/auth/types';
import { storage } from '@/lib/storage';

export const demoSession: Session = {
  token: 'test-token',
  user: { name: 'Ania' },
  linkedProviders: ['google'],
  demo: true,
};

export const signInAs = (session: Session = demoSession) => storage.set('session', session);
