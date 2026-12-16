// import React, {useEffect, useRef, useState} from 'react';
// import {
//   Animated,
//   Dimensions,
//   Easing,
//   Pressable,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   View,
// } from 'react-native';
// import {useSafeAreaInsets} from 'react-native-safe-area-context';
// import {COLORS, g} from '../theme';
// import {Brand, PrimaryButton} from '../components/ui';
// import APP_NAME from '../constants';
//
// const {width} = Dimensions.get('window');
// const STAGE = Math.min(width * 0.76, 300);
//
// type Props = {
//   navigation: any;
// };
//
// /* ------------------------------------------------------------
//    Scrolling log ticker. Measures its own content, then loops.
//    ------------------------------------------------------------ */
//
// const TICKER_TEXT =
//   'deploy complete   ·   node-02 online   ·   build passed   ·   99.9% uptime   ·   ssl issued   ·   backup synced   ·   ';
//
// const LogTicker = () => {
//   const [textWidth, setTextWidth] = useState(0);
//   const scroll = useRef(new Animated.Value(0)).current;
//
//   useEffect(() => {
//     if (textWidth === 0) {
//       return;
//     }
//
//     scroll.setValue(0);
//
//     Animated.loop(
//       Animated.timing(scroll, {
//         toValue: 1,
//         duration: 16000,
//         easing: Easing.linear,
//         useNativeDriver: true,
//       }),
//     ).start();
//   }, [scroll, textWidth]);
//
//   const translateX = scroll.interpolate({
//     inputRange: [0, 1],
//     outputRange: [0, -textWidth],
//   });
//
//   return (
//     <View style={styles.ticker}>
//       <View style={styles.tickerDot} />
//       <View style={styles.tickerWindow}>
//         <Animated.View style={[styles.tickerRow, {transform: [{translateX}]}]}>
//           <Text
//             style={styles.tickerText}
//             numberOfLines={1}
//             onLayout={e => setTextWidth(e.nativeEvent.layout.width)}>
//             {TICKER_TEXT}
//           </Text>
//           <Text style={styles.tickerText} numberOfLines={1}>
//             {TICKER_TEXT}
//           </Text>
//         </Animated.View>
//       </View>
//     </View>
//   );
// };
//
// /* ------------------------------------------------------------
//    Screen
//    ------------------------------------------------------------ */
//
// const LandingScreen = ({navigation}: Props) => {
//   const insets = useSafeAreaInsets();
//
//   const enterOpacity = useRef(new Animated.Value(0)).current;
//   const enterShift = useRef(new Animated.Value(30)).current;
//
//   const sweepSpin = useRef(new Animated.Value(0)).current;
//   const orbitSpin = useRef(new Animated.Value(0)).current;
//   const cardFloat = useRef(new Animated.Value(0)).current;
//   const chipFloat = useRef(new Animated.Value(0)).current;
//   const liveBlink = useRef(new Animated.Value(1)).current;
//   const pulse = useRef(new Animated.Value(0)).current;
//   const uptimeFill = useRef(new Animated.Value(0)).current;
//   const blobDrift = useRef(new Animated.Value(0)).current;
//
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(enterOpacity, {
//         toValue: 1,
//         duration: 850,
//         easing: Easing.out(Easing.cubic),
//         useNativeDriver: true,
//       }),
//       Animated.spring(enterShift, {
//         toValue: 0,
//         damping: 15,
//         stiffness: 90,
//         useNativeDriver: true,
//       }),
//     ]).start();
//
//     const breathe = (value: Animated.Value, duration: number) =>
//       Animated.loop(
//         Animated.sequence([
//           Animated.timing(value, {
//             toValue: 1,
//             duration,
//             easing: Easing.inOut(Easing.sin),
//             useNativeDriver: true,
//           }),
//           Animated.timing(value, {
//             toValue: 0,
//             duration,
//             easing: Easing.inOut(Easing.sin),
//             useNativeDriver: true,
//           }),
//         ]),
//       ).start();
//
//     breathe(cardFloat, 2700);
//     breathe(chipFloat, 3400);
//     breathe(blobDrift, 7000);
//
//     Animated.loop(
//       Animated.timing(sweepSpin, {
//         toValue: 1,
//         duration: 6000,
//         easing: Easing.linear,
//         useNativeDriver: true,
//       }),
//     ).start();
//
//     Animated.loop(
//       Animated.timing(orbitSpin, {
//         toValue: 1,
//         duration: 30000,
//         easing: Easing.linear,
//         useNativeDriver: true,
//       }),
//     ).start();
//
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(liveBlink, {
//           toValue: 0.25,
//           duration: 700,
//           easing: Easing.inOut(Easing.quad),
//           useNativeDriver: true,
//         }),
//         Animated.timing(liveBlink, {
//           toValue: 1,
//           duration: 700,
//           easing: Easing.inOut(Easing.quad),
//           useNativeDriver: true,
//         }),
//       ]),
//     ).start();
//
//     Animated.loop(
//       Animated.timing(pulse, {
//         toValue: 1,
//         duration: 3000,
//         easing: Easing.out(Easing.quad),
//         useNativeDriver: true,
//       }),
//     ).start();
//
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(uptimeFill, {
//           toValue: 1,
//           duration: 2600,
//           easing: Easing.inOut(Easing.cubic),
//           useNativeDriver: false,
//         }),
//         Animated.delay(600),
//         Animated.timing(uptimeFill, {
//           toValue: 0,
//           duration: 400,
//           easing: Easing.in(Easing.cubic),
//           useNativeDriver: false,
//         }),
//       ]),
//     ).start();
//   }, [
//     blobDrift,
//     cardFloat,
//     chipFloat,
//     enterOpacity,
//     enterShift,
//     liveBlink,
//     orbitSpin,
//     pulse,
//     sweepSpin,
//     uptimeFill,
//   ]);
//
//   const sweep = sweepSpin.interpolate({
//     inputRange: [0, 1],
//     outputRange: ['0deg', '360deg'],
//   });
//
//   const orbit = orbitSpin.interpolate({
//     inputRange: [0, 1],
//     outputRange: ['360deg', '0deg'],
//   });
//
//   const floatBy = (value: Animated.Value, distance: number) =>
//     value.interpolate({
//       inputRange: [0, 1],
//       outputRange: [0, distance],
//     });
//
//   return (
//     <View style={g.screenDark}>
//       <StatusBar barStyle="light-content" backgroundColor={COLORS.teal} />
//
//       {/* Ambient depth */}
//       <Animated.View
//         style={[
//           styles.bgBlob,
//           styles.bgBlobTop,
//           {
//             transform: [
//               {translateX: floatBy(blobDrift, 24)},
//               {translateY: floatBy(blobDrift, 30)},
//             ],
//           },
//         ]}
//       />
//       <Animated.View
//         style={[
//           styles.bgBlob,
//           styles.bgBlobBottom,
//           {
//             transform: [
//               {translateX: floatBy(blobDrift, -20)},
//               {translateY: floatBy(blobDrift, -24)},
//             ],
//           },
//         ]}
//       />
//       <View style={[styles.star, {top: '16%', left: '10%'}]} />
//       <View style={[styles.star, {top: '24%', right: '8%'}]} />
//       <View style={[styles.star, {top: '52%', left: '6%'}]} />
//       <View style={[styles.star, {bottom: '30%', right: '12%'}]} />
//       <View style={[styles.star, {bottom: '18%', left: '20%'}]} />
//
//       <ScrollView
//         contentContainerStyle={[
//           g.scroll,
//           {
//             paddingTop: insets.top + 20,
//             paddingBottom: insets.bottom + 24,
//           },
//         ]}
//         showsVerticalScrollIndicator={false}
//         bounces={false}>
//         <Animated.View
//           style={[
//             styles.content,
//             {
//               opacity: enterOpacity,
//               transform: [{translateY: enterShift}],
//             },
//           ]}>
//           {/* Brand */}
//           <View style={styles.brandRow}>
//             <Brand light size={36} />
//             <View style={styles.betaTag}>
//               <Text style={styles.betaTagText}>beta</Text>
//             </View>
//           </View>
//
//           <LogTicker />
//
//           {/* Radar hero */}
//           <View style={styles.heroArea}>
//             <View style={styles.stage}>
//               <Animated.View
//                 style={[
//                   styles.pulseRing,
//                   {
//                     opacity: pulse.interpolate({
//                       inputRange: [0, 0.12, 1],
//                       outputRange: [0, 0.4, 0],
//                     }),
//                     transform: [
//                       {
//                         scale: pulse.interpolate({
//                           inputRange: [0, 1],
//                           outputRange: [0.7, 1.35],
//                         }),
//                       },
//                     ],
//                   },
//                 ]}
//               />
//
//               <View style={[styles.ring, styles.ringOuter]} />
//               <View style={[styles.ring, styles.ringInner]} />
//
//               <Animated.View
//                 style={[styles.sweepWrap, {transform: [{rotate: sweep}]}]}>
//                 <View style={styles.sweepArm} />
//                 <View style={styles.sweepTip} />
//               </Animated.View>
//
//               <Animated.View
//                 style={[styles.orbitWrap, {transform: [{rotate: orbit}]}]}>
//                 <View style={[styles.sat, styles.satCream]} />
//                 <View style={[styles.sat, styles.satTeal]} />
//                 <View style={[styles.sat, styles.satSand]} />
//               </Animated.View>
//
//               {/* Phone server card */}
//               <Animated.View
//                 style={[
//                   styles.serverCard,
//                   {transform: [{translateY: floatBy(cardFloat, -8)}]},
//                 ]}>
//                 <View style={styles.serverHead}>
//                   <View style={styles.headDot} />
//                   <View style={styles.headDot} />
//                   <View style={styles.headDot} />
//
//                   <View style={styles.liveBadge}>
//                     <Animated.View
//                       style={[styles.liveDot, {opacity: liveBlink}]}
//                     />
//                     <Text style={styles.liveText}>live</Text>
//                   </View>
//                 </View>
//
//                 <Text style={styles.serverName}>pixel-7a · node 01</Text>
//
//                 <View style={styles.uptimeTrack}>
//                   <Animated.View
//                     style={[
//                       styles.uptimeFillBar,
//                       {
//                         width: uptimeFill.interpolate({
//                           inputRange: [0, 1],
//                           outputRange: ['6%', '94%'],
//                         }),
//                       },
//                     ]}
//                   />
//                 </View>
//                 <Text style={styles.uptimeLabel}>deploying app.tar</Text>
//
//                 <View style={styles.serverStats}>
//                   <View style={styles.statCell}>
//                     <Text style={styles.statValue}>23%</Text>
//                     <Text style={styles.statLabel}>cpu</Text>
//                   </View>
//                   <View style={styles.statDivider} />
//                   <View style={styles.statCell}>
//                     <Text style={styles.statValue}>1.2g</Text>
//                     <Text style={styles.statLabel}>ram</Text>
//                   </View>
//                   <View style={styles.statDivider} />
//                   <View style={styles.statCell}>
//                     <Text style={styles.statValue}>14d</Text>
//                     <Text style={styles.statLabel}>up</Text>
//                   </View>
//                 </View>
//               </Animated.View>
//
//               <Animated.View
//                 style={[
//                   styles.floatChip,
//                   {transform: [{translateY: floatBy(chipFloat, 9)}]},
//                 ]}>
//                 <Text style={styles.floatChipValue}>28s</Text>
//                 <Text style={styles.floatChipLabel}>to deploy</Text>
//               </Animated.View>
//             </View>
//           </View>
//
//           {/* Copy */}
//           <View style={styles.copyBlock}>
//             <Text style={[g.titleDark, styles.titleCenter]}>
//               Every spare phone{'\n'}is a server now.
//             </Text>
//
//             <Text style={styles.description}>
//               {APP_NAME} runs your apps, sites and bots on the phones in
//               your drawer. No cloud bill, no setup, no noise.
//             </Text>
//           </View>
//
//           {/* Stat strip */}
//           <View style={styles.statStrip}>
//             <View style={styles.stripCell}>
//               <Text style={styles.stripValue}>0</Text>
//               <Text style={styles.stripLabel}>config files</Text>
//             </View>
//             <View style={styles.stripRule} />
//             <View style={styles.stripCell}>
//               <Text style={styles.stripValue}>30s</Text>
//               <Text style={styles.stripLabel}>first deploy</Text>
//             </View>
//             <View style={styles.stripRule} />
//             <View style={styles.stripCell}>
//               <Text style={styles.stripValue}>24/7</Text>
//               <Text style={styles.stripLabel}>always on</Text>
//             </View>
//           </View>
//
//           {/* CTA */}
//           <PrimaryButton
//             label="Get started"
//             variant="cream"
//             onPress={() => navigation.navigate('Login')}
//           />
//
//           <Text style={styles.loginHint}>
//             Already have an account?{' '}
//             <Text
//               style={styles.loginLink}
//               onPress={() => navigation.navigate('Login')}>
//               Sign in
//             </Text>
//           </Text>
//         </Animated.View>
//       </ScrollView>
//     </View>
//   );
// };
//
// const styles = StyleSheet.create({
//   content: {
//     flex: 1,
//   },
//
//   bgBlob: {
//     position: 'absolute',
//     borderRadius: 999,
//   },
//
//   bgBlobTop: {
//     width: width * 1.05,
//     height: width * 1.05,
//     backgroundColor: COLORS.tealDeep,
//     top: -width * 0.5,
//     right: -width * 0.38,
//   },
//
//   bgBlobBottom: {
//     width: width * 0.9,
//     height: width * 0.9,
//     backgroundColor: COLORS.tealDark,
//     bottom: -width * 0.4,
//     left: -width * 0.42,
//   },
//
//   star: {
//     position: 'absolute',
//     width: 3,
//     height: 3,
//     borderRadius: 2,
//     backgroundColor: COLORS.softTeal,
//     opacity: 0.4,
//   },
//
//   brandRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 18,
//   },
//
//   betaTag: {
//     paddingHorizontal: 9,
//     paddingVertical: 4,
//     borderRadius: 999,
//     backgroundColor: COLORS.tealDark,
//   },
//
//   betaTagText: {
//     fontSize: 10,
//     fontWeight: '700',
//     color: COLORS.softTeal,
//   },
//
//   ticker: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     height: 34,
//     borderRadius: 12,
//     backgroundColor: COLORS.tealDark,
//     paddingHorizontal: 12,
//     marginBottom: 8,
//   },
//
//   tickerDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     backgroundColor: COLORS.softTeal,
//   },
//
//   tickerWindow: {
//     flex: 1,
//     overflow: 'hidden',
//   },
//
//   tickerRow: {
//     flexDirection: 'row',
//   },
//
//   tickerText: {
//     fontSize: 11,
//     letterSpacing: 0.4,
//     color: COLORS.tealTextOnDark,
//   },
//
//   heroArea: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 18,
//   },
//
//   stage: {
//     width: STAGE,
//     height: STAGE,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//
//   pulseRing: {
//     position: 'absolute',
//     width: STAGE * 0.8,
//     height: STAGE * 0.8,
//     borderRadius: 999,
//     borderWidth: 1.5,
//     borderColor: COLORS.softTeal,
//   },
//
//   ring: {
//     position: 'absolute',
//     borderRadius: 999,
//     borderWidth: 1,
//     borderColor: COLORS.tealLine,
//   },
//
//   ringOuter: {
//     width: STAGE,
//     height: STAGE,
//     borderStyle: 'dashed',
//   },
//
//   ringInner: {
//     width: STAGE * 0.64,
//     height: STAGE * 0.64,
//   },
//
//   sweepWrap: {
//     position: 'absolute',
//     width: STAGE,
//     height: STAGE,
//     alignItems: 'center',
//   },
//
//   sweepArm: {
//     width: 1.5,
//     height: STAGE / 2,
//     backgroundColor: '#5FA3AF',
//     opacity: 0.8,
//   },
//
//   sweepTip: {
//     position: 'absolute',
//     top: -3,
//     width: 8,
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: COLORS.cream,
//   },
//
//   orbitWrap: {
//     position: 'absolute',
//     width: STAGE,
//     height: STAGE,
//   },
//
//   sat: {
//     position: 'absolute',
//     borderRadius: 999,
//   },
//
//   satCream: {
//     width: 12,
//     height: 12,
//     backgroundColor: COLORS.cream,
//     top: STAGE * 0.07,
//     right: STAGE * 0.26,
//   },
//
//   satTeal: {
//     width: 10,
//     height: 10,
//     backgroundColor: COLORS.softTeal,
//     bottom: STAGE * 0.14,
//     left: STAGE * 0.09,
//   },
//
//   satSand: {
//     width: 8,
//     height: 8,
//     backgroundColor: COLORS.sand,
//     top: STAGE * 0.36,
//     left: 0,
//   },
//
//   serverCard: {
//     width: STAGE * 0.6,
//     borderRadius: 24,
//     backgroundColor: COLORS.cream,
//     padding: 15,
//     shadowColor: COLORS.shadowDark,
//     shadowOpacity: 0.4,
//     shadowRadius: 28,
//     shadowOffset: {width: 0, height: 16},
//     elevation: 12,
//   },
//
//   serverHead: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//     marginBottom: 12,
//   },
//
//   headDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 4,
//     backgroundColor: COLORS.sand,
//   },
//
//   liveBadge: {
//     marginLeft: 'auto',
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 999,
//     backgroundColor: COLORS.softTeal,
//   },
//
//   liveDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     backgroundColor: COLORS.teal,
//   },
//
//   liveText: {
//     fontSize: 9,
//     fontWeight: '800',
//     color: COLORS.teal,
//   },
//
//   serverName: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#28414A',
//     marginBottom: 10,
//   },
//
//   uptimeTrack: {
//     height: 7,
//     borderRadius: 4,
//     backgroundColor: COLORS.sandLine,
//     overflow: 'hidden',
//   },
//
//   uptimeFillBar: {
//     height: '100%',
//     borderRadius: 4,
//     backgroundColor: COLORS.teal,
//   },
//
//   uptimeLabel: {
//     fontSize: 10,
//     color: COLORS.mutedSand,
//     marginTop: 6,
//     marginBottom: 12,
//   },
//
//   serverStats: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#E2D9BC',
//     borderRadius: 14,
//     paddingVertical: 9,
//   },
//
//   statCell: {
//     flex: 1,
//     alignItems: 'center',
//   },
//
//   statValue: {
//     fontSize: 13,
//     fontWeight: '800',
//     color: COLORS.teal,
//   },
//
//   statLabel: {
//     fontSize: 9,
//     color: COLORS.mutedSand,
//     marginTop: 1,
//   },
//
//   statDivider: {
//     width: 1,
//     height: 20,
//     backgroundColor: COLORS.sand,
//   },
//
//   floatChip: {
//     position: 'absolute',
//     right: -8,
//     top: STAGE * 0.1,
//     backgroundColor: COLORS.softTeal,
//     borderRadius: 16,
//     paddingHorizontal: 13,
//     paddingVertical: 9,
//     shadowColor: COLORS.shadowDark,
//     shadowOpacity: 0.3,
//     shadowRadius: 16,
//     shadowOffset: {width: 0, height: 8},
//     elevation: 6,
//   },
//
//   floatChipValue: {
//     fontSize: 17,
//     fontWeight: '800',
//     letterSpacing: -0.5,
//     color: COLORS.tealDark,
//   },
//
//   floatChipLabel: {
//     fontSize: 10,
//     color: '#2E6B77',
//     marginTop: 1,
//   },
//
//   copyBlock: {
//     alignItems: 'center',
//     marginBottom: 22,
//   },
//
//   titleCenter: {
//     textAlign: 'center',
//   },
//
//   description: {
//     maxWidth: 320,
//     textAlign: 'center',
//     marginTop: 13,
//     fontSize: 15,
//     lineHeight: 22,
//     color: COLORS.tealTextSoft,
//   },
//
//   statStrip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: COLORS.tealDark,
//     borderRadius: 18,
//     paddingVertical: 14,
//     marginBottom: 22,
//   },
//
//   stripCell: {
//     flex: 1,
//     alignItems: 'center',
//   },
//
//   stripValue: {
//     fontSize: 17,
//     fontWeight: '800',
//     color: COLORS.cream,
//   },
//
//   stripLabel: {
//     fontSize: 10,
//     color: '#7FB0B9',
//     marginTop: 2,
//   },
//
//   stripRule: {
//     width: 1,
//     height: 26,
//     backgroundColor: '#1A6375',
//   },
//
//   loginHint: {
//     marginTop: 15,
//     fontSize: 13,
//     textAlign: 'center',
//     color: COLORS.tealTextOnDark,
//   },
//
//   loginLink: {
//     color: COLORS.cream,
//     fontWeight: '700',
//   },
// });
//
// export default LandingScreen;


import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, g} from '../theme';
import {Brand} from '../components/ui';
import APP_NAME from '../constants';

const {width} = Dimensions.get('window');
const STAGE = Math.min(width * 0.76, 300);

type Props = {
  navigation: any;
};

/* ------------------------------------------------------------
   Scrolling log ticker. Measures its own content, then loops.
   ------------------------------------------------------------ */

const TICKER_TEXT =
  'deploy complete   ·   node-02 online   ·   build passed   ·   99.9% uptime   ·   ssl issued   ·   backup synced   ·   ';

const LogTicker = () => {
  const [textWidth, setTextWidth] = useState(0);
  const scroll = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (textWidth === 0) {
      return;
    }

    scroll.setValue(0);

    Animated.loop(
      Animated.timing(scroll, {
        toValue: 1,
        duration: 16000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, [scroll, textWidth]);

  const translateX = scroll.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -textWidth],
  });

  return (
    <View style={styles.ticker}>
      <View style={styles.tickerDot} />
      <View style={styles.tickerWindow}>
        <Animated.View style={[styles.tickerRow, {transform: [{translateX}]}]}>
          <Text
            style={styles.tickerText}
            numberOfLines={1}
            onLayout={e => setTextWidth(e.nativeEvent.layout.width)}>
            {TICKER_TEXT}
          </Text>
          <Text style={styles.tickerText} numberOfLines={1}>
            {TICKER_TEXT}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
};

/* ------------------------------------------------------------
   Screen
   ------------------------------------------------------------ */

const LandingScreen = ({navigation}: Props) => {
  const insets = useSafeAreaInsets();

  const enterOpacity = useRef(new Animated.Value(0)).current;
  const enterShift = useRef(new Animated.Value(30)).current;

  const sweepSpin = useRef(new Animated.Value(0)).current;
  const orbitSpin = useRef(new Animated.Value(0)).current;
  const cardFloat = useRef(new Animated.Value(0)).current;
  const chipFloat = useRef(new Animated.Value(0)).current;
  const liveBlink = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const uptimeFill = useRef(new Animated.Value(0)).current;
  const blobDrift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(enterOpacity, {
        toValue: 1,
        duration: 850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(enterShift, {
        toValue: 0,
        damping: 15,
        stiffness: 90,
        useNativeDriver: true,
      }),
    ]).start();

    const breathe = (value: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ).start();

    breathe(cardFloat, 2700);
    breathe(chipFloat, 3400);
    breathe(blobDrift, 7000);

    Animated.loop(
      Animated.timing(sweepSpin, {
        toValue: 1,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.timing(orbitSpin, {
        toValue: 1,
        duration: 30000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(liveBlink, {
          toValue: 0.25,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(liveBlink, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 3000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(uptimeFill, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.delay(600),
        Animated.timing(uptimeFill, {
          toValue: 0,
          duration: 400,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: false,
        }),
      ]),
    ).start();
  }, [
    blobDrift,
    cardFloat,
    chipFloat,
    enterOpacity,
    enterShift,
    liveBlink,
    orbitSpin,
    pulse,
    sweepSpin,
    uptimeFill,
  ]);

  const sweep = sweepSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const orbit = orbitSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  const floatBy = (value: Animated.Value, distance: number) =>
    value.interpolate({
      inputRange: [0, 1],
      outputRange: [0, distance],
    });

  const goToLogin = () => navigation.navigate('Login');

  return (
    <View style={g.screenDark}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.teal} />

      {/* Ambient depth */}
      <Animated.View
        style={[
          styles.bgBlob,
          {
            transform: [
              {translateX: floatBy(blobDrift, 24)},
              {translateY: floatBy(blobDrift, 30)},
            ],
          },
        ]}
      />
      <View style={[styles.star, {top: '10%', left: '10%'}]} />
      <View style={[styles.star, {top: '18%', right: '8%'}]} />
      <View style={[styles.star, {top: '36%', left: '6%'}]} />
      <View style={[styles.star, {top: '30%', right: '14%'}]} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        {/* ---------- Teal hero ---------- */}
        <Animated.View
          style={[
            styles.hero,
            {
              paddingTop: insets.top + 20,
              opacity: enterOpacity,
              transform: [{translateY: enterShift}],
            },
          ]}>
          <View style={styles.brandRow}>
            <Brand light size={36} />
            <View style={styles.betaTag}>
              <Text style={styles.betaTagText}>beta</Text>
            </View>
          </View>

          <LogTicker />

          <View style={styles.heroArea}>
            <View style={styles.stage}>
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    opacity: pulse.interpolate({
                      inputRange: [0, 0.12, 1],
                      outputRange: [0, 0.4, 0],
                    }),
                    transform: [
                      {
                        scale: pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.7, 1.35],
                        }),
                      },
                    ],
                  },
                ]}
              />

              <View style={[styles.ring, styles.ringOuter]} />
              <View style={[styles.ring, styles.ringInner]} />

              <Animated.View
                style={[styles.sweepWrap, {transform: [{rotate: sweep}]}]}>
                <View style={styles.sweepArm} />
                <View style={styles.sweepTip} />
              </Animated.View>

              <Animated.View
                style={[styles.orbitWrap, {transform: [{rotate: orbit}]}]}>
                <View style={[styles.sat, styles.satWhite]} />
                <View style={[styles.sat, styles.satSoft]} />
                <View style={[styles.sat, styles.satMuted]} />
              </Animated.View>

              {/* Phone server card */}
              <Animated.View
                style={[
                  styles.serverCard,
                  {transform: [{translateY: floatBy(cardFloat, -8)}]},
                ]}>
                <View style={styles.serverHead}>
                  <View style={styles.headDot} />
                  <View style={styles.headDot} />
                  <View style={styles.headDot} />

                  <View style={styles.liveBadge}>
                    <Animated.View
                      style={[styles.liveDot, {opacity: liveBlink}]}
                    />
                    <Text style={styles.liveText}>live</Text>
                  </View>
                </View>

                <Text style={styles.serverName}>pixel-7a · node 01</Text>

                <View style={styles.uptimeTrack}>
                  <Animated.View
                    style={[
                      styles.uptimeFillBar,
                      {
                        width: uptimeFill.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['6%', '94%'],
                        }),
                      },
                    ]}
                  />
                </View>
                <Text style={styles.uptimeLabel}>deploying app.tar</Text>

                <View style={styles.serverStats}>
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>23%</Text>
                    <Text style={styles.statLabel}>cpu</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>1.2g</Text>
                    <Text style={styles.statLabel}>ram</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>14d</Text>
                    <Text style={styles.statLabel}>up</Text>
                  </View>
                </View>
              </Animated.View>

              <Animated.View
                style={[
                  styles.floatChip,
                  {transform: [{translateY: floatBy(chipFloat, 9)}]},
                ]}>
                <Text style={styles.floatChipValue}>28s</Text>
                <Text style={styles.floatChipLabel}>to deploy</Text>
              </Animated.View>
            </View>
          </View>
        </Animated.View>

        {/* ---------- White bottom sheet ---------- */}
        <View style={[styles.sheet, {paddingBottom: insets.bottom + 24}]}>
          <View style={styles.copyBlock}>
            <Text style={[g.titleLight, styles.titleCenter]}>
              Every spare phone{'\n'}is a server now.
            </Text>
          </View>

          <View style={styles.statStrip}>
            <View style={styles.stripCell}>
              <Text style={styles.stripValue}>0</Text>
              <Text style={styles.stripLabel}>config files</Text>
            </View>
            <View style={styles.stripRule} />
            <View style={styles.stripCell}>
              <Text style={styles.stripValue}>30s</Text>
              <Text style={styles.stripLabel}>first deploy</Text>
            </View>
            <View style={styles.stripRule} />
            <View style={styles.stripCell}>
              <Text style={styles.stripValue}>24/7</Text>
              <Text style={styles.stripLabel}>always on</Text>
            </View>
          </View>

          <View style={styles.spacer} />

          <Pressable
            onPress={goToLogin}
            style={({pressed}) => [styles.cta, pressed && styles.ctaPressed]}>
            <Text style={styles.ctaText}>Get started</Text>
            <View style={styles.ctaArrowTile}>
              <Text style={styles.ctaArrow}>→</Text>
            </View>
          </Pressable>

          <Text style={styles.loginHint}>
            Already have an account?{' '}
            <Text style={styles.loginLink} onPress={goToLogin}>
              Sign in
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },

  /* Background */

  bgBlob: {
    position: 'absolute',
    width: width * 1.05,
    height: width * 1.05,
    borderRadius: 999,
    backgroundColor: COLORS.tealDeep,
    top: -width * 0.5,
    right: -width * 0.38,
  },

  star: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.softTeal,
    opacity: 0.45,
  },

  /* Hero */

  hero: {
    paddingHorizontal: 24,
    paddingBottom: 36,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  betaTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.tealDark,
  },

  betaTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.softTeal,
  },

  ticker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.tealDark,
    paddingHorizontal: 12,
    marginBottom: 8,
  },

  tickerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.softTeal,
  },

  tickerWindow: {
    flex: 1,
    overflow: 'hidden',
  },

  tickerRow: {
    flexDirection: 'row',
  },

  tickerText: {
    fontSize: 11,
    letterSpacing: 0.4,
    color: COLORS.tealTextOnDark,
  },

  heroArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },

  stage: {
    width: STAGE,
    height: STAGE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pulseRing: {
    position: 'absolute',
    width: STAGE * 0.8,
    height: STAGE * 0.8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.softTeal,
  },

  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.tealLine,
  },

  ringOuter: {
    width: STAGE,
    height: STAGE,
    borderStyle: 'dashed',
  },

  ringInner: {
    width: STAGE * 0.64,
    height: STAGE * 0.64,
  },

  sweepWrap: {
    position: 'absolute',
    width: STAGE,
    height: STAGE,
    alignItems: 'center',
  },

  sweepArm: {
    width: 1.5,
    height: STAGE / 2,
    backgroundColor: '#5FA3AF',
    opacity: 0.8,
  },

  sweepTip: {
    position: 'absolute',
    top: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },

  orbitWrap: {
    position: 'absolute',
    width: STAGE,
    height: STAGE,
  },

  sat: {
    position: 'absolute',
    borderRadius: 999,
  },

  satWhite: {
    width: 12,
    height: 12,
    backgroundColor: COLORS.white,
    top: STAGE * 0.07,
    right: STAGE * 0.26,
  },

  satSoft: {
    width: 10,
    height: 10,
    backgroundColor: COLORS.softTeal,
    bottom: STAGE * 0.14,
    left: STAGE * 0.09,
  },

  satMuted: {
    width: 8,
    height: 8,
    backgroundColor: COLORS.tealTextOnDark,
    top: STAGE * 0.36,
    left: 0,
  },

  /* Server card */

  serverCard: {
    width: STAGE * 0.6,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    padding: 15,
    shadowColor: COLORS.shadowDark,
    shadowOpacity: 0.4,
    shadowRadius: 28,
    shadowOffset: {width: 0, height: 16},
    elevation: 12,
  },

  serverHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 12,
  },

  headDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.line,
  },

  liveBadge: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.softTeal,
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.teal,
  },

  liveText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.teal,
  },

  serverName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 10,
  },

  uptimeTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.mist,
    overflow: 'hidden',
  },

  uptimeFillBar: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.teal,
  },

  uptimeLabel: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 6,
    marginBottom: 12,
  },

  serverStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.mist,
    borderRadius: 14,
    paddingVertical: 9,
  },

  statCell: {
    flex: 1,
    alignItems: 'center',
  },

  statValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.teal,
  },

  statLabel: {
    fontSize: 9,
    color: COLORS.muted,
    marginTop: 1,
  },

  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.line,
  },

  floatChip: {
    position: 'absolute',
    right: -8,
    top: STAGE * 0.1,
    backgroundColor: COLORS.softTeal,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
    shadowColor: COLORS.shadowDark,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 8},
    elevation: 6,
  },

  floatChipValue: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: COLORS.tealDark,
  },

  floatChipLabel: {
    fontSize: 10,
    color: '#2E6B77',
    marginTop: 1,
  },

  /* Bottom sheet */

  sheet: {
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 30,
    shadowColor: COLORS.shadowDark,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: -8},
    elevation: 16,
  },

  copyBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },

  titleCenter: {
    textAlign: 'center',
  },

  description: {
    maxWidth: 320,
    textAlign: 'center',
    marginTop: 13,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.muted,
  },

  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.mist,
    borderRadius: 18,
    paddingVertical: 14,
  },

  stripCell: {
    flex: 1,
    alignItems: 'center',
  },

  stripValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.teal,
  },

  stripLabel: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 2,
  },

  stripRule: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.line,
  },

  spacer: {
    flexGrow: 1,
    minHeight: 24,
  },

  cta: {
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.tealDark,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 8},
    elevation: 6,
  },

  ctaPressed: {
    opacity: 0.9,
    transform: [{scale: 0.98}],
  },

  ctaText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },

  ctaArrowTile: {
    position: 'absolute',
    right: 8,
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  ctaArrow: {
    fontSize: 19,
    color: COLORS.white,
    fontWeight: '600',
  },

  loginHint: {
    marginTop: 16,
    fontSize: 13,
    textAlign: 'center',
    color: COLORS.muted,
  },

  loginLink: {
    color: COLORS.teal,
    fontWeight: '800',
  },
});

export default LandingScreen;
