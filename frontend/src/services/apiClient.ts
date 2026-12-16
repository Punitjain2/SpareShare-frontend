import API_BASE_URL from './api';
import {
  clearTokens,
  getTokens,
  isAccessTokenExpired,
  saveTokens,
} from './authSession';

/* ============================================================
   apiClient

   One request function for the whole app.

   - Attaches the access token.
   - Refreshes it shortly before it expires and once more when the
     backend answers 401. Refreshes are single-flight: the backend
     rotates the refresh token on every use and revokes the session
     if an old one is replayed, so two parallel refreshes would log
     the user out.
   - Fails with ApiError, which carries the HTTP status and the
     backend error code so screens can branch on them.
   ============================================================ */

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  auth?: boolean;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

type SessionExpiredListener = () => void;

let sessionExpiredListener: SessionExpiredListener | null = null;

/* App.tsx registers this to send the user back to the login screen
   when the session can no longer be renewed. */
export const setSessionExpiredListener = (
  listener: SessionExpiredListener | null,
) => {
  sessionExpiredListener = listener;
};

const send = async (
  endpoint: string,
  method: string,
  body: unknown,
  accessToken: string | undefined,
  headers: Record<string, string>,
  timeoutMs: number,
) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? {Authorization: `Bearer ${accessToken}`} : {}),
        ...headers,
      },
      ...(body !== undefined ? {body: JSON.stringify(body)} : {}),
      signal: controller.signal,
    });
  } catch (error: any) {
    throw new ApiError(
      error?.name === 'AbortError'
        ? 'The server took too long to respond.'
        : 'Could not reach the server. Check your connection.',
      0,
      'NETWORK_ERROR',
    );
  } finally {
    clearTimeout(timer);
  }

  const responseText = await response.text();
  let data: any = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new ApiError(
        'Server returned an invalid response.',
        response.status,
        'INVALID_RESPONSE',
      );
    }
  }

  return {response, data};
};

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = (): Promise<string | null> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const current = await getTokens();

    if (!current?.refreshToken || !current.sessionId) {
      return null;
    }

    const {response, data} = await send(
      '/auth/refresh',
      'POST',
      {refreshToken: current.refreshToken, sessionId: current.sessionId},
      undefined,
      {},
      20000,
    );

    if (!response.ok || !data?.data?.accessToken) {
      // The session is gone for good only when the backend says so.
      if (response.status === 401) {
        await clearTokens();
        sessionExpiredListener?.();
      }
      return null;
    }

    await saveTokens({
      accessToken: data.data.accessToken,
      refreshToken: data.data.refreshToken,
      sessionId: data.data.sessionId,
      accessTokenExpiresAt: data.data.accessTokenExpiresAt,
      expiresIn: data.data.expiresIn,
      expiresAt: data.data.expiresAt,
    });

    return data.data.accessToken as string;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};

/**
 * Returns an access token that is still valid, refreshing it first when it is
 * about to expire. Use this for calls that do not go through apiRequest.
 */
export const getFreshAccessToken = async (): Promise<string> => {
  const tokens = await getTokens();

  if (!tokens?.accessToken) {
    throw new ApiError('Please sign in again.', 401, 'NO_SESSION');
  }

  const expiresAt = Number(tokens.expiresAt);
  const stillValid =
    Number.isFinite(expiresAt) && Date.now() < expiresAt - 30_000;

  if (stillValid) {
    return tokens.accessToken;
  }

  const refreshed = await refreshAccessToken();

  if (!refreshed) {
    throw new ApiError(
      'Your session has ended. Please sign in again.',
      401,
      'SESSION_EXPIRED',
    );
  }

  return refreshed;
};

export const apiRequest = async <T = any>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> => {
  const {
    method = 'GET',
    body,
    token,
    auth = true,
    headers = {},
    timeoutMs = 30000,
  } = options;

  let accessToken: string | undefined;

  if (auth) {
    if (token) {
      accessToken = token;
    } else {
      const current = await getTokens();
      accessToken = current?.accessToken;

      if (current?.refreshToken && (await isAccessTokenExpired())) {
        accessToken = (await refreshAccessToken()) ?? accessToken;
      }
    }
  }

  let {response, data} = await send(
    endpoint,
    method,
    body,
    accessToken,
    headers,
    timeoutMs,
  );

  // One retry with a fresh token. Never for an explicitly passed token.
  if (response.status === 401 && auth && !token) {
    const renewed = await refreshAccessToken();

    if (renewed) {
      ({response, data} = await send(
        endpoint,
        method,
        body,
        renewed,
        headers,
        timeoutMs,
      ));
    } else {
      // The stored session cannot be used and cannot be renewed, for example
      // a token issued by another server. End it so the app shows sign in.
      const current = await getTokens();
      const cannotRenew = !current?.refreshToken || !current?.sessionId;

      if (current && (data?.code === 'INVALID_TOKEN' || cannotRenew)) {
        await clearTokens();
        sessionExpiredListener?.();
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}.`,
      response.status,
      data?.code,
    );
  }

  return data as T;
};
