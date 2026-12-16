import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../theme';
import {Logo} from '../components/ui';

/* ============================================================
   LoadingScreen

   One short orchestrated pass between setup (or app launch)
   and the dashboard. The logo breathes, a progress bar fills,
   the status line steps through three states, then the whole
   screen fades out and calls onDone.

   The timing is cosmetic. It gives the native side a moment
   to settle; nothing here blocks on real work.
   ============================================================ */

type Props = {
  onDone: () => void;
};

const STATUS_STEPS = [
  'Starting environment',
  'Checking filesystem',
  'Opening dashboard',
];

const TOTAL_MS = 2200;
const FADE_MS = 320;

const LoadingScreen = ({onDone}: Props) => {
  const pulse = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    /* Logo breathing */
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    /* Progress bar fill (width animates, so no native driver) */
    Animated.timing(progress, {
      toValue: 1,
      duration: TOTAL_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    /* Status line steps */
    const t1 = setTimeout(() => setStatusIndex(1), TOTAL_MS * 0.38);
    const t2 = setTimeout(() => setStatusIndex(2), TOTAL_MS * 0.74);

    /* Fade out, then hand over */
    const t3 = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: FADE_MS,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => onDone());
    }, TOTAL_MS);

    return () => {
      loop.stop();
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View style={[styles.root, {opacity: fade}]}>
      <Animated.View
        style={{
          transform: [
            {
              scale: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.07],
              }),
            },
          ],
        }}>
        <Logo size={60} light />
      </Animated.View>

      <View style={styles.barTrack}>
        <Animated.View
          style={[
            styles.barFill,
            {
              width: progress.interpolate({
                inputRange: [0, 1],
                outputRange: ['4%', '100%'],
              }),
            },
          ]}
        />
      </View>

      <Text style={styles.status}>{STATUS_STEPS[statusIndex]}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.tealDark,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 48,
    gap: 26,
  },
  barTrack: {
    alignSelf: 'stretch',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(236, 229, 199, 0.18)',
    overflow: 'hidden',
  },
  barFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C2DEDC',
  },
  status: {
    fontSize: 13,
    letterSpacing: 0.2,
    color: '#C2DEDC',
  },
});

export default LoadingScreen;
