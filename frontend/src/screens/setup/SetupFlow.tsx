// import React, {useEffect, useRef, useState} from 'react';
// import {
//   Animated,
//   Easing,
//   KeyboardAvoidingView,
//   Platform,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   View,
// } from 'react-native';
// import {COLORS, g} from '../../theme';
// import {Brand, StatusChip} from '../../components/ui';
// import useLinuxEnvironment from '../../hooks/useLinuxEnvironment';
// import ScanScreen from './ScanScreen';
// import VerdictScreen from './VerdictScreen';
// import InstallScreen from './InstallScreen';
// import { saveDeviceInfo } from '../../services/setupServices';
// import {getAccessToken} from '../../services/authSession';
//
// /* ============================================================
//    Setup flow shell
//
//    scan -> verdict -> install, then onComplete().
//
//    This component is setup only. It no longer decides routing,
//    reads or writes the setup record, or renders the terminal
//    and dashboard. AppFlow owns all of that: it shows SetupFlow
//    only on a first login (or as the repair path when the
//    environment is missing), and after onComplete() it plays
//    the loading animation and opens the dashboard.
//
//    The environment hook is created once in MainScreen and
//    passed in here, so setup, dashboard and terminal all share
//    one live instance. Do not call useLinuxEnvironment() here.
//
//    Safe area and the status bar are handled by AppFlow.
//    ============================================================ */
//
// type Env = ReturnType<typeof useLinuxEnvironment>;
//
// type Step = 'scan' | 'verdict' | 'install';
//
// const STEPS: Array<{key: Step; label: string}> = [
//   {key: 'scan', label: 'Scan'},
//   {key: 'verdict', label: 'Result'},
//   {key: 'install', label: 'Install'},
// ];
//
// type Props = {
//   env: Env;
//   onComplete: () => void;
// };
//
//
//
// const SetupFlow = ({env, onComplete}: Props) => {
//   const [step, setStep] = useState<Step>('scan');
//
//   const progress = useRef(new Animated.Value(0)).current;
//
//   /* Animate the progress line between steps */
//   const stepIndex = STEPS.findIndex(item => item.key === step);
//
//   useEffect(() => {
//     Animated.timing(progress, {
//       toValue: (stepIndex + 1) / STEPS.length,
//       duration: 450,
//       easing: Easing.out(Easing.cubic),
//       useNativeDriver: false,
//     }).start();
//   }, [progress, stepIndex]);
//
//
// const handleScan = async () => {
//   try {
//     const info = await env.runDeviceScan();
//
//     if (!info) {
//       throw new Error('Device information could not be read.');
//     }
//
//     const token = await getAccessToken();   // define it here
//
//     if (!token) {
//       throw new Error('You are not logged in. Please log in again.');
//     }
//
//     const payload: SaveDeviceInfoPayload = {
//       androidId: info.androidId ?? '',
//       manufacturer: info.manufacturer ?? 'Unknown',
//       model: info.model ?? 'Unknown',
//       osName: 'Android',
//       osVersion: String(info.androidVersion ?? 'Unknown'),
//       appVersion: info.appVersion ?? '1.0.0',
//       architecture: info.architecture ?? 'unknown',
//       totalRam: Number.parseFloat(info.totalRam ?? '0'),
//       totalStorage: Number.parseFloat(info.totalStorage ?? '0'),
//       deviceType: 'android',
//     };
//
//     const response = await saveDeviceInfo(payload, token);
//     console.log('Device info saved:', response);
//   } catch (error) {
//     console.error('Scan or setup save failed:', error);
//   }
// };
//
//   const stepEnabled = (key: Step) => {
//     if (key === 'scan') {
//       return true;
//     }
//     return env.checked;
//   };
//
//   const goTo = (next: Step) => {
//     if (stepEnabled(next)) {
//       setStep(next);
//     }
//   };
//
//   const statusLabel = env.linuxReady
//     ? 'linux ready'
//     : env.checked
//       ? env.compatible
//         ? 'compatible'
//         : 'needs attention'
//       : 'setup';
//
//   return (
//     <View style={g.screenLight}>
//       <KeyboardAvoidingView
//         style={styles.keyboard}
//         behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
//         <ScrollView
//           contentContainerStyle={[g.scroll, styles.scrollPad]}
//           keyboardShouldPersistTaps="handled"
//           showsVerticalScrollIndicator={false}>
//           {/* Brand bar */}
//           <View style={styles.topBar}>
//             <Brand size={30} />
//             <StatusChip label={statusLabel} />
//           </View>
//
//           {/* Pill step navigation */}
//           <View style={styles.pillRow}>
//             {STEPS.map(item => {
//               const active = step === item.key;
//               const enabled = stepEnabled(item.key);
//
//               return (
//                 <Pressable
//                   key={item.key}
//                   disabled={!enabled}
//                   onPress={() => goTo(item.key)}
//                   style={[
//                     styles.pill,
//                     active && styles.pillActive,
//                     !enabled && styles.pillDisabled,
//                   ]}>
//                   <Text
//                     style={[
//                       styles.pillText,
//                       active && styles.pillTextActive,
//                     ]}>
//                     {item.label}
//                   </Text>
//                 </Pressable>
//               );
//             })}
//           </View>
//
//           {/* Progress line */}
//           <View style={styles.progressTrack}>
//             <Animated.View
//               style={[
//                 styles.progressFill,
//                 {
//                   width: progress.interpolate({
//                     inputRange: [0, 1],
//                     outputRange: ['0%', '100%'],
//                   }),
//                 },
//               ]}
//             />
//           </View>
//
//           {/* Screens */}
//           <View style={styles.body}>
//             {step === 'scan' && (
//               <ScanScreen
//                 checking={env.checking}
//                 checked={env.checked}
//                 checks={env.checks}
//                 onScan={handleScan}
//                 onDone={() => setStep('verdict')}
//               />
//             )}
//
//             {step === 'verdict' && (
//               <VerdictScreen
//                 compatible={env.compatible}
//                 checks={env.checks}
//                 deviceInfo={env.deviceInfo}
//                 checking={env.checking}
//                 onRescan={() => {
//                   setStep('scan');
//                   env.runDeviceScan();
//                 }}
//                 onContinue={() => goTo('install')}
//                 onBack={() => setStep('scan')}
//               />
//             )}
//
//             {step === 'install' && (
//               <InstallScreen
//                 linuxReady={env.linuxReady}
//                 installing={env.installing}
//                 compatible={env.compatible}
//                 setupStatus={env.setupStatus}
//                 setupMessage={env.setupMessage}
//                 onInstall={env.installLinux}
//                 /* Setup is finished here. AppFlow records the
//                    flag, plays the loading pass and opens the
//                    dashboard. */
//                 onOpenTerminal={onComplete}
//                 onRefresh={env.checkExistingEnvironment}
//                 onBack={() => goTo('verdict')}
//               />
//             )}
//           </View>
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </View>
//   );
// };
//
// const styles = StyleSheet.create({
//   keyboard: {
//     flex: 1,
//   },
//
//   scrollPad: {
//     paddingTop: 16,
//     paddingBottom: 20,
//   },
//
//   topBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 18,
//   },
//
//   pillRow: {
//     flexDirection: 'row',
//     gap: 7,
//     marginBottom: 12,
//   },
//
//   pill: {
//     flex: 1,
//     height: 36,
//     borderRadius: 999,
//     backgroundColor: COLORS.white,
//     borderWidth: 1,
//     borderColor: COLORS.offWhite,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//
//   pillActive: {
//     backgroundColor: COLORS.teal,
//     borderColor: COLORS.teal,
//   },
//
//   pillDisabled: {
//     opacity: 0.4,
//   },
//
//   pillText: {
//     fontSize: 11,
//     fontWeight: '700',
//     color: COLORS.mutedSand,
//   },
//
//   pillTextActive: {
//     color: COLORS.offWhite,
//   },
//
//   progressTrack: {
//     height: 4,
//     borderRadius: 3,
//     backgroundColor: COLORS.offWhite,
//     overflow: 'hidden',
//     marginBottom: 24,
//   },
//
//   progressFill: {
//     height: '100%',
//     borderRadius: 3,
//     backgroundColor: COLORS.teal,
//   },
//
//   body: {
//     flexGrow: 1,
//   },
// });
//
// export default SetupFlow;







