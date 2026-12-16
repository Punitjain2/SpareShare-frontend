import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {COLORS, g} from '../../theme';
import {PrimaryButton} from '../../components/ui';
import DpkgRecoveryPanel from './DpkgRecoveryPanel';
import {ProgressBar} from '../../components/ProgressBar';
import InfoTip from '../../components/InfoTip';
import {getNumber, setNumber, TUTORIALS} from '../../storage/flags';

/* The native installer reports no bytes, so the bar is an estimate:
   elapsed time against how long the last install on this phone took
   (or 4 minutes the first time). It is labelled as an estimate and
   stops at 95% until the installer really finishes. */
const DEFAULT_INSTALL_SECONDS = 240;

const useEstimatedProgress = (installing: boolean, done: boolean) => {
  const [elapsed, setElapsed] = useState(0);
  const [expected, setExpected] = useState(DEFAULT_INSTALL_SECONDS);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    getNumber(TUTORIALS.installSeconds).then(value => {
      if (value && value > 30) {
        setExpected(value);
      }
    });
  }, []);

  useEffect(() => {
    if (!installing) {
      if (startedAt.current && done) {
        const took = Math.round((Date.now() - startedAt.current) / 1000);
        if (took > 20) {
          setNumber(TUTORIALS.installSeconds, took);
        }
      }
      startedAt.current = null;
      return;
    }
    startedAt.current = Date.now();
    setElapsed(0);
    const timer = setInterval(() => {
      if (startedAt.current) {
        setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [installing, done]);

  const percent = installing
    ? Math.min(95, Math.round((elapsed / expected) * 100))
    : done
      ? 100
      : null;

  return {elapsed, expected, percent};
};

const formatSeconds = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${s.toString().padStart(2, '0')} s` : `${s} s`;
};

const {width} = Dimensions.get('window');
const PANEL_H = Math.min(width * 0.56, 220);
const ROW_H = 58;

/* ============================================================
   Step 3 / Install

   Cloud to phone: data packets stream across the panel while
   the real installer runs. The native installer reports no
   granular progress, so the moving parts are ambient and the
   real status text from the hook stays prominent.
   ============================================================ */

const STAGES = [
  ['Download', 'Fetching the Debian filesystem'],
  ['Verify', 'Checking the archive is intact'],
  ['Extract', 'Unpacking onto private storage'],
  ['Finalise', 'Confirming everything is ready'],
];

type Props = {
  linuxReady: boolean;
  installing: boolean;
  compatible: boolean | null;
  setupStatus: string;
  setupMessage: string;
  onInstall: () => void;
  onOpenTerminal: () => void;
  onRefresh: () => void;
  onBack: () => void;
};

/* A data packet traveling from cloud to phone */

const Packet = ({delay, active}: {delay: number; active: boolean}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      anim.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {toValue: 0, duration: 0, useNativeDriver: true}),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [active, anim, delay]);

  if (!active) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.packet,
        {
          opacity: anim.interpolate({
            inputRange: [0, 0.1, 0.9, 1],
            outputRange: [0, 1, 1, 0],
          }),
          transform: [
            {
              translateX: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, width * 0.34],
              }),
            },
          ],
        },
      ]}
    />
  );
};



const InstallScreen = ({
  linuxReady,
  installing,
  compatible,
  setupStatus,
  setupMessage,
  onInstall,
  onOpenTerminal,
  onRefresh,
  onBack,
}: Props) => {

  const recoveryNeeded =
    /dpkg|bootstrap|package database/i.test(
      `${setupStatus} ${setupMessage}`,
    );

  const glowTravel = useRef(new Animated.Value(0)).current;
  const successPop = useRef(new Animated.Value(linuxReady ? 1 : 0)).current;
  const breathe = useRef(new Animated.Value(0)).current;

  /* Glow dot traveling down the timeline while installing */
  useEffect(() => {
    if (!installing) {
      glowTravel.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.timing(glowTravel, {
        toValue: 1,
        duration: 2600,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    );

    loop.start();

    return () => loop.stop();
  }, [glowTravel, installing]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [breathe]);

  useEffect(() => {
    Animated.spring(successPop, {
      toValue: linuxReady ? 1 : 0,
      damping: 9,
      stiffness: 170,
      useNativeDriver: true,
    }).start();
  }, [linuxReady, successPop]);

  const estimate = useEstimatedProgress(installing, linuxReady);

  return (
    <View>
      <View style={styles.titleRow}>
        <Text style={g.titleLight}>
          {linuxReady ? 'Linux is in.' : 'One tap install.'}
        </Text>
        <InfoTip
          title="What gets installed"
          body="A small Debian Linux (about 75 MB to download, about 400 MB unpacked) goes into the app's private storage. It runs inside the app with PRoot, so no root access is needed and nothing else on the phone changes. Your apps and the SpareShare agent run inside it."
          steps={[
            'Download: the Debian archive from the SpareShare backend.',
            'Verify: its checksum is compared with the one built into the app.',
            'Extract: unpacked into private storage.',
            'Finalise: a first command runs to confirm Linux answers.',
          ]}
        />
      </View>
      <Text style={g.subtitleLight}>
        {linuxReady
          ? 'Debian is set up and ready to take commands.'
          : 'We fetch, verify and unpack Debian for you. You just wait.'}
      </Text>

      {/* Transfer panel */}
      <View style={styles.panel}>
        {/* Cloud */}
        <View style={styles.cloud}>
          <View style={styles.cloudBump} />
          <Text style={styles.cloudText}>debian</Text>
        </View>

        {/* Dotted link with packets */}
        <View style={styles.link}>
          <View style={styles.linkDots}>
            {[0, 1, 2, 3, 4, 5].map(index => (
              <View key={index} style={styles.linkDot} />
            ))}
          </View>
          <Packet delay={0} active={installing} />
          <Packet delay={450} active={installing} />
          <Packet delay={900} active={installing} />
        </View>

        {/* Phone */}
        <Animated.View
          style={[
            styles.phone,
            {
              transform: [
                {
                  scale: breathe.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, installing ? 1.04 : 1.01],
                  }),
                },
              ],
            },
          ]}>
          <View style={styles.phoneNotch} />
          <View
            style={[
              styles.phoneScreen,
              linuxReady && styles.phoneScreenReady,
            ]}>
            <Animated.Text
              style={[
                styles.phoneTick,
                {opacity: successPop, transform: [{scale: successPop}]},
              ]}>
              ✓
            </Animated.Text>
          </View>
        </Animated.View>
      </View>

      {/* Timeline */}
      <View style={g.card}>
        <View style={styles.timeline}>
          <View style={styles.timelineRail} />

          {installing && (
            <Animated.View
              style={[
                styles.timelineGlow,
                {
                  transform: [
                    {
                      translateY: glowTravel.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, ROW_H * (STAGES.length - 1)],
                      }),
                    },
                  ],
                },
              ]}
            />
          )}

          {STAGES.map((stage, index) => (
            <View key={stage[0]} style={[styles.stageRow, {height: ROW_H}]}>
              <View
                style={[
                  styles.stageNode,
                  linuxReady && styles.stageNodeDone,
                ]}>
                <Text
                  style={[
                    styles.stageNodeText,
                    linuxReady && styles.stageNodeTextDone,
                  ]}>
                  {linuxReady ? '✓' : index + 1}
                </Text>
              </View>
              <View style={styles.stageText}>
                <Text style={g.rowTitle}>{stage[0]}</Text>
                <Text style={g.rowDescription}>{stage[1]}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Real status from the hook */}
      <View style={[styles.statusCard, linuxReady && styles.statusReady]}>
        <Text
          style={[styles.statusTitle, linuxReady && styles.statusTitleReady]}>
          {setupStatus}
        </Text>
        <Text style={styles.statusText}>{setupMessage}</Text>
        {installing || linuxReady ? (
          <ProgressBar
            percent={estimate.percent}
            label={
              installing
                ? `Elapsed ${formatSeconds(estimate.elapsed)}`
                : 'Complete'
            }
            note={installing ? 'estimate' : undefined}
            detail={
              installing
                ? `The installer does not report bytes. The bar is based on the last install on this phone (about ${formatSeconds(estimate.expected)}).`
                : undefined
            }
          />
        ) : null}
      </View>

      {recoveryNeeded && !linuxReady && (
        <DpkgRecoveryPanel />
      )}

      {linuxReady ? (
        <PrimaryButton
          label="Open my terminal"
          onPress={onOpenTerminal}
        />
      ) : recoveryNeeded ? (
        <Text style={g.footerNote}>
          Debian recovery is required. Diagnose and repair the existing
          installation before continuing.
        </Text>
      ) : (
        <PrimaryButton
          label={installing ? 'Installing...' : 'Install Linux'}
          onPress={onInstall}
          loading={installing}
          disabled={installing || !compatible}
        />
      )}

      {!compatible && !linuxReady && (
        <Text style={g.footerNote}>
          Fix the flagged device checks before installing.
        </Text>
      )}

      {linuxReady && (
        <Pressable style={styles.secondary} onPress={onRefresh}>
          <Text style={g.linkText}>Refresh status</Text>
        </Pressable>
      )}

      <Pressable style={styles.textLink} onPress={onBack}>
        <Text style={styles.textLinkText}>Back to results</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  titleRow: {flexDirection: 'row', alignItems: 'center'},
  panel: {
    height: PANEL_H,
    borderRadius: 26,
    backgroundColor: COLORS.tealDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginTop: 22,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: COLORS.shadowDark,
    shadowOpacity: 0.3,
    shadowRadius: 22,
    shadowOffset: {width: 0, height: 12},
    elevation: 9,
  },

  cloud: {
    width: 78,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.tealDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cloudBump: {
    position: 'absolute',
    top: -14,
    left: 18,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.tealDeep,
  },

  cloudText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.softTeal,
  },

  link: {
    flex: 1,
    height: 30,
    justifyContent: 'center',
    marginHorizontal: 12,
  },

  linkDots: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  linkDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.tealLine,
  },

  packet: {
    position: 'absolute',
    left: 0,
    width: 11,
    height: 11,
    borderRadius: 4,
    backgroundColor: COLORS.cream,
  },

  phone: {
    width: 56,
    height: 96,
    borderRadius: 16,
    backgroundColor: COLORS.tealDeep,
    borderWidth: 1.5,
    borderColor: COLORS.tealLine,
    alignItems: 'center',
    paddingTop: 8,
  },

  phoneNotch: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.tealLine,
    marginBottom: 7,
  },

  phoneScreen: {
    alignSelf: 'stretch',
    flex: 1,
    marginHorizontal: 6,
    marginBottom: 6,
    borderRadius: 9,
    backgroundColor: COLORS.tealDark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  phoneScreenReady: {
    backgroundColor: COLORS.softTeal,
  },

  phoneTick: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.tealDark,
  },

  timeline: {
    position: 'relative',
    paddingLeft: 2,
  },

  timelineRail: {
    position: 'absolute',
    left: 17,
    top: ROW_H / 2,
    bottom: ROW_H / 2,
    width: 2,
    borderRadius: 1,
    backgroundColor: COLORS.sandLine,
  },

  timelineGlow: {
    position: 'absolute',
    left: 11,
    top: ROW_H / 2 - 7,
    width: 14,
    height: 14,
    borderRadius: 8,
    backgroundColor: COLORS.softTeal,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 0},
    elevation: 3,
  },

  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  stageNode: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: COLORS.creamSoft,
    borderWidth: 1,
    borderColor: COLORS.sandLine,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stageNodeDone: {
    backgroundColor: COLORS.teal,
    borderColor: COLORS.teal,
  },

  stageNodeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.mutedSand,
  },

  stageNodeTextDone: {
    color: COLORS.cream,
  },

  stageText: {
    flex: 1,
  },

  statusCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.sandLine,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },

  statusReady: {
    backgroundColor: COLORS.softTeal,
    borderColor: COLORS.softTeal,
  },

  statusTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
    textAlign: 'center',
  },

  statusTitleReady: {
    color: COLORS.tealDark,
  },

  statusText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 6,
  },

  secondary: {
    alignItems: 'center',
    paddingVertical: 15,
  },

  textLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },

  textLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.mutedSand,
  },
});

export default InstallScreen;
