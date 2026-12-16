// import React, {useCallback, useEffect, useRef, useState} from 'react';
// import {
//   Animated,
//   Easing,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StyleSheet,
//   Text,
//   View,
// } from 'react-native';
// import {COLORS} from '../../theme';
// import {
//   DeviceDetails,
//   formatBytes,
//   getDeviceDetails,
// } from '../../utils/deviceDetails';
//
// /* ============================================================
//    DashboardScreen
//
//    The home screen after setup. No setup timeline here.
//
//    Interaction model:
//    - pull down to refresh device readings
//    - every card gives press feedback (spring scale)
//    - the ready dot pulses while the environment is live
//    - the storage bar animates to the real used fraction
//    - device details expand on tap; the Android ID is
//      selectable for copying
//
//    Honesty model: real readings come from
//    react-native-device-info. Anything not wired yet says so
//    plainly. No invented numbers.
//    ============================================================ */
//
// type Props = {
//   linuxReady: boolean;
//   terminalRunning: boolean;
//   deviceInfo?: any;
//   onOpenTerminal: () => void;
//   onCreateServer: () => void;
//   onDeployProject: () => void;
// };
//
// /* ---------- small interactive wrapper: spring press scale */
//
// const PressCard = ({
//   onPress,
//   style,
//   children,
//   disabled,
// }: {
//   onPress: () => void;
//   style?: any;
//   children: React.ReactNode;
//   disabled?: boolean;
// }) => {
//   const scale = useRef(new Animated.Value(1)).current;
//
//   const to = (v: number) =>
//     Animated.spring(scale, {
//       toValue: v,
//       useNativeDriver: true,
//       speed: 40,
//       bounciness: 5,
//     }).start();
//
//   return (
//     <Pressable
//       onPress={onPress}
//       disabled={disabled}
//       onPressIn={() => to(0.97)}
//       onPressOut={() => to(1)}
//       android_ripple={{color: 'rgba(17, 106, 123, 0.08)'}}>
//       <Animated.View
//         style={[style, disabled && styles.disabled, {transform: [{scale}]}]}>
//         {children}
//       </Animated.View>
//     </Pressable>
//   );
// };
//
// /* ---------- pulsing live dot */
//
// const LiveDot = ({on}: {on: boolean}) => {
//   const pulse = useRef(new Animated.Value(0)).current;
//
//   useEffect(() => {
//     if (!on) {
//       pulse.setValue(0);
//       return;
//     }
//     const loop = Animated.loop(
//       Animated.sequence([
//         Animated.timing(pulse, {
//           toValue: 1,
//           duration: 800,
//           easing: Easing.inOut(Easing.sin),
//           useNativeDriver: true,
//         }),
//         Animated.timing(pulse, {
//           toValue: 0,
//           duration: 800,
//           easing: Easing.inOut(Easing.sin),
//           useNativeDriver: true,
//         }),
//       ]),
//     );
//     loop.start();
//     return () => loop.stop();
//   }, [on, pulse]);
//
//   return (
//     <View style={styles.dotWrap}>
//       {on && (
//         <Animated.View
//           style={[
//             styles.dotHalo,
//             {
//               opacity: pulse.interpolate({
//                 inputRange: [0, 1],
//                 outputRange: [0.5, 0],
//               }),
//               transform: [
//                 {
//                   scale: pulse.interpolate({
//                     inputRange: [0, 1],
//                     outputRange: [1, 2.1],
//                   }),
//                 },
//               ],
//             },
//           ]}
//         />
//       )}
//       <View style={[styles.dot, on ? styles.dotOn : styles.dotOff]} />
//     </View>
//   );
// };
//
// /* ---------- main screen */
//
// const DashboardScreen = ({
//   linuxReady,
//   terminalRunning,
//   deviceInfo,
//   onOpenTerminal,
//   onCreateServer,
//   onDeployProject,
// }: Props) => {
//   const [details, setDetails] = useState<DeviceDetails | null>(null);
//   const [refreshing, setRefreshing] = useState(false);
//   const [showDetails, setShowDetails] = useState(false);
//
//   const enter = useRef(new Animated.Value(0)).current;
//   const bar = useRef(new Animated.Value(0)).current;
//   const chevron = useRef(new Animated.Value(0)).current;
//
//   const load = useCallback(async () => {
//     try {
//       const d = await getDeviceDetails();
//       setDetails(d);
//       const used = d.totalStorageBytes - d.freeStorageBytes;
//       const frac =
//         d.totalStorageBytes > 0
//           ? Math.min(Math.max(used / d.totalStorageBytes, 0), 1)
//           : 0;
//       Animated.timing(bar, {
//         toValue: frac,
//         duration: 700,
//         easing: Easing.out(Easing.cubic),
//         useNativeDriver: false,
//       }).start();
//     } catch {
//       setDetails(null);
//     }
//   }, [bar]);
//
//   /* One entrance pass, then load real readings */
//   useEffect(() => {
//     Animated.timing(enter, {
//       toValue: 1,
//       duration: 420,
//       easing: Easing.out(Easing.cubic),
//       useNativeDriver: true,
//     }).start();
//     load();
//   }, [enter, load]);
//
//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     await load();
//     setRefreshing(false);
//   }, [load]);
//
//   useEffect(() => {
//     console.log('========== UCDProject Dashboard ==========');
//
//     console.log('Linux Ready:', linuxReady);
//     console.log('Terminal Running:', terminalRunning);
//     console.log('Device Info:', deviceInfo);
//
//     console.log('Device Details:', details);
//
//     console.log('==========================================');
//   }, [linuxReady, terminalRunning, deviceInfo, details]);
//
//   const toggleDetails = () => {
//     const next = !showDetails;
//     setShowDetails(next);
//     Animated.timing(chevron, {
//       toValue: next ? 1 : 0,
//       duration: 180,
//       useNativeDriver: true,
//     }).start();
//   };
//
//   /* Free system RAM only exists if the native scan passed it in */
//   const freeRam =
//     deviceInfo?.freeRam ?? deviceInfo?.availableRam ?? null;
//
//   const detailRows: Array<{key: string; value: string; mono?: boolean}> =
//     details
//       ? [
//           {key: 'Manufacturer', value: details.manufacturer},
//           {key: 'Model', value: details.model},
//           {
//             key: 'Operating system',
//             value: `${details.osName} ${details.osVersion}`,
//           },
//           {key: 'App version', value: details.appVersion},
//           {key: 'Architecture', value: details.architecture, mono: true},
//           {key: 'Android ID', value: details.androidId, mono: true},
//         ]
//       : [];
//
//
//
//   return (
//     <ScrollView
//       style={styles.root}
//       contentContainerStyle={styles.content}
//       showsVerticalScrollIndicator={false}
//       refreshControl={
//         <RefreshControl
//           refreshing={refreshing}
//           onRefresh={onRefresh}
//           colors={[COLORS.teal]}
//           progressBackgroundColor={COLORS.white}
//         />
//       }>
//       <Animated.View
//         style={{
//           opacity: enter,
//           transform: [
//             {
//               translateY: enter.interpolate({
//                 inputRange: [0, 1],
//                 outputRange: [14, 0],
//               }),
//             },
//           ],
//         }}>
//         {/* Header */}
//         <View style={styles.headerRow}>
//           <Text style={styles.title}>Dashboard</Text>
//           <View
//             style={[
//               styles.pill,
//               linuxReady ? styles.pillReady : styles.pillOffline,
//             ]}>
//             <LiveDot on={linuxReady} />
//             <Text
//               style={[
//                 styles.pillText,
//                 linuxReady ? styles.pillTextReady : styles.pillTextOffline,
//               ]}>
//               {linuxReady ? 'Ready' : 'Offline'}
//             </Text>
//           </View>
//         </View>
//         <Text style={styles.subtitle}>
//           This phone is set up as a server host. Pull down to refresh.
//         </Text>
//
//         {/* Environment card */}
//         <View style={styles.envCard}>
//           <Text style={styles.envTitle}>Environment</Text>
//
//           <View style={styles.envRow}>
//             <Text style={styles.envKey}>Linux environment</Text>
//             <Text style={[styles.envVal, !linuxReady && styles.envValWarn]}>
//               {linuxReady ? 'Ready' : 'Not ready'}
//             </Text>
//           </View>
//
//           <View style={styles.envDivider} />
//
//           <View style={styles.envRow}>
//             <Text style={styles.envKey}>Terminal session</Text>
//             <Text
//               style={[styles.envVal, !terminalRunning && styles.envValDim]}>
//               {terminalRunning ? 'Running' : 'Stopped'}
//             </Text>
//           </View>
//
//           <PressCard
//             onPress={onOpenTerminal}
//             disabled={!linuxReady}
//             style={styles.terminalBtn}>
//             <Text style={styles.terminalBtnText}>Open terminal</Text>
//           </PressCard>
//         </View>
//
//         {/* Resources */}
//         <Text style={styles.sectionTitle}>Resources</Text>
//
//         <View style={styles.storageCard}>
//           <View style={styles.storageTop}>
//             <Text style={styles.cardLabel}>Storage</Text>
//             <Text style={styles.storageValue}>
//               {details
//                 ? `${formatBytes(details.freeStorageBytes)} free of ${formatBytes(details.totalStorageBytes)}`
//                 : 'Reading device'}
//             </Text>
//           </View>
//           <View style={styles.barTrack}>
//             <Animated.View
//               style={[
//                 styles.barFill,
//                 {
//                   width: bar.interpolate({
//                     inputRange: [0, 1],
//                     outputRange: ['0%', '100%'],
//                   }),
//                 },
//               ]}
//             />
//           </View>
//           <Text style={styles.barCaption}>Used space on this device</Text>
//         </View>
//
//         <View style={styles.metricRow}>
//           <View style={styles.metricCard}>
//             <Text style={styles.cardLabel}>Total RAM</Text>
//             <Text style={styles.metricValue}>
//               {details ? formatBytes(details.totalRamBytes) : 'Reading'}
//             </Text>
//             {freeRam != null && (
//               <Text style={styles.metricSub}>{String(freeRam)} free</Text>
//             )}
//           </View>
//           <View style={styles.metricCard}>
//             <Text style={styles.cardLabel}>Servers</Text>
//             <Text style={styles.metricValue}>None yet</Text>
//             <Text style={styles.metricSub}>Create one below</Text>
//           </View>
//         </View>
//
//         {/* Device details, expandable */}
//         <PressCard onPress={toggleDetails} style={styles.detailsCard}>
//           <View style={styles.detailsHeader}>
//             <View>
//               <Text style={styles.detailsTitle}>Device details</Text>
//               <Text style={styles.detailsSub}>
//                 {details
//                   ? `${details.manufacturer} ${details.model}`
//                   : 'Reading device'}
//               </Text>
//             </View>
//             <Animated.Text
//               style={[
//                 styles.detailsChevron,
//                 {
//                   transform: [
//                     {
//                       rotate: chevron.interpolate({
//                         inputRange: [0, 1],
//                         outputRange: ['0deg', '90deg'],
//                       }),
//                     },
//                   ],
//                 },
//               ]}>
//               {'\u203A'}
//             </Animated.Text>
//           </View>
//
//           {showDetails && details && (
//             <View style={styles.detailsBody}>
//               {detailRows.map(row => (
//                 <View key={row.key} style={styles.detailRow}>
//                   <Text style={styles.detailKey}>{row.key}</Text>
//                   <Text
//                     selectable
//                     numberOfLines={1}
//                     style={[styles.detailVal, row.mono && styles.mono]}>
//                     {row.value}
//                   </Text>
//                 </View>
//               ))}
//             </View>
//           )}
//         </PressCard>
//
//         {/* Servers */}
//         <Text style={styles.sectionTitle}>Your servers</Text>
//         <View style={styles.emptyCard}>
//           <Text style={styles.emptyTitle}>No servers yet</Text>
//           <Text style={styles.emptyBody}>
//             Create one to start hosting from this phone.
//           </Text>
//           <PressCard onPress={onCreateServer} style={styles.primaryBtn}>
//             <Text style={styles.primaryBtnText}>Create server</Text>
//           </PressCard>
//         </View>
//
//         {/* Deploy */}
//         <Text style={styles.sectionTitle}>Deploy</Text>
//         <PressCard onPress={onDeployProject} style={styles.deployCard}>
//           <View style={styles.deployTextWrap}>
//             <Text style={styles.deployTitle}>Deploy from GitHub</Text>
//             <Text style={styles.deployBody}>
//               Pull a repository and run it on this device.
//             </Text>
//           </View>
//           <Text style={styles.deployChevron}>{'\u203A'}</Text>
//         </PressCard>
//       </Animated.View>
//     </ScrollView>
//   );
// };
//
// const INK = '#1E3335';
// const MUTED = '#5E7577';
// const LINE = '#DDD3B8';
//
// const styles = StyleSheet.create({
//   root: {
//     flex: 1,
//     backgroundColor: COLORS.cream,
//   },
//   content: {
//     paddingHorizontal: 18,
//     paddingTop: 16,
//     paddingBottom: 28,
//   },
//
//   headerRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   title: {
//     fontSize: 26,
//     fontWeight: '800',
//     letterSpacing: -0.5,
//     color: INK,
//   },
//   subtitle: {
//     marginTop: 4,
//     fontSize: 13,
//     color: MUTED,
//   },
//
//   pill: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     paddingHorizontal: 11,
//     paddingVertical: 6,
//     borderRadius: 999,
//     borderWidth: 1,
//   },
//   pillReady: {
//     backgroundColor: '#C2DEDC',
//     borderColor: '#C2DEDC',
//   },
//   pillOffline: {
//     backgroundColor: 'transparent',
//     borderColor: '#CDC2AE',
//   },
//   pillText: {
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   pillTextReady: {
//     color: COLORS.tealDark,
//   },
//   pillTextOffline: {
//     color: '#8C8468',
//   },
//
//   dotWrap: {
//     width: 10,
//     height: 10,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   dotHalo: {
//     position: 'absolute',
//     width: 10,
//     height: 10,
//     borderRadius: 5,
//     backgroundColor: COLORS.teal,
//   },
//   dot: {
//     width: 7,
//     height: 7,
//     borderRadius: 4,
//   },
//   dotOn: {
//     backgroundColor: COLORS.teal,
//   },
//   dotOff: {
//     backgroundColor: '#8C8468',
//   },
//
//   envCard: {
//     marginTop: 18,
//     borderRadius: 16,
//     backgroundColor: COLORS.tealDark,
//     padding: 18,
//   },
//   envTitle: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: '#C2DEDC',
//     marginBottom: 10,
//   },
//   envRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingVertical: 9,
//   },
//   envKey: {
//     fontSize: 14,
//     color: '#C2DEDC',
//   },
//   envVal: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: COLORS.cream,
//   },
//   envValDim: {
//     color: '#8FB4B0',
//     fontWeight: '600',
//   },
//   envValWarn: {
//     color: '#E8C07D',
//   },
//   envDivider: {
//     height: 1,
//     backgroundColor: 'rgba(236, 229, 199, 0.12)',
//   },
//   terminalBtn: {
//     marginTop: 14,
//     borderRadius: 12,
//     borderWidth: 1.5,
//     borderColor: '#C2DEDC',
//     paddingVertical: 12,
//     alignItems: 'center',
//   },
//   terminalBtnText: {
//     fontSize: 14.5,
//     fontWeight: '700',
//     color: COLORS.cream,
//   },
//
//   sectionTitle: {
//     marginTop: 24,
//     marginBottom: 10,
//     fontSize: 15,
//     fontWeight: '800',
//     color: INK,
//   },
//
//   cardLabel: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: MUTED,
//   },
//
//   storageCard: {
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: LINE,
//     backgroundColor: COLORS.white,
//     padding: 16,
//   },
//   storageTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 12,
//   },
//   storageValue: {
//     fontSize: 12.5,
//     fontWeight: '700',
//     color: INK,
//   },
//   barTrack: {
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: '#EDE7D4',
//     overflow: 'hidden',
//   },
//   barFill: {
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: COLORS.teal,
//   },
//   barCaption: {
//     marginTop: 8,
//     fontSize: 11,
//     color: MUTED,
//   },
//
//   metricRow: {
//     flexDirection: 'row',
//     gap: 10,
//     marginTop: 10,
//   },
//   metricCard: {
//     flex: 1,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: LINE,
//     backgroundColor: COLORS.white,
//     padding: 16,
//   },
//   metricValue: {
//     marginTop: 6,
//     fontSize: 17,
//     fontWeight: '800',
//     color: INK,
//   },
//   metricSub: {
//     marginTop: 4,
//     fontSize: 11,
//     color: MUTED,
//   },
//
//   detailsCard: {
//     marginTop: 10,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: LINE,
//     backgroundColor: COLORS.white,
//     padding: 16,
//   },
//   detailsHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   detailsTitle: {
//     fontSize: 14,
//     fontWeight: '800',
//     color: INK,
//   },
//   detailsSub: {
//     marginTop: 2,
//     fontSize: 12,
//     color: MUTED,
//   },
//   detailsChevron: {
//     fontSize: 22,
//     color: COLORS.teal,
//   },
//   detailsBody: {
//     marginTop: 12,
//     borderTopWidth: 1,
//     borderTopColor: '#F0EAD9',
//     paddingTop: 6,
//   },
//   detailRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 12,
//     paddingVertical: 7,
//   },
//   detailKey: {
//     fontSize: 12.5,
//     color: MUTED,
//   },
//   detailVal: {
//     flex: 1,
//     textAlign: 'right',
//     fontSize: 12.5,
//     fontWeight: '700',
//     color: INK,
//   },
//   mono: {
//     fontFamily: 'monospace',
//     fontWeight: '400',
//     fontSize: 11.5,
//   },
//
//   emptyCard: {
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: LINE,
//     backgroundColor: COLORS.white,
//     padding: 18,
//   },
//   emptyTitle: {
//     fontSize: 15,
//     fontWeight: '700',
//     color: INK,
//   },
//   emptyBody: {
//     marginTop: 4,
//     fontSize: 13,
//     color: MUTED,
//   },
//   primaryBtn: {
//     marginTop: 14,
//     alignSelf: 'flex-start',
//     borderRadius: 12,
//     backgroundColor: COLORS.teal,
//     paddingHorizontal: 18,
//     paddingVertical: 11,
//   },
//   primaryBtnText: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: COLORS.cream,
//   },
//
//   deployCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: LINE,
//     backgroundColor: COLORS.white,
//     padding: 18,
//   },
//   deployTextWrap: {
//     flex: 1,
//   },
//   deployTitle: {
//     fontSize: 15,
//     fontWeight: '700',
//     color: INK,
//   },
//   deployBody: {
//     marginTop: 3,
//     fontSize: 13,
//     color: MUTED,
//   },
//   deployChevron: {
//     fontSize: 24,
//     color: COLORS.teal,
//     marginLeft: 10,
//   },
//
//   pressed: {
//     opacity: 0.85,
//   },
//   disabled: {
//     opacity: 0.45,
//   },
// });
//
// export default DashboardScreen;

import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import InfoTip from '../../components/InfoTip';
import CoachMarks from '../../components/CoachMarks';
import {TUTORIALS} from '../../storage/flags';

/* ============================================================
   DashboardScreen

   The home screen after setup. Everything it shows comes in
   through props: the device figures from the native scan and the
   server figures from GET /api/dashboard/summary.

   Motion uses React Native's own Animated, so there is nothing
   extra to install:
   - sections fade and rise in one after another on first show
   - numbers count up to their value
   - the storage and memory bars fill
   - a running status has a soft pulse
   - cards shrink slightly while pressed
   When the phone has "Remove animations" switched on, everything
   appears at once and nothing loops.
   ============================================================ */

type ServerStatus = 'running' | 'stopped' | 'error';

type ServerSummary = {
  id: string;
  name: string;
  runtime?: string;
  status: ServerStatus;
  port?: number;
  totalRequests?: number;
  health?: string;
};

type Props = {
  linuxReady: boolean;
  terminalRunning: boolean;
  deviceInfo?: any;

  onOpenTerminal: () => void;
  onCreateServer: () => void;
  onDeployProject: () => void;

  // Navigation into the hosting screens.
  onOpenServer?: (serverId: string) => void;
  onOpenServers?: () => void;
  onOpenDevices?: () => void;
  onOpenNotifications?: () => void;
  onOpenAccount?: () => void;
  onOpenBackground?: () => void;
  unreadNotifications?: number;

  // Live values from GET /api/dashboard/summary.
  servers?: ServerSummary[] | null;
  serverRegistryReady?: boolean;
  deploymentCount?: number | null;
  cloudflareConnected?: boolean;
};

const C = {
  teal: '#116A7B',
  dark: '#0B4C59',
  deep: '#0E5A6A',
  glow: '#1C8C9F',
  soft: '#C2DEDC',
  mist: '#EEF6F6',
  white: '#FFFFFF',
  background: '#F3F7F7',
  ink: '#16313A',
  muted: '#5F7378',
  line: '#DCE8E9',
  green: '#2F9E78',
  greenSoft: '#DDF3EA',
  amber: '#C28A2E',
  amberSoft: '#FBF0DB',
  red: '#C2543E',
  redSoft: '#FBE9E5',
  violet: '#6C63B5',
  violetSoft: '#ECEAF8',
  blue: '#2F7FB8',
  blueSoft: '#E3F0F9',
};

/* ---------- Values */

const getValue = (info: any, keys: string[]): unknown => {
  for (const key of keys) {
    const value = info?.[key];

    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return null;
};

const parseGB = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const match = value.trim().match(/^([\d.]+)\s*(B|KB|MB|GB|TB)?$/i);

  if (!match) {
    return null;
  }

  const amount = Number(match[1]);
  const unit = (match[2] || 'GB').toUpperCase();

  if (!Number.isFinite(amount)) {
    return null;
  }

  switch (unit) {
    case 'B':
      return amount / 1024 ** 3;
    case 'KB':
      return amount / 1024 ** 2;
    case 'MB':
      return amount / 1024;
    case 'TB':
      return amount * 1024;
    default:
      return amount;
  }
};

const formatGB = (value: unknown): string => {
  const gb = parseGB(value);
  return gb === null ? 'Not available' : `${gb.toFixed(1)} GB`;
};

const getUsagePercent = (total: unknown, free: unknown): number | null => {
  const totalGB = parseGB(total);
  const freeGB = parseGB(free);

  if (totalGB === null || freeGB === null || totalGB <= 0) {
    return null;
  }

  return Math.min(100, Math.max(0, ((totalGB - freeGB) / totalGB) * 100));
};

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
};

