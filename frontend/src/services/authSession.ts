import * as Keychain from 'react-native-keychain';

/* ============================================================
   Token storage.

   Tokens live in the Android Keystore through react-native-keychain
   and are mirrored in memory for the lifetime of the process.

   expiresAt is the expiry of the ACCESS token. The session itself
   (refresh token) lasts longer and is renewed by apiClient.
   ============================================================ */

export type Tokens = {
  accessToken: string;
  refreshToken: string | null;
  sessionId: string | null;
  expiresAt: number;
};

type SaveTokenData = {
  accessToken: string;
  refreshToken: string;
  sessionId?: string | null;
  accessTokenExpiresAt?: string | number;
  expiresIn?: number;
  /* Session expiry. Kept for old callers. Never used as the access
     token expiry when a better value is present. */
  expiresAt?: string | number;
};

const TOKEN_SERVICE = 'com.ucdproject.auth.tokens.v1';
const USERNAME = 'ucdproject-auth';

let tokens: Tokens | null = null;
let restorePromise: Promise<Tokens | null> | null = null;

const toTimestamp = (value?: string | number): number | null => {
  if (value === undefined || value === null) {
    return null;
  }
  const parsed =
    typeof value === 'number'
      ? value < 1_000_000_000_000
        ? value * 1000
        : value
      : Date.parse(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const getExpiryTimestamp = (data: SaveTokenData): number => {
  const explicit = toTimestamp(data.accessTokenExpiresAt);
  if (explicit) {
    return explicit;
  }

  if (
    typeof data.expiresIn === 'number' &&
    Number.isFinite(data.expiresIn) &&
    data.expiresIn > 0
  ) {
    return Date.now() + data.expiresIn * 1000;
  }

  /* An older backend only returns the session expiry. Treat the access
     token as short lived so the client refreshes instead of trusting a
     token for thirty days. */
  if (toTimestamp(data.expiresAt)) {
    return Date.now() + 10 * 60 * 1000;
  }

  throw new Error('Valid access token expiry is missing from backend.');
};

const persistTokens = async (data: Tokens): Promise<void> => {
  const result = await Keychain.setGenericPassword(
    USERNAME,
    JSON.stringify(data),
    {service: TOKEN_SERVICE},
  );

  if (!result) {
    throw new Error('Secure token storage failed.');
  }

  // Update memory only after secure persistence succeeds.
  tokens = data;
};

export const saveTokens = async (data: SaveTokenData): Promise<void> => {
  if (!data.accessToken?.trim() || !data.refreshToken?.trim()) {
    throw new Error('Access token or refresh token is missing.');
  }

  const current = tokens;

  await persistTokens({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    sessionId: data.sessionId ?? current?.sessionId ?? null,
    expiresAt: getExpiryTimestamp(data),
  });
};

export const restoreTokens = async (): Promise<Tokens | null> => {
  if (tokens) {
    return tokens;
  }

  if (restorePromise) {
    return restorePromise;
  }

  restorePromise = (async () => {
    const credentials = await Keychain.getGenericPassword({
      service: TOKEN_SERVICE,
    });

    if (!credentials) {
      return null;
    }

    try {
      const parsed = JSON.parse(credentials.password);

      if (
        typeof parsed.accessToken !== 'string' ||
        !parsed.accessToken.trim() ||
        !Number.isFinite(parsed.expiresAt)
      ) {
        await Keychain.resetGenericPassword({service: TOKEN_SERVICE});
        return null;
      }

      const restored: Tokens = {
        accessToken: parsed.accessToken,
        refreshToken:
          typeof parsed.refreshToken === 'string' ? parsed.refreshToken : null,
        sessionId:
          typeof parsed.sessionId === 'string' ? parsed.sessionId : null,
        expiresAt: parsed.expiresAt,
      };

      tokens = restored;
      return restored;
    } catch (error) {
      if (error instanceof SyntaxError) {
        await Keychain.resetGenericPassword({service: TOKEN_SERVICE});
        return null;
      }

      throw error;
    }
  })();

  try {
    return await restorePromise;
  } finally {
    restorePromise = null;
  }
};

export const getTokens = async (): Promise<Tokens | null> => restoreTokens();

export const getAccessToken = async (): Promise<string | null> => {
  const current = await restoreTokens();
  return current?.accessToken ?? null;
};

export const getRefreshToken = async (): Promise<string | null> => {
  const current = await restoreTokens();
  return current?.refreshToken ?? null;
};

export const isAccessTokenExpired = async (
  marginMs = 30_000,
): Promise<boolean> => {
  const current = await restoreTokens();

  if (!current) {
    return true;
  }

  return Date.now() >= current.expiresAt - marginMs;
};

export const clearTokens = async (): Promise<void> => {
  tokens = null;
  restorePromise = null;

  await Keychain.resetGenericPassword({service: TOKEN_SERVICE});
};

// Backward compatibility for old imports.
export const saveAccessToken = async (token: string): Promise<void> => {
  if (!token?.trim()) {
    throw new Error('Cannot save an empty access token.');
  }

  const current = await restoreTokens();

  await persistTokens({
    accessToken: token,
    refreshToken: current?.refreshToken ?? null,
    sessionId: current?.sessionId ?? null,
    expiresAt: current?.expiresAt ?? Date.now() + 10 * 60 * 1000,
  });
};

export const clearAccessToken = clearTokens;
