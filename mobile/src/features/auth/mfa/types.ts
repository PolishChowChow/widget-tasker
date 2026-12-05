import type { Session } from '../types';

export interface MfaStatus {
  enabled: boolean;
  /** Unused recovery codes; 0 when MFA is off. */
  recoveryCodesLeft: number;
}

/** Step 1 of turning MFA on: the secret to put in the authenticator app. Not active yet. */
export interface MfaSetup {
  secret: string;
  otpauthUri: string;
}

/** Sign-in stopped half way: the provider said who it is, the second factor is still due. */
export interface MfaChallenge {
  /** Short-lived and single-purpose: it can only be exchanged for a session with a valid code. */
  token: string;
  expiresAt: string;
}

export type SignInResult = { kind: 'session'; session: Session } | { kind: 'mfa'; challenge: MfaChallenge };