import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {COLORS, g} from '../../theme';
import {Brand, StatusChip} from '../../components/ui';

import useLinuxEnvironment from '../../hooks/useLinuxEnvironment';
import ScanScreen from './ScanScreen';
import VerdictScreen from './VerdictScreen';
import InstallScreen from './InstallScreen';

import {getFreshAccessToken} from '../../services/apiClient';

import {
  saveDeviceInfo,
} from '../../services/setupServices';

import type {
  SaveDeviceInfoPayload,
} from '../../services/setupServices';

/* ============================================================
   Setup Flow

   Flow:
   scan -> restore token -> save device info
   -> verdict -> install Linux -> dashboard

   Authentication:
   - Tokens are restored from Android Keychain.
   - Expired access tokens are not sent to the API.
   - Automatic refresh can be added after the backend
     refresh-token endpoint is confirmed.

   Device information:
   - Scan happens once.
   - API save can be retried without scanning again.
   - Verdict screen opens only after successful API save.
   ============================================================ */

type Env = ReturnType<typeof useLinuxEnvironment>;

type Step = 'scan' | 'verdict' | 'install';

type DeviceSaveState =
  | 'idle'
  | 'scanning'
  | 'saving'
  | 'saved'
  | 'error';

const STEPS: Array<{key: Step; label: string}> = [
  {key: 'scan', label: 'Scan'},
  {key: 'verdict', label: 'Result'},
  {key: 'install', label: 'Install'},
];

