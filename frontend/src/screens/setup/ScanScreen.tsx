import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {COLORS, g} from '../../theme';
import {PrimaryButton} from '../../components/ui';
import InfoTip from '../../components/InfoTip';
import CoachMarks from '../../components/CoachMarks';
import {TUTORIALS} from '../../storage/flags';
import type {CheckResult} from '../../hooks/useLinuxEnvironment';

const {width} = Dimensions.get('window');
const PANEL_H = Math.min(width * 0.78, 310);
const PHONE_W = Math.min(width * 0.3, 118);
const PHONE_H = PHONE_W * 1.8;

/* ============================================================
   Step 1 / Scan

   A dark viewfinder panel with a beam sweeping the phone while
   the real native checks run. When results land, each real
   check ticks in one by one, then the flow moves on by itself.
   ============================================================ */

const SCAN_LABELS = [
  'Waking up your phone...',
  'Reading the processor...',
  'Measuring memory...',
  'Checking free storage...',
  'Looking for Linux components...',
  'Testing the terminal bridge...',
];

type Props = {
  checking: boolean;
  checked: boolean;
  checks: CheckResult[];
  canContinue: boolean;
  onScan: () => void;
  onDone: () => void;
};

/* One checklist row that springs in */

const RevealRow = ({check}: {check: CheckResult}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1,
      damping: 13,
      stiffness: 190,
      useNativeDriver: true,
    }).start();
  }, [anim]);

  const pass = check.status === 'pass';

  return (
    <Animated.View
      style={[
        styles.revealRow,
        {
          opacity: anim,
          transform: [
            {
              translateX: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [26, 0],
              }),
            },
          ],
        },
      ]}>
      <View
        style={[
          styles.revealDot,
          pass ? styles.revealDotPass : styles.revealDotFail,
        ]}>
        <Text
          style={[
            styles.revealDotText,
            pass ? styles.revealDotTextPass : styles.revealDotTextFail,
          ]}>
          {pass ? '✓' : '×'}
        </Text>
      </View>
      <Text style={styles.revealName}>{check.name}</Text>
    </Animated.View>
  );
};