/* ---------- Motion */

/* True when the phone asks apps to keep still. */
const useReducedMotion = () => {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (mounted) {
          setReduced(Boolean(value));
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      value => setReduced(Boolean(value)),
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
};

/* Fades and lifts its children into place. `order` staggers the
   sections so they arrive one after another. */
const Rise = ({
  order,
  still,
  children,
}: {
  order: number;
  still: boolean;
  children: React.ReactNode;
}) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (still) {
      progress.setValue(1);
      return;
    }

    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 460,
      delay: 70 * order,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    animation.start();
    return () => animation.stop();
  }, [order, progress, still]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [18, 0],
            }),
          },
        ],
      }}>
      {children}
    </Animated.View>
  );
};

/* A pressable that shrinks a little while it is held. */
const Tap = ({
  onPress,
  disabled,
  style,
  label,
  children,
}: {
  onPress?: () => void;
  disabled?: boolean;
  style?: any;
  label?: string;
  children: React.ReactNode;
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const spring = (toValue: number) =>
    Animated.spring(scale, {
      toValue,
      speed: 40,
      bounciness: 6,
      useNativeDriver: true,
    }).start();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      onPressIn={() => spring(0.96)}
      onPressOut={() => spring(1)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled: Boolean(disabled || !onPress)}}>
      <Animated.View
        style={[style, disabled && styles.disabled, {transform: [{scale}]}]}>
        {children}
      </Animated.View>
    </Pressable>
  );
};

