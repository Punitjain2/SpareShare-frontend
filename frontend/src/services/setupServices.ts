import { apiRequest } from './apiClient';

export interface SaveDeviceInfoPayload {
  androidId: string;
  manufacturer: string;
  model: string;
  osName: string;
  osVersion: string;
  appVersion: string;
  architecture: string;
  totalRam: number;
  totalStorage: number;
  deviceType: 'android';
}

interface SaveDeviceInfoResponse {
  success?: boolean;
  message?: string;
  [key: string]: unknown;
}

export const saveDeviceInfo = async (
  deviceInfo: SaveDeviceInfoPayload,
  token: string,
): Promise<SaveDeviceInfoResponse> => {
  const payload: SaveDeviceInfoPayload = {
    ...deviceInfo,
    deviceType: 'android',
  };

  if (!token?.trim()) {
    throw new Error('Authentication token missing. Please log in again.');
  }

  console.log('[saveInfo] Saving device information');

  return apiRequest<SaveDeviceInfoResponse>(
    '/setup/saveInfo', // no /api prefix, same style as '/auth/login'
    {
      method: 'POST',
      body: payload,
      token,
    },
  );
};