const ScanScreen = ({checking, checked, checks, canContinue, onScan, onDone}: Props) => {
  const beam = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  const [labelIndex, setLabelIndex] = useState(0);
  const [revealed, setRevealed] = useState(0);

  /* Ambient motion */
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(beam, {
          toValue: 1,
          duration: checking ? 1100 : 2600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(beam, {
          toValue: 0,
          duration: checking ? 1100 : 2600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [beam, checking, float, pulse]);

  /* Cycle friendly labels while the real checks run */
  useEffect(() => {
    if (!checking) {
      setLabelIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setLabelIndex(previous => (previous + 1) % SCAN_LABELS.length);
    }, 850);

    return () => clearInterval(interval);
  }, [checking]);

  /* Reveal real results one by one once they exist */
  useEffect(() => {
    if (!checked || checks.length === 0) {
      setRevealed(0);
      return;
    }

    const interval = setInterval(() => {
      setRevealed(previous => {
        if (previous >= checks.length) {
          clearInterval(interval);
          return previous;
        }
        return previous + 1;
      });
    }, 330);

    return () => clearInterval(interval);
  }, [checked, checks.length]);

  /* Advance once everything has ticked in */
//   useEffect(() => {
//     if (checked && checks.length > 0 && revealed >= checks.length) {
//       const timeout = setTimeout(onDone, 700);
//       return () => clearTimeout(timeout);
//     }
//   }, [checked, checks.length, onDone, revealed]);
    /* Advance only after device information is saved */
    useEffect(() => {
      if (
        checked &&
        checks.length > 0 &&
        revealed >= checks.length &&
        canContinue
      ) {
        const timeout = setTimeout(onDone, 700);
        return () => clearTimeout(timeout);
      }
    }, [checked, checks.length, onDone, revealed, canContinue]);

  const beamY = beam.interpolate({
    inputRange: [0, 1],
    outputRange: [-PHONE_H / 2 + 8, PHONE_H / 2 - 8],
  });

  return (
    <View>
      <CoachMarks
        flag={TUTORIALS.scan}
        steps={[
          {
            icon: '1',
            title: 'Three short steps',
            text: 'Check the phone, read the result, install Linux. The whole set-up takes a few minutes and nothing is installed until you tap Install.',
          },
          {
            icon: '?',
            title: 'What the check looks at',
            text: 'Processor type (arm64), Android version, free memory, free storage and the Linux support files. The small i next to each title explains the step.',
          },
          {
            icon: '✓',
            title: 'Then you host',
            text: 'After Linux is in, the dashboard opens. From there you create a server from a GitHub link and get a permanent public link.',
          },
        ]}
      />
      <View style={styles.titleRow}>
        <Text style={g.titleLight}>Is this phone{'\n'}server material?</Text>
        <InfoTip
          title="The phone check"
          body="A quick read of the phone, nothing is changed. It looks at five things an app server needs."
          steps={[
            'Processor: must be arm64 (every phone from the last few years).',
            'Android version: 8 or newer.',
            'Free memory: about 1 GB is comfortable for small apps.',
            'Free storage: Linux needs about 1 GB, plus room for your apps.',
            'Linux support files: the pieces the app ships to run Debian without root.',
          ]}
        />
      </View>
      <Text style={g.subtitleLight}>
        One quick scan tells us. Nothing gets installed yet.
      </Text>

      {/* Viewfinder panel */}
      <View style={styles.panel}>
        {/* Corner brackets */}
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />

        {/* Pulse behind the phone */}
        <Animated.View
          style={[
            styles.pulseRing,
            {
              opacity: pulse.interpolate({
                inputRange: [0, 0.15, 1],
                outputRange: [0, 0.4, 0],
              }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.7, 1.3],
                  }),
                },
              ],
            },
          ]}
        />

        {/* Phone */}
        <Animated.View
          style={[
            styles.phone,
            {
              transform: [
                {
                  translateY: float.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -6],
                  }),
                },
              ],
            },
          ]}>
          <View style={styles.phoneNotch} />
          <View style={styles.phoneScreen}>
            <View style={[styles.phoneBar, {width: '76%'}]} />
            <View style={[styles.phoneBar, {width: '54%'}]} />
            <View style={[styles.phoneBar, {width: '66%'}]} />
            <View style={[styles.phoneBar, {width: '40%'}]} />
          </View>

          {/* Scan beam, clipped to the phone */}
          <Animated.View
            style={[styles.beam, {transform: [{translateY: beamY}]}]}
          />
        </Animated.View>

        {/* Panel footer: live status while checking */}
        <View style={styles.panelFooter}>
          {checking ? (
            <>
              <View style={styles.footerDot} />
              <Text style={styles.footerText}>
                {SCAN_LABELS[labelIndex]}
              </Text>
            </>
          ) : (
            <Text style={styles.footerText}>
              {checked ? 'Scan complete' : 'Camera-grade scan, data stays on device'}
            </Text>
          )}
        </View>
      </View>

      {/* Staged results reveal */}
      {checked && revealed > 0 && (
        <View style={styles.revealCard}>
          {checks.slice(0, revealed).map(check => (
            <RevealRow key={check.name} check={check} />
          ))}
        </View>
      )}

      {!checked && (
        <PrimaryButton
          label={checking ? 'Scanning...' : 'Scan my phone'}
          onPress={onScan}
          loading={checking}
          disabled={checking}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  titleRow: {flexDirection: 'row', alignItems: 'flex-start'},
  panel: {
    height: PANEL_H,
    borderRadius: 26,
    backgroundColor: COLORS.tealDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: COLORS.shadowDark,
    shadowOpacity: 0.3,
    shadowRadius: 22,
    shadowOffset: {width: 0, height: 12},
    elevation: 9,
  },

  corner: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderColor: COLORS.softTeal,
    opacity: 0.8,
  },

  cornerTL: {
    top: 16,
    left: 16,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderTopLeftRadius: 8,
  },

  cornerTR: {
    top: 16,
    right: 16,
    borderTopWidth: 2.5,
    borderRightWidth: 2.5,
    borderTopRightRadius: 8,
  },

  cornerBL: {
    bottom: 16,
    left: 16,
    borderBottomWidth: 2.5,
    borderLeftWidth: 2.5,
    borderBottomLeftRadius: 8,
  },

  cornerBR: {
    bottom: 16,
    right: 16,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
    borderBottomRightRadius: 8,
  },

  pulseRing: {
    position: 'absolute',
    width: PHONE_H * 1.1,
    height: PHONE_H * 1.1,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.softTeal,
  },

  phone: {
    width: PHONE_W,
    height: PHONE_H,
    borderRadius: 22,
    backgroundColor: COLORS.tealDeep,
    borderWidth: 1.5,
    borderColor: COLORS.tealLine,
    alignItems: 'center',
    paddingTop: 12,
    overflow: 'hidden',
  },

  phoneNotch: {
    width: 26,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.tealLine,
    marginBottom: 10,
  },

  phoneScreen: {
    alignSelf: 'stretch',
    flex: 1,
    marginHorizontal: 9,
    marginBottom: 9,
    borderRadius: 12,
    backgroundColor: COLORS.tealDark,
    padding: 9,
    gap: 6,
  },

  phoneBar: {
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.softTeal,
    opacity: 0.45,
  },

  beam: {
    position: 'absolute',
    top: '50%',
    left: 4,
    right: 4,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.offWhite,
    shadowColor: COLORS.cream,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 0},
    elevation: 4,
  },

  panelFooter: {
    position: 'absolute',
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#00000030',
  },

  footerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.offWhite,
  },

  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.tealTextSoft,
  },

  revealCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.sandLine,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 16,
  },

  revealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
  },

  revealDot: {
    width: 26,
    height: 26,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  revealDotPass: {
    backgroundColor: COLORS.softTeal,
  },

  revealDotFail: {
    backgroundColor: COLORS.errorBg,
  },

  revealDotText: {
    fontSize: 14,
    fontWeight: '800',
  },

  revealDotTextPass: {
    color: COLORS.tealDark,
  },

  revealDotTextFail: {
    color: COLORS.errorText,
  },

  revealName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
});

export default ScanScreen;
  