/* Counts from the previous number to the new one. */
const CountUp = ({
  value,
  still,
  style,
}: {
  value: number | null;
  still: boolean;
  style?: any;
}) => {
  const [shown, setShown] = useState(still || value === null ? value : 0);
  const from = useRef(0);

  useEffect(() => {
    if (value === null) {
      setShown(null);
      return;
    }

    if (still) {
      from.current = value;
      setShown(value);
      return;
    }

    const driver = new Animated.Value(from.current);
    const id = driver.addListener(({value: current}) =>
      setShown(Math.round(current)),
    );

    const animation = Animated.timing(driver, {
      toValue: value,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    animation.start(({finished}) => {
      if (finished) {
        from.current = value;
        setShown(value);
      }
    });

    return () => {
      animation.stop();
      driver.removeListener(id);
    };
  }, [value, still]);

  return <Text style={style}>{shown === null ? '-' : String(shown)}</Text>;
};

/* A dot with a ring that grows and fades, for things that are live. */
const Pulse = ({
  color,
  active,
  still,
  size = 8,
}: {
  color: string;
  active: boolean;
  still: boolean;
  size?: number;
}) => {
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active || still) {
      ring.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );

    loop.start();
    return () => loop.stop();
  }, [active, ring, still]);

  const shape = {width: size, height: size, borderRadius: size / 2};

  return (
    <View style={[styles.pulseBox, {width: size * 2.6, height: size * 2.6}]}>
      {active && !still ? (
        <Animated.View
          style={[
            shape,
            styles.pulseRing,
            {
              backgroundColor: color,
              opacity: ring.interpolate({
                inputRange: [0, 1],
                outputRange: [0.45, 0],
              }),
              transform: [
                {
                  scale: ring.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 2.6],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      <View style={[shape, {backgroundColor: color}]} />
    </View>
  );
};

/* A bar that fills to `percent`. */
const Meter = ({
  percent,
  color,
  track,
  still,
}: {
  percent: number | null;
  color: string;
  track: string;
  still: boolean;
}) => {
  const fill = useRef(new Animated.Value(0)).current;
  const target = percent === null ? 0 : percent;

  useEffect(() => {
    if (still) {
      fill.setValue(target);
      return;
    }

    const animation = Animated.timing(fill, {
      toValue: target,
      duration: 900,
      delay: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    animation.start();
    return () => animation.stop();
  }, [fill, still, target]);

  return (
    <View style={[styles.meterTrack, {backgroundColor: track}]}>
      <Animated.View
        style={[
          styles.meterFill,
          {
            backgroundColor: color,
            width: fill.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
    </View>
  );
};

/* Two soft circles that drift slowly behind the hero card. */
const Drift = ({still}: {still: boolean}) => {
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (still) {
      drift.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [drift, still]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.orb,
          styles.orbOne,
          {
            transform: [
              {
                translateY: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 16],
                }),
              },
              {
                scale: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.12],
                }),
              },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.orb,
          styles.orbTwo,
          {
            transform: [
              {
                translateX: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -14],
                }),
              },
              {
                translateY: drift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -10],
                }),
              },
            ],
          },
        ]}
      />
    </View>
  );
};

