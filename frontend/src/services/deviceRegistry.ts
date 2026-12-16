import AsyncStorage from '@react-native-async-storage/async-storage';
import {apiRequest} from './apiClient';
import {getDeviceDetails} from '../utils/deviceDetails';

/* ============================================================
   deviceRegistry

   Registers this phone with the backend and remembers the ids it
   was given. Registration is idempotent on the backend (keyed by
   the Android ID), so calling this on every launch is safe and
   keeps hardware details current.
   ============================================================ */

export type RegisteredDevice = {
  /* Database id. Used by the server and device APIs. */
  id: string;
  /* Public id, for example DEVSS-000012. */
  deviceId: string;
  name: string;
};

const key = (userId?: string) =>
  `@spareshare/registered_device:${userId ?? 'device'}`;

export const getRegisteredDevice = async (
  userId?: string,
): Promise<RegisteredDevice | null> => {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    return raw ? (JSON.parse(raw) as RegisteredDevice) : null;
  } catch {
    return null;
  }
};

export const registerThisDevice = async (
  userId?: string,
): Promise<RegisteredDevice> => {
  const details = await getDeviceDetails();

  const response = await apiRequest('/setup/saveInfo', {
    method: 'POST',
    body: {
      androidId: details.androidId,
      manufacturer: details.manufacturer,
      model: details.model,
      osName: details.osName,
      osVersion: details.osVersion,
      appVersion: details.appVersion,
      architecture: details.architecture,
      totalRam: details.totalRamBytes,
      totalStorage: details.totalStorageBytes,
      deviceType: 'android',
    },
  });

  const device: RegisteredDevice = {
    id: String(response.data.id),
    deviceId: String(response.data.deviceId),
    name: String(response.data.deviceName),
  };

  await AsyncStorage.setItem(key(userId), JSON.stringify(device)).catch(
    () => {},
  );

  return device;
};
