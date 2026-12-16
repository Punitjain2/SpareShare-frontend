import AsyncStorage from '@react-native-async-storage/async-storage';

/* ============================================================
   Small boolean flags that persist across launches: which
   tutorials have been seen, whether the background-hosting
   checklist was shown. Failures are swallowed; a missing flag
   only means a tutorial shows once more.
   ============================================================ */

const PREFIX = '@app/flag/';

export const getFlag = async (name: string): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(PREFIX + name)) === '1';
  } catch {
    return false;
  }
};

export const setFlag = async (name: string, value = true): Promise<void> => {
  try {
    if (value) {
      await AsyncStorage.setItem(PREFIX + name, '1');
    } else {
      await AsyncStorage.removeItem(PREFIX + name);
    }
  } catch {
    // ignore
  }
};

export const getNumber = async (name: string): Promise<number | null> => {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + name);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
};

export const setNumber = async (name: string, value: number): Promise<void> => {
  try {
    await AsyncStorage.setItem(PREFIX + name, String(value));
  } catch {
    // ignore
  }
};

export const TUTORIALS = {
  dashboard: 'tutorial.dashboard.v1',
  scan: 'tutorial.scan.v1',
  createServer: 'tutorial.createServer.v1',
  devices: 'tutorial.devices.v1',
  backgroundAsked: 'background.asked.v1',
  installSeconds: 'install.lastSeconds',
};
