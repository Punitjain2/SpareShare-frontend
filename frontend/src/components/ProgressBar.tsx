import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../theme';
import {formatBytes, Progress, useProgress} from '../services/progress';

/* ============================================================
   ProgressBar: a labelled bar with a percentage.

   <ProgressBar percent={42} label="Downloading Python" detail="31 MB of 74 MB" />
   percent null shows an indeterminate sweep.

   <DownloadProgress /> subscribes to the live download progress
   published by services/progress and renders nothing when idle.
   ============================================================ */

type Props = {
  percent: number | null;
  label?: string;
  detail?: string;
  /* Shown small after the percentage, for example "estimate". */
  note?: string;
  light?: boolean;
};

export const ProgressBar = ({percent, label, detail, note, light = false}: Props) => {
  const width = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (percent === null) {
      const loop = Animated.loop(
        Animated.timing(sweep, {toValue: 1, duration: 1400, useNativeDriver: true}),
      );
      loop.start();
      return () => loop.stop();
    }
    Animated.timing(width, {
      toValue: Math.max(0, Math.min(100, percent)),
      duration: 400,
      useNativeDriver: false,
    }).start();
    return undefined;
  }, [percent, width, sweep]);

  const ink = light ? '#FFFFFF' : COLORS.ink;
  const muted = light ? 'rgba(255,255,255,0.75)' : COLORS.muted;

  return (
    <View style={styles.wrap}>
      {label || percent !== null ? (
        <View style={styles.row}>
          <Text style={[styles.label, {color: ink}]} numberOfLines={1}>
            {label ?? ''}
          </Text>
          {percent !== null ? (
            <Text style={[styles.percent, {color: ink}]}>
              {Math.round(percent)}%
              {note ? <Text style={[styles.note, {color: muted}]}>  {note}</Text> : null}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.track, light && styles.trackLight]}>
        {percent === null ? (
          <Animated.View
            style={[
              styles.fill,
              styles.sweep,
              {
                transform: [
                  {
                    translateX: sweep.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-120, 360],
                    }),
                  },
                ],
              },
            ]}
          />
        ) : (
          <Animated.View
            style={[
              styles.fill,
              {
                width: width.interpolate({inputRange: [0, 100], outputRange: ['0%', '100%']}),
              },
            ]}
          />
        )}
      </View>
      {detail ? <Text style={[styles.detail, {color: muted}]}>{detail}</Text> : null}
    </View>
  );
};

const labelFor = (progress: Progress) =>
  progress.label === 'agent'
    ? 'Downloading the device agent'
    : progress.label === 'python'
      ? 'Downloading Python'
      : progress.label === 'runtime'
        ? 'Preparing Node.js, Python and Git'
        : 'Downloading';

export const DownloadProgress = ({light = false}: {light?: boolean}) => {
  const progress = useProgress();
  if (!progress) {
    return null;
  }
  const detail =
    progress.total > 0
      ? `${formatBytes(progress.done)} of ${formatBytes(progress.total)}`
      : progress.done > 0
        ? `${formatBytes(progress.done)} so far`
        : 'Starting';
  return (
    <ProgressBar
      percent={progress.percent}
      label={labelFor(progress)}
      detail={detail}
      light={light}
    />
  );
};

export default ProgressBar;

const styles = StyleSheet.create({
  wrap: {marginTop: 10},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 6},
  label: {flex: 1, fontSize: 13, fontWeight: '700', paddingRight: 8},
  percent: {fontSize: 15, fontWeight: '800'},
  note: {fontSize: 11, fontWeight: '600'},
  track: {height: 8, borderRadius: 4, backgroundColor: COLORS.mist, overflow: 'hidden'},
  trackLight: {backgroundColor: 'rgba(255,255,255,0.18)'},
  fill: {height: '100%', borderRadius: 4, backgroundColor: COLORS.teal},
  sweep: {width: 120, backgroundColor: '#7CE7BE'},
  detail: {fontSize: 12, marginTop: 5},
});