/* ---------- Pieces */

const SectionTitle = ({title, caption}: {title: string; caption?: string}) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
  </View>
);

const StatTile = ({
  icon,
  label,
  detail,
  tint,
  tintSoft,
  onPress,
  tip,
  children,
}: {
  icon: string;
  label: string;
  detail: string;
  tint: string;
  tintSoft: string;
  onPress?: () => void;
  tip?: {title: string; body: string};
  children: React.ReactNode;
}) => (
  <View style={styles.statCell}>
    <Tap onPress={onPress} style={styles.statTile} label={`${label}, open servers`}>
    <View style={styles.statTop}>
      <View style={[styles.statIcon, {backgroundColor: tintSoft}]}>
        <Text style={[styles.statIconText, {color: tint}]}>{icon}</Text>
      </View>
      {tip ? <InfoTip {...tip} size={16} /> : null}
    </View>
    {children}
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statDetail} numberOfLines={1}>
      {detail}
    </Text>
    </Tap>
  </View>
);

const statusColor = (status: ServerStatus) =>
  status === 'running' ? C.green : status === 'error' ? C.red : C.amber;

const statusSoft = (status: ServerStatus) =>
  status === 'running'
    ? C.greenSoft
    : status === 'error'
      ? C.redSoft
      : C.amberSoft;

