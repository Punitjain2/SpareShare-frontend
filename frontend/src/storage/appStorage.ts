import AsyncStorage from '@react-native-async-storage/async-storage';

/* ============================================================
   Persistent app records.

   AsyncStorage instead of SQLite on purpose: we store two tiny
   records (session, setup flag) with no queries or relations.
   SQLite would add a native dependency for nothing. If deploy
   history or logs need storing later, migrate to SQLite then.

   The setup flag is a routing hint only. The native readiness
   check stays the source of truth and corrects the flag when
   they disagree (for example after a reinstall).
   ============================================================ */

const KEYS = {
  SESSION: '@app/session',
  SETUP: '@app/setup',
};

export type Session = {
  email: string;
  deviceId: string;
  signedInAt: string;
};

export type SetupRecord = {
  complete: true;
  installedAt: string;
  method: 'in-app' | 'preexisting';
};

/* Session */

export const saveSession = async (session: Session): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.SESSION, JSON.stringify(session));
  } catch (error) {
    console.log('saveSession failed:', error);
  }
};

export const getSession = async (): Promise<Session | null> => {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SESSION);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch (error) {
    console.log('getSession failed:', error);
    return null;
  }
};

export const clearSession = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(KEYS.SESSION);
  } catch (error) {
    console.log('clearSession failed:', error);
  }
};

/* Setup record */

export const markSetupComplete = async (
  method: SetupRecord['method'] = 'in-app',
): Promise<void> => {
  try {
    const existing = await AsyncStorage.getItem(KEYS.SETUP);
    if (existing) {
      return;
    }

    const record: SetupRecord = {
      complete: true,
      installedAt: new Date().toISOString(),
      method,
    };

    await AsyncStorage.setItem(KEYS.SETUP, JSON.stringify(record));
  } catch (error) {
    console.log('markSetupComplete failed:', error);
  }
};

export const getSetupRecord = async (): Promise<SetupRecord | null> => {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETUP);
    return raw ? (JSON.parse(raw) as SetupRecord) : null;
  } catch (error) {
    console.log('getSetupRecord failed:', error);
    return null;
  }
};

export const clearSetupRecord = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(KEYS.SETUP);
  } catch (error) {
    console.log('clearSetupRecord failed:', error);
  }
};
