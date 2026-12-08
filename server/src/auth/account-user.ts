/** The signed-in user as the rest of the app sees it: never with the password hash. */
export interface AccountUser {
  id: string;
  email: string;
  name: string;
  hasPassword: boolean;
}

/** What @CurrentSession() gives on a route: the device's session row. */
export interface AccountSession {
  id: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AccountUser;
    session: AccountSession;
  }
}
