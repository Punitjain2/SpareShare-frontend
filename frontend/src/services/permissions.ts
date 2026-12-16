import * as RN from 'react-native';

const {Linking, Platform} = RN;
// Read at call time so builds without it (react-native-web) still load.
const PermissionsAndroid = (RN as any).PermissionsAndroid as typeof RN.PermissionsAndroid | undefined;
import DeviceInfo from 'react-native-device-info';
import {
  isIgnoringBatteryOptimizations,
  isKeepAliveRunning,
  keepAliveAvailable,
  requestIgnoreBatteryOptimizations,
} from './keepAlive';

/* ============================================================
   Permissions pool for background hosting.

   Everything a phone needs so servers keep running after the app
   is closed, in one place:

     1. Notification permission (Android 13+), so the hosting
        notification and alerts can be shown.
     2. Battery optimisation off for this app (Doze).
     3. Manufacturer autostart / background limits (Xiaomi, OnePlus,
        Oppo, Vivo, Samsung), which only the user can change.
     4. The keep-alive foreground service, which comes from the
        native module.

   Each item reports its state when it can be read, and opens the
   right settings page when it cannot be granted from JavaScript.
   ============================================================ */

export type PermissionState = 'granted' | 'denied' | 'unknown' | 'unavailable';

export type PermissionItem = {
  key: 'notifications' | 'battery' | 'autostart' | 'keepAlive';
  title: string;
  why: string;
  state: PermissionState;
  /* Label of the action button. */
  action: string;
  /* What to do when the button is pressed. Returns the new state. */
  request: () => Promise<PermissionState>;
  /* Steps to do by hand when the phone has no dialog for it. */
  manualSteps?: string[];
};