type Props = {
  env: Env;
  onComplete: () => void;
};

const SetupFlow = ({env, onComplete}: Props) => {
  const [step, setStep] = useState<Step>('scan');

  const [deviceSaveState, setDeviceSaveState] =
    useState<DeviceSaveState>('idle');

  const [deviceSaveError, setDeviceSaveError] = useState('');

  const progress = useRef(new Animated.Value(0)).current;

  // Keep the scanned result for API retry.
  const scannedInfoRef = useRef<any>(null);

  // Prevent duplicate scans and duplicate API requests.
  const scanLockRef = useRef(false);
  const saveLockRef = useRef(false);

  /* =========================================================
     RESTORE AND VALIDATE ACCESS TOKEN
     ========================================================= */

  // Refreshes the access token when it has expired, so setup does not
  // send the owner back to the login screen every 15 minutes.
  const getValidAccessToken = (): Promise<string> => getFreshAccessToken();

  /* =========================================================
     SAVE DEVICE INFORMATION
     ========================================================= */

  const persistDeviceInfo = async (
    info: any,
    existingToken?: string,
  ): Promise<boolean> => {
    if (saveLockRef.current) {
      return false;
    }

    saveLockRef.current = true;

    setDeviceSaveState('saving');
    setDeviceSaveError('');

    try {
      // Restore again when retrying an earlier failed API request.
      const token = existingToken ?? (await getValidAccessToken());

      const safeNumber = (value: unknown): number => {
        const parsed = Number.parseFloat(String(value ?? '0'));
        return Number.isFinite(parsed) ? parsed : 0;
      };

      const payload: SaveDeviceInfoPayload = {
        androidId: info.androidId ?? '',
        manufacturer: info.manufacturer ?? 'Unknown',
        model: info.model ?? 'Unknown',
        osName: 'Android',
        osVersion: String(info.androidVersion ?? 'Unknown'),
        appVersion: info.appVersion ?? '1.0.0',
        architecture: info.architecture ?? 'unknown',
        totalRam: safeNumber(info.totalRam),
        totalStorage: safeNumber(info.totalStorage),
        deviceType: 'android',
      };

      // Existing API endpoint: POST /api/setup/saveInfo
      const response = await saveDeviceInfo(payload, token);

      if (response.success === false) {
        throw new Error(
          response.message || 'Unable to save device information.',
        );
      }

      setDeviceSaveState('saved');
      setDeviceSaveError('');

      return true;
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save device information.';

      setDeviceSaveState('error');
      setDeviceSaveError(message);

      return false;
    } finally {
      saveLockRef.current = false;
    }
  };

  /* =========================================================
     DEVICE SCAN
     ========================================================= */

  const handleScan = async (): Promise<void> => {
    if (scanLockRef.current || saveLockRef.current) {
      return;
    }

    scanLockRef.current = true;
    scannedInfoRef.current = null;

    setDeviceSaveState('scanning');
    setDeviceSaveError('');

    try {
      // Check authentication before running the device scan.
      const token = await getValidAccessToken();

      // Run the existing native Android device scan.
      const info = await env.runDeviceScan();

      if (!info) {
        throw new Error(
          'Device information could not be read. Please try again.',
        );
      }

      // Preserve scan result so API save can be retried.
      scannedInfoRef.current = info;

      await persistDeviceInfo(info, token);
    } catch (error: unknown) {
      setDeviceSaveState('error');

      setDeviceSaveError(
        error instanceof Error
          ? error.message
          : 'Device scan failed. Please try again.',
      );
    } finally {
      scanLockRef.current = false;
    }
  };

  /* =========================================================
     RETRY
     ========================================================= */

  const handleRetry = (): void => {
    if (scannedInfoRef.current) {
      // Device scan succeeded earlier.
      // Retry only the backend save request.
      void persistDeviceInfo(scannedInfoRef.current);
      return;
    }

    // Previous device scan did not complete.
    void handleScan();
  };

  /* =========================================================
     RESCAN
     ========================================================= */

  const handleRescan = (): void => {
    if (scanLockRef.current || saveLockRef.current) {
      return;
    }

    scannedInfoRef.current = null;

    setDeviceSaveState('idle');
    setDeviceSaveError('');
    setStep('scan');

    void handleScan();
  };

  /* =========================================================
     STEP PROGRESS
     ========================================================= */

  const stepIndex = STEPS.findIndex(item => item.key === step);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: (stepIndex + 1) / STEPS.length,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, stepIndex]);

  // Do not allow the user to bypass device-info persistence.
  const stepEnabled = (key: Step): boolean => {
    if (key === 'scan') {
      return true;
    }

    return (
      env.checked &&
      deviceSaveState === 'saved'
    );
  };

  const goTo = (next: Step): void => {
    if (stepEnabled(next)) {
      setStep(next);
    }
  };

  /* =========================================================
     AUTOMATIC SCAN COMPLETION
     ========================================================= */

  const handleScanDone = useCallback(() => {
    if (
      env.checked &&
      deviceSaveState === 'saved'
    ) {
      setStep('verdict');
    }
  }, [env.checked, deviceSaveState]);

  /* =========================================================
     STATUS
     ========================================================= */

  const statusLabel =
    deviceSaveState === 'scanning'
      ? 'scanning'
      : deviceSaveState === 'saving'
        ? 'saving device info'
        : deviceSaveState === 'error'
          ? 'save failed'
          : deviceSaveState === 'saved'
            ? 'device saved'
            : env.linuxReady
              ? 'linux ready'
              : env.checked
                ? env.compatible
                  ? 'compatible'
                  : 'needs attention'
                : 'setup';

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <View style={g.screenLight}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        <ScrollView
          contentContainerStyle={[g.scroll, styles.scrollPad]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          {/* Brand bar */}
          <View style={styles.topBar}>
            <Brand size={30} />
            <StatusChip label={statusLabel} />
          </View>

          {/* Step navigation */}
          <View style={styles.pillRow}>
            {STEPS.map(item => {
              const active = step === item.key;
              const enabled = stepEnabled(item.key);

              return (
                <Pressable
                  key={item.key}
                  disabled={!enabled}
                  onPress={() => goTo(item.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.label} setup step`}
                  accessibilityState={{
                    selected: active,
                    disabled: !enabled,
                  }}
                  style={[
                    styles.pill,
                    active && styles.pillActive,
                    !enabled && styles.pillDisabled,
                  ]}>

                  <Text
                    style={[
                      styles.pillText,
                      active && styles.pillTextActive,
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Progress line */}
          <View
            style={styles.progressTrack}
            accessibilityLabel={`Setup progress ${Math.round(((stepIndex + 1) / STEPS.length) * 100)} percent`}>

            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>

          {/* Setup screens */}
          <View style={styles.body}>

            {step === 'scan' && (
              <>
                <ScanScreen
                  checking={env.checking}
                  checked={env.checked}
                  checks={env.checks}
                  canContinue={deviceSaveState === 'saved'}
                  onScan={() => {
                    void handleScan();
                  }}
                  onDone={handleScanDone}
                />

                {/* Saving device info */}
                {deviceSaveState === 'saving' && (
                  <View
                    style={styles.saveNotice}
                    accessibilityLiveRegion="polite">

                    <ActivityIndicator color={COLORS.teal} />

                    <Text style={styles.saveNoticeText}>
                      Saving device information...
                    </Text>
                  </View>
                )}

                {/* Successful device-info save */}
                {deviceSaveState === 'saved' && (
                  <View
                    style={styles.successNotice}
                    accessibilityLiveRegion="polite">

                    <Text style={styles.successNoticeText}>
                      Device information saved successfully.
                    </Text>
                  </View>
                )}

                {/* Scan or API save error */}
                {deviceSaveState === 'error' && (
                  <View
                    style={styles.saveError}
                    accessibilityLiveRegion="polite">

                    <Text
                      accessibilityRole="alert"
                      style={styles.saveErrorText}>
                      {deviceSaveError}
                    </Text>

                    <Pressable
                      onPress={handleRetry}
                      disabled={scanLockRef.current || saveLockRef.current}
                      accessibilityRole="button"
                      accessibilityLabel={
                        scannedInfoRef.current
                          ? 'Retry saving device information'
                          : 'Retry device scan'
                      }
                      style={styles.retryButton}>

                      <Text style={styles.retryButtonText}>
                        {scannedInfoRef.current
                          ? 'Retry save'
                          : 'Retry scan'}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </>
            )}

            {step === 'verdict' && (
              <VerdictScreen
                compatible={env.compatible}
                checks={env.checks}
                deviceInfo={env.deviceInfo}
                checking={env.checking}
                onRescan={handleRescan}
                onContinue={() => goTo('install')}
                onBack={() => setStep('scan')}
              />
            )}

            {step === 'install' && (
              <InstallScreen
                linuxReady={env.linuxReady}
                installing={env.installing}
                compatible={env.compatible}
                setupStatus={env.setupStatus}
                setupMessage={env.setupMessage}
                onInstall={env.installLinux}
                onOpenTerminal={onComplete}
                onRefresh={env.checkExistingEnvironment}
                onBack={() => goTo('verdict')}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

/* ============================================================
   STYLES
   ============================================================ */

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
  },

  scrollPad: {
    paddingTop: 16,
    paddingBottom: 20,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  pillRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 12,
  },

  pill: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.offWhite,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  pillActive: {
    backgroundColor: COLORS.teal,
    borderColor: COLORS.teal,
  },

  pillDisabled: {
    opacity: 0.4,
  },

  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.mutedSand,
  },

  pillTextActive: {
    color: COLORS.offWhite,
  },

  progressTrack: {
    height: 4,
    borderRadius: 3,
    backgroundColor: COLORS.offWhite,
    overflow: 'hidden',
    marginBottom: 24,
  },

  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.teal,
  },

  body: {
    flexGrow: 1,
  },

  saveNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.mist,
  },

  saveNoticeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.tealDark,
  },

  successNotice: {
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.mist,
  },

  successNoticeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.tealDark,
    textAlign: 'center',
  },

  saveError: {
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.errorBg,
  },

  saveErrorText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.errorText,
  },

  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.teal,
  },

  retryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default SetupFlow;