/* ---------- Screen */

const DashboardScreen = ({
  linuxReady,
  terminalRunning,
  deviceInfo,
  onOpenTerminal,
  onCreateServer,
  onDeployProject,
  onOpenServer,
  onOpenServers,
  onOpenDevices,
  onOpenNotifications,
  onOpenAccount,
  onOpenBackground,
  unreadNotifications = 0,
  servers,
  serverRegistryReady = false,
  deploymentCount,
}: Props) => {
  const still = useReducedMotion();

  const totalRam = getValue(deviceInfo, ['totalRam', 'ramGB']);
  const freeRam = getValue(deviceInfo, ['freeRam', 'availableRam', 'freeRamGB']);
  const totalStorage = getValue(deviceInfo, ['totalStorage', 'storageGB']);
  const freeStorage = getValue(deviceInfo, [
    'freeStorage',
    'availableStorage',
    'freeStorageGB',
  ]);

  const manufacturer = getValue(deviceInfo, ['manufacturer']);
  const model = getValue(deviceInfo, ['model', 'device']);
  const deviceName = [manufacturer, model].filter(Boolean).join(' ');

  const storageUsed = getUsagePercent(totalStorage, freeStorage);
  const ramUsed = getUsagePercent(totalRam, freeRam);

  const serverList = servers ?? [];
  const runningCount = serverList.filter(
    server => server.status === 'running',
  ).length;
  const totalRequests = serverList.reduce(
    (sum, server) => sum + (server.totalRequests ?? 0),
    0,
  );
  const healthyCount = serverList.filter(
    server => server.status === 'running' && server.health !== 'unhealthy',
  ).length;
  const [showTour, setShowTour] = useState(false);

  const actions = [
    {
      key: 'create',
      icon: '+',
      title: 'Create a server',
      description: 'Host an app on this phone',
      onPress: onCreateServer,
      disabled: !linuxReady,
      tint: C.teal,
      tintSoft: C.soft,
    },
    {
      key: 'deploy',
      icon: '↗',
      title: 'Deploy from GitHub',
      description: 'Pick one of your repositories',
      onPress: onDeployProject,
      disabled: !linuxReady,
      tint: C.violet,
      tintSoft: C.violetSoft,
    },
    {
      key: 'servers',
      icon: '≡',
      title: 'All servers',
      description: 'Status, logs and backups',
      onPress: onOpenServers,
      tint: C.blue,
      tintSoft: C.blueSoft,
    },
    {
      key: 'devices',
      icon: '▣',
      title: 'Devices',
      description: 'Phones and the agent',
      onPress: onOpenDevices,
      tint: C.green,
      tintSoft: C.greenSoft,
    },
    {
      key: 'notifications',
      icon: '!',
      title: 'Notifications',
      description:
        unreadNotifications > 0
          ? `${unreadNotifications} unread`
          : 'Deployments and outages',
      onPress: onOpenNotifications,
      tint: C.amber,
      tintSoft: C.amberSoft,
      badge: unreadNotifications,
    },
    {
      key: 'account',
      icon: '@',
      title: 'Account',
      description: 'Sessions and sign out',
      onPress: onOpenAccount,
      tint: C.red,
      tintSoft: C.redSoft,
    },
  ].filter(action => Boolean(action.onPress));

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {/* Header */}
      <Rise order={0} still={still}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>SPARESHARE</Text>
            <Text style={styles.title}>{greeting()}</Text>
            <Text style={styles.subtitle}>
              {runningCount > 0
                ? `${runningCount} ${runningCount === 1 ? 'server is' : 'servers are'} live on this phone.`
                : 'Your phone is ready to host.'}
            </Text>
          </View>

          <View style={styles.headerButtons}>
            {onOpenNotifications ? (
              <Tap
                onPress={onOpenNotifications}
                style={styles.roundButton}
                label="Notifications">
                <Text style={styles.roundButtonText}>!</Text>
                {unreadNotifications > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </Text>
                  </View>
                ) : null}
              </Tap>
            ) : null}

            {onOpenAccount ? (
              <Tap
                onPress={onOpenAccount}
                style={[styles.roundButton, styles.roundButtonDark]}
                label="Account">
                <Text style={[styles.roundButtonText, styles.roundButtonTextLight]}>
                  @
                </Text>
              </Tap>
            ) : null}
          </View>
        </View>
      </Rise>

      {/* Linux host */}
      <Rise order={1} still={still}>
        <View style={styles.hero}>
          <Drift still={still} />

          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <Text style={styles.heroIconText}>⌘</Text>
            </View>

            <View style={styles.heroInfo}>
              <Text style={styles.heroTitle}>Debian Linux</Text>
              <Text style={styles.heroSubtitle} numberOfLines={1}>
                {deviceName || 'On this phone'}
              </Text>
            </View>

            <View style={styles.heroPill}>
              <Pulse
                color={linuxReady ? '#7CE7BE' : '#F3C56B'}
                active={linuxReady}
                still={still}
                size={7}
              />
              <Text style={styles.heroPillText}>
                {linuxReady ? 'READY' : 'OFFLINE'}
              </Text>
            </View>
          </View>

          <View style={styles.heroMeters}>
            <View style={styles.heroMeter}>
              <View style={styles.heroMeterRow}>
                <Text style={styles.heroMeterLabel}>Storage</Text>
                <Text style={styles.heroMeterValue}>
                  {storageUsed === null
                    ? 'Not available'
                    : `${formatGB(freeStorage)} free of ${formatGB(totalStorage)}`}
                </Text>
              </View>
              <Meter
                percent={storageUsed}
                color="#7CE7BE"
                track="rgba(255,255,255,0.16)"
                still={still}
              />
            </View>

            <View style={styles.heroMeter}>
              <View style={styles.heroMeterRow}>
                <Text style={styles.heroMeterLabel}>Memory</Text>
                <Text style={styles.heroMeterValue}>
                  {parseGB(totalRam) === null
                    ? 'Not available'
                    : ramUsed === null
                      ? `${formatGB(totalRam)} total`
                      : `${formatGB(freeRam)} free of ${formatGB(totalRam)}`}
                </Text>
              </View>
              <Meter
                percent={ramUsed}
                color="#9AD7F2"
                track="rgba(255,255,255,0.16)"
                still={still}
              />
            </View>
          </View>

          <View style={styles.heroBottom}>
            <View>
              <Text style={styles.heroSmallLabel}>TERMINAL</Text>
              <Text style={styles.heroSession}>
                {terminalRunning ? 'Running' : 'Stopped'}
              </Text>
            </View>

            <Tap
              onPress={onOpenTerminal}
              disabled={!linuxReady}
              style={styles.heroButton}
              label="Open terminal">
              <Text style={styles.heroButtonText}>Open terminal  →</Text>
            </Tap>
          </View>
        </View>
      </Rise>

      {/* Figures */}
      <Rise order={2} still={still}>
        <View style={styles.statGrid}>
          <StatTile
            icon="▣"
            label="Servers"
            detail={serverRegistryReady ? 'On your account' : 'Waiting for the server'}
            tint={C.teal}
            tintSoft={C.soft}
            onPress={onOpenServers}
            tip={{
              title: 'Servers',
              body: 'A server is one app you host from a phone. Each one has its own permanent link, logs, backups and settings. Tap to see them all.',
            }}>
            <CountUp
              value={serverRegistryReady ? serverList.length : null}
              still={still}
              style={styles.statValue}
            />
          </StatTile>

          <StatTile
            icon="●"
            label="Running"
            detail={runningCount > 0 ? 'Serving right now' : 'Nothing live yet'}
            tint={C.green}
            tintSoft={C.greenSoft}
            onPress={onOpenServers}
            tip={{
              title: 'Running',
              body: 'How many of your servers are live right now. A running server answers visitors on its link. Stopped or failed servers do not.',
            }}>
            <CountUp
              value={serverRegistryReady ? runningCount : null}
              still={still}
              style={styles.statValue}
            />
          </StatTile>

          <StatTile
            icon="↗"
            label="Deployments"
            detail="Since you started"
            tint={C.violet}
            tintSoft={C.violetSoft}
            onPress={onOpenServers}
            tip={{
              title: 'Deployments',
              body: 'A deployment is one run of the seven build stages: download, detect, install, build, start, check, link. Every deploy and redeploy counts, including failed ones.',
            }}>
            <CountUp
              value={deploymentCount ?? null}
              still={still}
              style={styles.statValue}
            />
          </StatTile>

          <StatTile
            icon="⇄"
            label="Requests served"
            detail={
              serverRegistryReady
                ? healthyCount > 0
                  ? `${healthyCount} healthy ${healthyCount === 1 ? 'server' : 'servers'}`
                  : 'Across all your servers'
                : 'Waiting for the server'
            }
            tint={C.blue}
            tintSoft={C.blueSoft}
            onPress={onOpenServers}
            tip={{
              title: 'Requests served',
              body: 'Every time someone opens one of your apps through its link, that is one request. This is the total across all servers on your account since they were created. Tap any figure to open the servers list.',
            }}>
            <CountUp
              value={serverRegistryReady ? totalRequests : null}
              still={still}
              style={styles.statValue}
            />
          </StatTile>
        </View>
      </Rise>

      {/* Servers */}
      <Rise order={3} still={still}>
        <SectionTitle
          title="Your servers"
          caption={serverRegistryReady ? `${serverList.length} total` : undefined}
        />

        {!serverRegistryReady ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Waiting for the server</Text>
            <Text style={styles.emptyDescription}>
              Your servers appear here as soon as the phone reaches the
              SpareShare backend.
            </Text>
          </View>
        ) : serverList.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>+</Text>
            </View>
            <Text style={styles.emptyTitle}>No servers yet</Text>
            <Text style={styles.emptyDescription}>
              Create a server to start hosting an application from this phone.
            </Text>

            <Tap
              onPress={onCreateServer}
              disabled={!linuxReady}
              style={styles.primaryButton}
              label="Create server">
              <Text style={styles.primaryButtonText}>Create server</Text>
            </Tap>
          </View>
        ) : (
          <View style={styles.serverList}>
            {serverList.map(server => (
              <Tap
                key={server.id}
                onPress={onOpenServer ? () => onOpenServer(server.id) : undefined}
                style={styles.serverCard}
                label={`Open ${server.name}`}>
                <View
                  style={[
                    styles.serverIcon,
                    {backgroundColor: statusSoft(server.status)},
                  ]}>
                  <Text
                    style={[
                      styles.serverIconText,
                      {color: statusColor(server.status)},
                    ]}>
                    ⌘
                  </Text>
                </View>

                <View style={styles.serverInfo}>
                  <Text style={styles.serverName} numberOfLines={1}>
                    {server.name}
                  </Text>
                  <Text style={styles.serverMeta} numberOfLines={1}>
                    {server.runtime ?? 'Application'}
                    {server.port ? `  ·  Port ${server.port}` : ''}
                  </Text>
                </View>

                <View
                  style={[
                    styles.serverStatus,
                    {backgroundColor: statusSoft(server.status)},
                  ]}>
                  <Pulse
                    color={statusColor(server.status)}
                    active={server.status === 'running'}
                    still={still}
                    size={6}
                  />
                  <Text
                    style={[
                      styles.serverStatusText,
                      {color: statusColor(server.status)},
                    ]}>
                    {server.status}
                  </Text>
                </View>
              </Tap>
            ))}
          </View>
        )}
      </Rise>

      {/* Actions */}
      <Rise order={4} still={still}>
        <SectionTitle title="Quick actions" />

        <View style={styles.actionGrid}>
          {actions.map(action => (
            <View key={action.key} style={styles.actionCell}>
              <Tap
                onPress={action.onPress}
                disabled={action.disabled}
                style={styles.actionTile}
                label={action.title}>
                <View
                  style={[styles.actionIcon, {backgroundColor: action.tintSoft}]}>
                  <Text style={[styles.actionIconText, {color: action.tint}]}>
                    {action.icon}
                  </Text>
                </View>
                <Text style={styles.actionTitle} numberOfLines={1}>
                  {action.title}
                </Text>
                <Text style={styles.actionDescription} numberOfLines={2}>
                  {action.description}
                </Text>
                {action.badge && action.badge > 0 ? (
                  <View style={[styles.badge, styles.actionBadge]}>
                    <Text style={styles.badgeText}>
                      {action.badge > 9 ? '9+' : action.badge}
                    </Text>
                  </View>
                ) : null}
              </Tap>
            </View>
          ))}
        </View>
      </Rise>

      {/* Background hosting prompt */}
      {onOpenBackground ? (
        <Rise order={5} still={still}>
          <Tap
            onPress={onOpenBackground}
            style={styles.backgroundCard}
            label="Keep hosting in the background">
            <View style={styles.backgroundIcon}>
              <Text style={styles.backgroundIconText}>∞</Text>
            </View>
            <View style={styles.tunnelInfo}>
              <Text style={styles.tunnelTitle}>Keep hosting in the background</Text>
              <Text style={styles.tunnelDescription}>
                Check the phone settings that keep servers running when the
                app is closed.
              </Text>
            </View>
            <Text style={styles.backgroundArrow}>→</Text>
          </Tap>
        </Rise>
      ) : null}

      <View style={styles.footer}>
        <Tap onPress={() => setShowTour(true)} label="Show the tutorial">
          <Text style={styles.footerLink}>Show the tutorial again</Text>
        </Tap>
      </View>

      <CoachMarks
        flag={TUTORIALS.dashboard}
        force={showTour}
        onDone={() => setShowTour(false)}
        steps={[
          {
            icon: '⌘',
            title: 'This is your phone',
            text: 'The top card shows Debian Linux running inside the app, with free storage and memory. READY means the phone can host apps.',
          },
          {
            icon: '▣',
            title: 'Your figures',
            text: 'Servers, running, deployments and requests served. Tap any figure to open the servers list. The small i explains each one.',
          },
          {
            icon: '+',
            title: 'Create a server',
            text: 'Paste a GitHub or Git link. The phone works out the language, installs what is needed and gives you a permanent link. No server or terminal to touch.',
          },
          {
            icon: '∞',
            title: 'Keep it running',
            text: 'Phones stop background apps to save battery. Open "Keep hosting in the background" once and allow the settings it asks for, so your servers stay up when the app is closed.',
          },
        ]}
      />
    </ScrollView>
  );
};

