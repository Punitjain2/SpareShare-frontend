import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../../theme';

/* ============================================================
   SetupTimeline

   The stepper shown above the setup pages only. Render it at
   the top of SetupFlow and pass the index of the active step.
   It never appears on the dashboard or the terminal; those
   screens are owned by AppFlow and have no timeline.

   Default steps: Scan, Check, Install. Pass labels to change.
   ============================================================ */

type Props = {
  activeIndex: number;
  labels?: string[];
};

const DEFAULT_LABELS = ['Scan', 'Check', 'Install'];

const SetupTimeline = ({activeIndex, labels = DEFAULT_LABELS}: Props) => {
  return (
    <View style={styles.root}>
      {labels.map((label, i) => {
        const done = i < activeIndex;
        const active = i === activeIndex;
        const last = i === labels.length - 1;

        return (
          <React.Fragment key={label}>
            <View style={styles.node}>
              <View
                style={[
                  styles.dot,
                  done && styles.dotDone,
                  active && styles.dotActive,
                ]}>
                {done ? (
                  <Text style={styles.dotTick}>{'\u2713'}</Text>
                ) : (
                  <Text
                    style={[styles.dotNum, active && styles.dotNumActive]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.label,
                  (done || active) && styles.labelStrong,
                ]}
                numberOfLines={1}>
                {label}
              </Text>
            </View>

            {!last && (
              <View
                style={[styles.connector, done && styles.connectorDone]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

const DOT = 26;

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
  },
  node: {
    alignItems: 'center',
    width: 64,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 1.5,
    borderColor: '#CDC2AE',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    borderColor: COLORS.teal,
    backgroundColor: COLORS.teal,
  },
  dotDone: {
    borderColor: COLORS.teal,
    backgroundColor: '#C2DEDC',
  },
  dotNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8C8468',
  },
  dotNumActive: {
    color: COLORS.cream,
  },
  dotTick: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.tealDark,
  },
  label: {
    marginTop: 6,
    fontSize: 11.5,
    color: '#8C8468',
  },
  labelStrong: {
    color: COLORS.tealDark,
    fontWeight: '700',
  },
  connector: {
    flex: 1,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: '#DDD3B8',
    marginTop: DOT / 2,
    marginHorizontal: -10,
  },
  connectorDone: {
    backgroundColor: COLORS.teal,
  },
});

export default SetupTimeline;
