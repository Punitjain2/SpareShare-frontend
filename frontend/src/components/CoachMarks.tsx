import React, {useEffect, useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../theme';
import {getFlag, setFlag} from '../storage/flags';

/* ============================================================
   CoachMarks: a short first-run tutorial.

   A sequence of cards (icon, title, text) shown once per screen,
   with Next, Back and Skip. The "seen" flag is stored so the
   tutorial does not come back. Pass `force` to show it again
   from a help button.
   ============================================================ */

export type CoachStep = {icon: string; title: string; text: string};

type Props = {
  /* Storage flag that remembers this tutorial was seen. */
  flag: string;
  steps: CoachStep[];
  /* Show even if the flag is set (for a "Show tutorial" button). */
  force?: boolean;
  onDone?: () => void;
};

const CoachMarks = ({flag, steps, force = false, onDone}: Props) => {
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (force) {
      setIndex(0);
      setVisible(true);
      return;
    }
    getFlag(flag).then(seen => {
      if (!cancelled && !seen) {
        setIndex(0);
        setVisible(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [flag, force]);

  const finish = () => {
    setVisible(false);
    setFlag(flag, true);
    onDone?.();
  };

  if (!visible || steps.length === 0) {
    return null;
  }

  const step = steps[index];
  const last = index === steps.length - 1;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.top}>
            <Text style={styles.counter}>
              {index + 1} of {steps.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={finish}
              hitSlop={10}
              style={({pressed}) => pressed && styles.pressed}>
              <Text style={styles.skip}>Skip</Text>
            </Pressable>
          </View>

          <View style={styles.iconWrap}>
            <Text style={styles.icon}>{step.icon}</Text>
          </View>
          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.text}>{step.text}</Text>

          <View style={styles.dots}>
            {steps.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === index && styles.dotActive]}
              />
            ))}
          </View>

          <View style={styles.buttons}>
            {index > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setIndex(index - 1)}
                style={({pressed}) => [styles.ghost, pressed && styles.pressed]}>
                <Text style={styles.ghostText}>Back</Text>
              </Pressable>
            ) : (
              <View />
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => (last ? finish() : setIndex(index + 1))}
              style={({pressed}) => [styles.primary, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>{last ? 'Done' : 'Next'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default CoachMarks;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 44, 0.6)',
    justifyContent: 'flex-end',
    padding: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  top: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  counter: {fontSize: 12, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.5},
  skip: {fontSize: 13, fontWeight: '700', color: COLORS.teal},
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.mist,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 12,
  },
  icon: {fontSize: 26, color: COLORS.teal, fontWeight: '800'},
  title: {fontSize: 20, fontWeight: '800', color: COLORS.ink, marginBottom: 6},
  text: {fontSize: 15, lineHeight: 22, color: COLORS.ink},
  dots: {flexDirection: 'row', marginTop: 16},
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.line,
    marginRight: 6,
  },
  dotActive: {backgroundColor: COLORS.teal, width: 18},
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  primary: {
    backgroundColor: COLORS.teal,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryText: {color: '#FFFFFF', fontWeight: '800', fontSize: 14},
  ghost: {paddingHorizontal: 14, paddingVertical: 11},
  ghostText: {color: COLORS.teal, fontWeight: '700', fontSize: 14},
  pressed: {opacity: 0.7},
});