const shadow = {
  shadowColor: '#0B4C59',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: {width: 0, height: 6},
  elevation: 2,
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: C.background},
  content: {paddingHorizontal: 18, paddingTop: 18, paddingBottom: 36},
  disabled: {opacity: 0.45},

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerText: {flex: 1, paddingRight: 12},
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    color: C.teal,
    marginBottom: 6,
  },
  title: {fontSize: 27, fontWeight: '900', color: C.ink, letterSpacing: -0.4},
  subtitle: {fontSize: 13, color: C.muted, marginTop: 4},
  headerButtons: {flexDirection: 'row', gap: 10},
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
  },
  roundButtonDark: {backgroundColor: C.dark, borderColor: C.dark},
  roundButtonText: {fontSize: 17, fontWeight: '900', color: C.dark},
  roundButtonTextLight: {color: C.white},
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.red,
    borderWidth: 2,
    borderColor: C.background,
  },
  badgeText: {fontSize: 9, fontWeight: '900', color: C.white},

  /* Hero */
  hero: {
    borderRadius: 26,
    padding: 20,
    backgroundColor: C.dark,
    overflow: 'hidden',
    shadowColor: '#03242C',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: {width: 0, height: 10},
    elevation: 6,
  },
  orb: {position: 'absolute', borderRadius: 999},
  orbOne: {
    width: 190,
    height: 190,
    top: -70,
    right: -50,
    backgroundColor: C.glow,
    opacity: 0.38,
  },
  orbTwo: {
    width: 150,
    height: 150,
    bottom: -60,
    left: -40,
    backgroundColor: C.teal,
    opacity: 0.55,
  },
  heroTop: {flexDirection: 'row', alignItems: 'center'},
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroIconText: {fontSize: 20, color: C.white},
  heroInfo: {flex: 1, marginHorizontal: 12},
  heroTitle: {fontSize: 18, fontWeight: '800', color: C.white},
  heroSubtitle: {fontSize: 12, color: '#B9DADB', marginTop: 2},
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4,
    paddingRight: 11,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: C.white,
  },
  heroMeters: {marginTop: 20, gap: 14},
  heroMeter: {},
  heroMeterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 7,
  },
  heroMeterLabel: {fontSize: 12, fontWeight: '700', color: C.white},
  heroMeterValue: {fontSize: 11, color: '#B9DADB'},
  meterTrack: {height: 8, borderRadius: 4, overflow: 'hidden'},
  meterFill: {height: 8, borderRadius: 4},
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  heroSmallLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: '#8FBFC6',
  },
  heroSession: {fontSize: 15, fontWeight: '800', color: C.white, marginTop: 3},
  heroButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: C.white,
  },
  heroButtonText: {fontSize: 13, fontWeight: '800', color: C.dark},

  /* Pulse */
  pulseBox: {alignItems: 'center', justifyContent: 'center'},
  pulseRing: {position: 'absolute'},

  /* Figures */
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  statCell: {width: '48.4%', marginBottom: 12},
  statTile: {
    padding: 15,
    borderRadius: 20,
    backgroundColor: C.white,
    ...shadow,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statIconText: {fontSize: 15, fontWeight: '900'},
  statValue: {fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.5},
  statValueWord: {fontSize: 24},
  statLabel: {fontSize: 13, fontWeight: '700', color: C.ink, marginTop: 2},
  statDetail: {fontSize: 11, color: C.muted, marginTop: 2},

  /* Sections */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 12,
  },
  sectionTitle: {fontSize: 17, fontWeight: '800', color: C.ink},
  sectionCaption: {fontSize: 12, color: C.muted},

  /* Servers */
  emptyCard: {
    alignItems: 'center',
    padding: 22,
    borderRadius: 20,
    backgroundColor: C.white,
    ...shadow,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.soft,
    marginBottom: 12,
  },
  emptyIconText: {fontSize: 22, fontWeight: '800', color: C.teal},
  emptyTitle: {fontSize: 15, fontWeight: '800', color: C.ink},
  emptyDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: C.muted,
    textAlign: 'center',
    marginTop: 6,
  },
  primaryButton: {
    marginTop: 16,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: C.teal,
  },
  primaryButtonText: {fontSize: 14, fontWeight: '800', color: C.white},
  serverList: {gap: 10},
  serverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    backgroundColor: C.white,
    ...shadow,
  },
  serverIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serverIconText: {fontSize: 17, fontWeight: '800'},
  serverInfo: {flex: 1, marginHorizontal: 12},
  serverName: {fontSize: 15, fontWeight: '800', color: C.ink},
  serverMeta: {fontSize: 12, color: C.muted, marginTop: 2},
  serverStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 3,
    paddingRight: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  serverStatusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },

  /* Actions */
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCell: {width: '48.4%', marginBottom: 12},
  actionTile: {
    minHeight: 122,
    padding: 15,
    borderRadius: 20,
    backgroundColor: C.white,
    ...shadow,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionIconText: {fontSize: 18, fontWeight: '900'},
  actionTitle: {fontSize: 14, fontWeight: '800', color: C.ink},
  actionDescription: {
    fontSize: 11,
    lineHeight: 16,
    color: C.muted,
    marginTop: 3,
  },
  actionBadge: {top: 12, right: 12, borderColor: C.white},

  /* Background hosting card */
  backgroundCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D9E7E8',
    ...shadow,
  },
  backgroundIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundIconText: {fontSize: 22, color: C.teal, fontWeight: '800'},
  backgroundArrow: {fontSize: 18, color: C.teal, fontWeight: '800', paddingHorizontal: 4},
  footerLink: {fontSize: 13, fontWeight: '700', color: C.teal, textAlign: 'center'},
  statTop: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between'},

  /* Public access */
  tunnelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 20,
    backgroundColor: C.white,
    ...shadow,
  },
  tunnelIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tunnelIconText: {fontSize: 19},
  tunnelInfo: {flex: 1, marginHorizontal: 12},
  tunnelTitle: {fontSize: 14, fontWeight: '800', color: C.ink},
  tunnelDescription: {fontSize: 12, color: C.muted, marginTop: 2},
  tunnelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 3,
    paddingRight: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tunnelPillText: {fontSize: 11, fontWeight: '800'},

  footer: {alignItems: 'center', marginTop: 22},
  footerText: {
    fontSize: 11,
    lineHeight: 16,
    color: C.muted,
    textAlign: 'center',
  },
});

export default DashboardScreen;
