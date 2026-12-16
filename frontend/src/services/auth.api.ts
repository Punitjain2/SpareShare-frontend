import {apiRequest} from './apiClient';
import {clearTokens, saveTokens} from './authSession';

/* =========================================================
   REGISTRATION
   ========================================================= */

export const sendRegistrationOtp = async (name: string, email: string) =>
  apiRequest('/auth/register/send-otp', {
    method: 'POST',
    auth: false,
    body: {name, email},
  });

export const completeRegistration = async (data: {
  name: string;
  email: string;
  password: string;
  otp: string;
  roleType: string;
  consent: {
    termsAccepted: boolean;
    privacyPolicyAccepted: boolean;
  };
}) =>
  apiRequest('/auth/register/complete', {
    method: 'POST',
    auth: false,
    body: data,
  });

/* =========================================================
   LOGIN
   ========================================================= */

const storeSession = async (response: any) => {
  const data = response?.data;

  if (!response?.success || !data?.accessToken || !data?.refreshToken) {
    throw new Error(
      response?.message || 'Login failed or tokens are missing.',
    );
  }

  await saveTokens({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    sessionId: data.sessionId,
    accessTokenExpiresAt: data.accessTokenExpiresAt,
    expiresIn: data.expiresIn,
    expiresAt: data.expiresAt,
  });

  return response;
};

export const loginWithPassword = async (
  email: string,
  password: string,
  clientDeviceId: string,
) =>
  storeSession(
    await apiRequest('/auth/login', {
      method: 'POST',
      auth: false,
      body: {email, password, clientDeviceId},
    }),
  );

export const sendLoginOtp = async (email: string) =>
  apiRequest('/auth/login/send-otp', {
    method: 'POST',
    auth: false,
    body: {email},
  });

export const loginWithOtp = async (
  email: string,
  otp: string,
  clientDeviceId: string,
) =>
  storeSession(
    await apiRequest('/auth/login/otp', {
      method: 'POST',
      auth: false,
      body: {email, otp, clientDeviceId},
    }),
  );

/* =========================================================
   FORGOT PASSWORD
   ========================================================= */

export const sendForgotPasswordOtp = async (email: string) =>
  apiRequest('/auth/forgot-password/send-otp', {
    method: 'POST',
    auth: false,
    body: {email},
  });

export const resetPassword = async (
  email: string,
  otp: string,
  newPassword: string,
) =>
  apiRequest('/auth/forgot-password/reset', {
    method: 'POST',
    auth: false,
    body: {email, otp, newPassword},
  });

/* =========================================================
   ACCOUNT AND SESSIONS
   ========================================================= */

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  roleType?: string;
  isPremium?: boolean;
  notificationPreferences?: {email: boolean; push: boolean};
};

export const getCurrentUser = async (): Promise<CurrentUser> => {
  const response = await apiRequest('/auth/me');
  return response.data.user;
};

export const updateNotificationPreferences = async (preferences: {
  email?: boolean;
  push?: boolean;
}) => {
  const response = await apiRequest('/auth/me/notifications', {
    method: 'PATCH',
    body: preferences,
  });
  return response.data.notificationPreferences as {
    email: boolean;
    push: boolean;
  };
};

/* Revokes the session on the server, then forgets the tokens. The
   local tokens are cleared even when the server cannot be reached. */
export const logout = async (): Promise<void> => {
  try {
    await apiRequest('/auth/logout', {method: 'POST'});
  } catch {
    // Signing out locally must always work.
  } finally {
    await clearTokens();
  }
};

export type SessionInfo = {
  sessionId: string;
  userAgent?: string;
  ipAddress?: string;
  deviceId?: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
};

export const listSessions = async (): Promise<SessionInfo[]> =>
  (await apiRequest('/auth/sessions')).data.sessions;

export const revokeSession = async (sessionId: string) =>
  apiRequest(`/auth/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });

export const logoutOtherSessions = async (): Promise<number> =>
  (await apiRequest('/auth/logout-others', {method: 'POST'})).data.revoked;
