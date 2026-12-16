import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {COLORS, g} from '../../theme';
import {PrimaryButton} from '../../components/ui';
import InfoTip from '../../components/InfoTip';
import type {CheckResult, DeviceInfo} from '../../hooks/useLinuxEnvironment';

/* ============================================================
   Step 2 / Verdict

   A big score hero with floating celebration dots on success.
   Failed checks surface automatically; the full technical
   report stays behind a fold.
   ============================================================ */

type Props = {
  compatible: boolean | null;
  checks: CheckResult[];
  deviceInfo: DeviceInfo | null;
  checking: boolean;
  onRescan: () => void;
  onContinue: () => void;
  onBack: () => void;
};

/* Floating celebration dot */

const FloatDot = ({
  delay,
  left,
  color,
}: {
  delay: number;
  left: number;
  color: string;
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [anim, delay]);

  return (
    <Animated.View
      style={[
        styles.floatDot,
        {
          left: `${left}%`,
          backgroundColor: color,
          opacity: anim.interpolate({
            inputRange: [0, 0.15, 0.8, 1],
            outputRange: [0, 0.9, 0.5, 0],
          }),
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -70],
              }),
            },
          ],
        },
      ]}
    />
  );
};

const VerdictScreen = ({
  compatible,
  checks,
  deviceInfo,
  checking,
  onRescan,
  onContinue,
  onBack,
}: Props) => {
  const [showReport, setShowReport] = useState(false);

  const heroScale = useRef(new Animated.Value(0.9)).current;
  const heroFade = useRef(new Animated.Value(0)).current;
  const belowFade = useRef(new Animated.Value(0)).current;

  const passed = checks.filter(item => item.status === 'pass').length;
  const failed = checks.filter(item => item.status === 'fail');
  // Debian not being installed yet is expected before setup,
  // so only the other failures block the user.
  const blocking = failed.filter(item => item.name !== 'Debian environment');

  useEffect(() => {
    heroScale.setValue(0.9);
    heroFade.setValue(0);
    belowFade.setValue(0);

    Animated.sequence([
      Animated.parallel([
        Animated.spring(heroScale, {
          toValue: 1,
          damping: 11,
          stiffness: 150,
          useNativeDriver: true,
        }),
        Animated.timing(heroFade, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(belowFade, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
    ]).start();
  }, [belowFade, compatible, heroFade, heroScale]);

  return (
    <View>
      <View style={styles.titleRow}>
        <Text style={g.titleLight}>
          {compatible ? 'Good news.' : 'Almost there.'}
        </Text>
        <InfoTip
          title="Reading the result"
          body="Each line is one check. A tick means the phone passes it. A flagged line says what to fix, usually free up storage or memory. The full report lists the exact figures."
          steps={[
            'All passed: tap Set up Linux.',
            'Storage flagged: delete large videos or apps, then tap Run the check again.',
            'Processor or Android flagged: this phone cannot host; try another spare phone.',
          ]}
        />
      </View>
      <Text style={g.subtitleLight}>
        {compatible
          ? 'This phone can run its own Linux server.'
          : 'A few things need attention before this phone can host.'}
      </Text>

      {/* Score hero */}
      <Animated.View
        style={[
          styles.hero,
          compatible ? styles.heroGood : styles.heroBad,
          {opacity: heroFade, transform: [{scale: heroScale}]},
        ]}>
        {compatible && (
          <>
            <FloatDot delay={0} left={16} color={COLORS.softTeal} />
            <FloatDot delay={700} left={50} color={COLORS.cream} />
            <FloatDot delay={1400} left={80} color={COLORS.sand} />
          </>
        )}

        <Text style={styles.heroScore}>
          {passed}
          <Text style={styles.heroScoreTotal}>/{checks.length}</Text>
        </Text>
        <Text style={styles.heroScoreLabel}>checks passed</Text>

        <View
          style={[
            styles.heroBadge,
            compatible ? styles.heroBadgeGood : styles.heroBadgeBad,
          ]}>
          <Text
            style={[
              styles.heroBadgeText,
              compatible
                ? styles.heroBadgeTextGood
                : styles.heroBadgeTextBad,
            ]}>
            {compatible ? '✓  server ready' : '!  not ready yet'}
          </Text>
        </View>
      </Animated.View>

      <Animated.View style={{opacity: belowFade}}>
        {/* Blocking issues surface automatically */}
        {!compatible && blocking.length > 0 && (
          <View style={styles.fixCard}>
            <Text style={styles.fixTitle}>What to fix</Text>
            {blocking.map(item => (
              <View key={item.name} style={styles.fixRow}>
                <View style={styles.fixBar} />
                <View style={styles.fixText}>
                  <Text style={g.rowTitle}>{item.name}</Text>
                  <Text style={styles.fixValue}>{item.value}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Device overview as horizontal cards */}
        {deviceInfo && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.deviceRow}>
            {[
              ['Android', deviceInfo.androidVersion || 'Unknown'],
              ['Chip', deviceInfo.architecture || 'Unknown'],
              ['Free RAM', deviceInfo.availableRam || 'Unknown'],
              ['Free space', deviceInfo.availableStorage || 'Unknown'],
              ['SDK', String(deviceInfo.sdkVersion ?? 'Unknown')],
            ].map(([label, value]) => (
              <View key={label} style={styles.deviceCard}>
                <Text style={styles.deviceLabel}>{label}</Text>
                <Text style={styles.deviceValue} numberOfLines={1}>
                  {value}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Full report fold */}
        <Pressable
          style={styles.reportToggle}
          onPress={() => setShowReport(previous => !previous)}>
          <Text style={g.linkText}>
            {showReport ? 'Hide the full report' : 'See the full report'}
          </Text>
          <Text style={styles.reportToggleIcon}>
            {showReport ? '▴' : '▾'}
          </Text>
        </Pressable>

        {showReport && (
          <View style={g.card}>
            <Text style={g.cardTitle}>Every check</Text>
            <Text style={g.cardSubtitle}>
              A flagged Debian check just means it is not installed yet.
              That gets fixed in the next step.
            </Text>

            {checks.map((item, index) => (
              <View key={`${item.name}-${index}`} style={styles.checkRow}>
                <View
                  style={[
                    styles.checkDot,
                    item.status === 'pass'
                      ? styles.checkDotPass
                      : styles.checkDotFail,
                  ]}>
                  <Text style={styles.checkDotText}>
                    {item.status === 'pass' ? '✓' : '×'}
                  </Text>
                </View>
                <View style={styles.checkText}>
                  <Text style={g.rowTitle}>{item.name}</Text>
                  <Text style={g.rowDescription}>{item.description}</Text>
                  <Text
                    style={[
                      styles.checkValue,
                      item.status === 'fail' && styles.checkValueFail,
                    ]}>
                    {item.value}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <PrimaryButton
          label="Set up Linux"
          onPress={onContinue}
          disabled={!compatible}
        />

        <Pressable
          style={styles.secondary}
          onPress={onRescan}
          disabled={checking}>
          <Text style={g.linkText}>
            {checking ? 'Scanning...' : 'Scan again'}
          </Text>
        </Pressable>

        <Pressable style={styles.textLink} onPress={onBack}>
          <Text style={styles.textLinkText}>Back to scan</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  titleRow: {flexDirection: 'row', alignItems: 'flex-start'},
  hero: {
    borderRadius: 26,
    paddingVertical: 28,
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 16,
    overflow: 'hidden',
  },

  heroGood: {
    backgroundColor: COLORS.tealDark,
  },

  heroBad: {
    backgroundColor: COLORS.sand,
  },

  floatDot: {
    position: 'absolute',
    bottom: 18,
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  heroScore: {
    fontSize: 58,
    lineHeight: 62,
    fontWeight: '800',
    letterSpacing: -2.5,
    color: COLORS.offWhite,
  },

  heroScoreTotal: {
    fontSize: 26,
    letterSpacing: -1,
    color: COLORS.tealTextSoft,
  },

  heroScoreLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.tealTextSoft,
    marginTop: 2,
  },

  heroBadge: {
    marginTop: 16,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
  },

  heroBadgeGood: {
    backgroundColor: COLORS.softTeal,
  },

  heroBadgeBad: {
    backgroundColor: COLORS.cream,
  },

  heroBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },

  heroBadgeTextGood: {
    color: COLORS.tealDark,
  },

  heroBadgeTextBad: {
    color: '#7A6A4A',
  },

  fixCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.sandLine,
    padding: 16,
    marginBottom: 14,
  },

  fixTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.errorText,
    marginBottom: 8,
  },

  fixRow: {
    flexDirection: 'row',
    gap: 11,
    paddingVertical: 8,
  },

  fixBar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: COLORS.error,
  },

  fixText: {
    flex: 1,
  },

  fixValue: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.errorText,
    marginTop: 3,
  },

  deviceRow: {
    gap: 9,
    paddingVertical: 2,
    marginBottom: 12,
  },

  deviceCard: {
    minWidth: 104,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.sandLine,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  deviceLabel: {
    fontSize: 10,
    color: COLORS.mutedSand,
    marginBottom: 5,
  },

  deviceValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.teal,
  },

  reportToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    marginBottom: 8,
  },

  reportToggleIcon: {
    fontSize: 12,
    color: COLORS.teal,
  },

  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.creamSoft,
  },

  checkDot: {
    width: 26,
    height: 26,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },

  checkDotPass: {
    backgroundColor: COLORS.softTeal,
  },

  checkDotFail: {
    backgroundColor: COLORS.errorBg,
  },

  checkDotText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.tealDark,
  },

  checkText: {
    flex: 1,
  },

  checkValue: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.teal,
    marginTop: 5,
  },

  checkValueFail: {
    color: COLORS.errorText,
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

export default VerdictScreen;
