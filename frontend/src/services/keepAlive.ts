import {NativeModules, Platform} from 'react-native';

/* ============================================================
   keepAlive

   Asks Android to keep the app process running while this phone
   hosts servers, through the optional SpareShareKeepAlive native
   module (see android-native/README.md). When the module is not
   installed these calls do nothing and report false, and hosting
   stops being supervised when Android closes the app.

   The same module also posts normal notifications and reads the
   battery-optimisation state. Every call here is safe to make
   when the module is absent.
   ============================================================ */

type KeepAliveModule = {
  start: (title: string, text: string) => Promise<boolean>;
  stop: () => Promise<boolean>;
  isRunning: () => Promise<boolean>;
  notify?: (title: string, text: string) => Promise<boolean>;
  isIgnoringBatteryOptimizations?: () => Promise<boolean>;
  requestIgnoreBatteryOptimizations?: () => Promise<boolean>;
};

const native = NativeModules.SpareShareKeepAlive as KeepAliveModule | undefined;

export const keepAliveAvailable = (): boolean =>
  Platform.OS === 'android' && Boolean(native?.start);

export const startKeepAlive = async (): Promise<boolean> => {
  if (!keepAliveAvailable()) {
    return false;
  }
  try {
    return await native!.start(
      'SpareShare is hosting',
      'Keeping your servers online on this phone.',
    );
  } catch {
    return false;
  }
};

export const stopKeepAlive = async (): Promise<boolean> => {
  if (!keepAliveAvailable()) {
    return false;
  }
  try {
    return await native!.stop();
  } catch {
    return false;
  }
};

export const isKeepAliveRunning = async (): Promise<boolean> => {
  if (!keepAliveAvailable()) {
    return false;
  }
  try {
    return await native!.isRunning();
  } catch {
    return false;
  }
};

/* ---------- Notifications and battery, same native module */

export const localNotifyAvailable = (): boolean =>
  Platform.OS === 'android' && Boolean(native?.notify);

/* Posts a system notification. Returns false when the module or its
   notify method is missing, so callers can fall back to in-app alerts. */
export const localNotify = async (title: string, text: string): Promise<boolean> => {
  if (!localNotifyAvailable()) {
    return false;
  }
  try {
    return await native!.notify!(title, text);
  } catch {
    return false;
  }
};

/* null when it cannot be read (module missing). */
export const isIgnoringBatteryOptimizations = async (): Promise<boolean | null> => {
  if (!native?.isIgnoringBatteryOptimizations) {
    return null;
  }
  try {
    return await native.isIgnoringBatteryOptimizations();
  } catch {
    return null;
  }
};

export const requestIgnoreBatteryOptimizations = async (): Promise<boolean> => {
  if (!native?.requestIgnoreBatteryOptimizations) {
    return false;
  }
  try {
    return await native.requestIgnoreBatteryOptimizations();
  } catch {
    return false;
  }
};
