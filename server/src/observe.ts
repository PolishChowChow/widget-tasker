import { createObserveModule } from '@nestjs/observe';

// NestJS Observe (APM). Off unless the app runs in production AND has a key pair
// (`npx @nestjs/observe link` writes OBSERVE_APP_KEY / OBSERVE_APP_SECRET to .env).
export const { ObserveModule, ObserveInstrument } = createObserveModule();

export const observeEnabled =
  process.env.NODE_ENV === 'production' && Boolean(process.env.OBSERVE_APP_KEY);
