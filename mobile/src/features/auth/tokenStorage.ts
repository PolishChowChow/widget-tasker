// In-memory copy of the session token for the axios interceptor (synchronous access).
// The session itself is persisted by AuthProvider.
let token: string | null = null;

export const tokenStorage = {
  get: () => token,
  set: (value: string) => {
    token = value;
  },
  clear: () => {
    token = null;
  },
};