const openIntent = async (action: string, fallbackToAppSettings = true) => {
  try {
    await Linking.sendIntent(action);
    return true;
  } catch {
    if (fallbackToAppSettings) {
      try {
        await Linking.openSettings();
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
};

/* ---------- 1. Notifications */

export const getNotificationState = async (): Promise<PermissionState> => {
  if (Platform.OS !== 'android') {
    return 'unavailable';
  }
  if (Platform.Version < 33) {
    // Before Android 13 notifications need no runtime permission.
    return 'granted';
  }
  if (!PermissionsAndroid) {
    return 'unknown';
  }
  try {
    const ok = await PermissionsAndroid.check(
      'android.permission.POST_NOTIFICATIONS' as any,
    );
    return ok ? 'granted' : 'denied';
  } catch {
    return 'unknown';
  }
};

export const requestNotifications = async (): Promise<PermissionState> => {
  if (Platform.OS !== 'android' || Platform.Version < 33 || !PermissionsAndroid) {
    return getNotificationState();
  }
  try {
    const result = await PermissionsAndroid.request(
      'android.permission.POST_NOTIFICATIONS' as any,
    );
    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return 'granted';
    }
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      // The dialog will not show again; send the user to settings.
      await openIntent('android.settings.APP_NOTIFICATION_SETTINGS');
    }
    return 'denied';
  } catch {
    return 'unknown';
  }
};

/* ---------- 2. Battery optimisation */

export const getBatteryState = async (): Promise<PermissionState> => {
  if (Platform.OS !== 'android') {
    return 'unavailable';
  }
  const ignoring = await isIgnoringBatteryOptimizations();
  if (ignoring === null) {
    return 'unknown';
  }
  return ignoring ? 'granted' : 'denied';
};

export const requestBattery = async (): Promise<PermissionState> => {
  // The native dialog is the direct way; without the module, open the
  // battery optimisation list and let the user find the app.
  const asked = await requestIgnoreBatteryOptimizations();
  if (!asked) {
    await openIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  }
  return getBatteryState();
};

/* ---------- 3. Manufacturer autostart */

const brand = () => {
  try {
    return (DeviceInfo.getBrand?.() || '').toLowerCase();
  } catch {
    return '';
  }
};

export const autostartSteps = (): string[] => {
  const b = brand();
  if (b.includes('xiaomi') || b.includes('redmi') || b.includes('poco')) {
    return [
      'Open Settings, then Apps, then Manage apps, then SpareShare.',
      'Turn on Autostart.',
      'Open Battery saver (inside the same app page) and choose No restrictions.',
      'In Recents, pull SpareShare down and tap the lock so it is not cleared.',
    ];
  }
  if (b.includes('oneplus') || b.includes('oppo') || b.includes('realme')) {
    return [
      'Open Settings, then Battery, then App battery management (or Battery optimisation).',
      'Find SpareShare and choose Don\'t optimise (or Unrestricted).',
      'Open Settings, then Apps, then SpareShare, then Allow auto-launch (OnePlus: Auto-launch).',
      'In Recents, tap the lock icon on SpareShare so it stays open.',
    ];
  }
  if (b.includes('vivo') || b.includes('iqoo')) {
    return [
      'Open iManager, then App manager, then Autostart manager, and allow SpareShare.',
      'Open Settings, then Battery, then Background power consumption management, and allow high background power for SpareShare.',
    ];
  }
  if (b.includes('samsung')) {
    return [
      'Open Settings, then Apps, then SpareShare, then Battery, and choose Unrestricted.',
      'Open Settings, then Battery, then Background usage limits, and make sure SpareShare is not in Sleeping apps or Deep sleeping apps.',
    ];
  }
  if (b.includes('huawei') || b.includes('honor')) {
    return [
      'Open Settings, then Battery, then App launch, then SpareShare.',
      'Turn off Manage automatically and allow Auto-launch, Secondary launch and Run in background.',
    ];
  }
  return [
    'Open Settings, then Apps, then SpareShare, then Battery, and choose Unrestricted or Not optimised.',
    'If your phone has an Autostart or Auto-launch setting, allow it for SpareShare.',
  ];
};

export const openAppSettings = async (): Promise<PermissionState> => {
  try {
    await Linking.openSettings();
  } catch {
    // nothing to do
  }
  return 'unknown';
};

/* ---------- 4. Keep-alive service */

export const getKeepAliveState = async (): Promise<PermissionState> => {
  if (!keepAliveAvailable()) {
    return 'unavailable';
  }
  return (await isKeepAliveRunning()) ? 'granted' : 'denied';
};

/* ---------- Pool */

export const loadPermissionPool = async (): Promise<PermissionItem[]> => {
  const [notifications, battery, keepAlive] = await Promise.all([
    getNotificationState(),
    getBatteryState(),
    getKeepAliveState(),
  ]);

  return [
    {
      key: 'notifications',
      title: 'Notifications',
      why: 'Shows the "SpareShare is hosting" notice and alerts when a deploy finishes or an app goes down.',
      state: notifications,
      action: notifications === 'granted' ? 'Allowed' : 'Allow',
      request: requestNotifications,
    },
    {
      key: 'battery',
      title: 'Battery optimisation off',
      why: 'Android puts apps to sleep to save battery. Excluding SpareShare keeps the Linux environment and your servers awake.',
      state: battery,
      action: battery === 'granted' ? 'Done' : 'Open settings',
      request: requestBattery,
    },
    {
      key: 'autostart',
      title: 'Autostart and background limits',
      why: 'Some phones (Xiaomi, OnePlus, Vivo, Samsung) have their own background limits that only you can change.',
      state: 'unknown',
      action: 'Open app settings',
      request: openAppSettings,
      manualSteps: autostartSteps(),
    },
    {
      key: 'keepAlive',
      title: 'Hosting service',
      why: 'A foreground service that keeps the app process alive with a wake lock. It comes with the Android build.',
      state: keepAlive,
      action:
        keepAlive === 'unavailable'
          ? 'Not in this build'
          : keepAlive === 'granted'
            ? 'Running'
            : 'Start',
      request: async () => {
        const {startKeepAlive} = await import('./keepAlive');
        await startKeepAlive();
        return getKeepAliveState();
      },
    },
  ];
};
