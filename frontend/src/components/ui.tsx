import React, {useEffect, useRef} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {COLORS, RADIUS} from '../theme';
import APP_NAME from '../constants';

/* ============================================================
   Shared UI pieces, used by every screen
   ============================================================ */

/* ------------------------------------------------------------
   Logo mark: three signal bars in a tilted rounded square.
   light = cream tile for dark screens, otherwise teal tile.
   ------------------------------------------------------------ */

type LogoProps = {
  size?: number;
  light?: boolean;
};

export const Logo = ({size = 32, light = false}: LogoProps) => {
  const tile = light ? COLORS.cream : COLORS.teal;
  const barMain = light ? COLORS.teal : COLORS.cream;
  const barAccent = light ? COLORS.sand : COLORS.softTeal;

  const barWidth = Math.max(3, Math.round(size / 8));

  return (
    <View
      style={[
        ui.logo,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          backgroundColor: tile,
          paddingBottom: size * 0.22,
        },
      ]}>
      <View
        style={{
          width: barWidth,
          height: size * 0.25,
          borderRadius: 2,
          backgroundColor: barMain,
        }}
      />
      <View
        style={{
          width: barWidth,
          height: size * 0.42,
          borderRadius: 2,
          backgroundColor: barMain,
        }}
      />
      <View
        style={{
          width: barWidth,
          height: size * 0.32,
          borderRadius: 2,
          backgroundColor: barAccent,
        }}
      />
    </View>
  );
};

/* ------------------------------------------------------------
   Brand row: logo + app name
   ------------------------------------------------------------ */

type BrandProps = {
  light?: boolean;
  size?: number;
};

export const Brand = ({light = false, size = 32}: BrandProps) => (
  <View style={ui.brandRow}>
    <Logo size={size} light={light} />
    <Text
      style={[
        ui.brandText,
        {fontSize: size / 2 + 2},
        light ? {color: COLORS.cream} : {color: COLORS.ink},
      ]}>
      {APP_NAME}
    </Text>
  </View>
);

/* ------------------------------------------------------------
   Self-blinking dot
   ------------------------------------------------------------ */

export const BlinkDot = ({color = COLORS.teal, size = 6}) => {
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, {
          toValue: 0.25,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(blink, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [blink]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: blink,
      }}
    />
  );
};

/* ------------------------------------------------------------
   Status chip with a live blinking dot
   ------------------------------------------------------------ */

type StatusChipProps = {
  label: string;
  dark?: boolean;
};

export const StatusChip = ({label, dark = false}: StatusChipProps) => (
  <View
    style={[
      ui.statusChip,
      {backgroundColor: dark ? COLORS.tealDark : COLORS.softTeal},
    ]}>
    <BlinkDot color={dark ? COLORS.softTeal : COLORS.teal} />
    <Text
      style={[
        ui.statusText,
        {color: dark ? COLORS.softTeal : COLORS.teal},
      ]}>
      {label}
    </Text>
  </View>
);

/* ------------------------------------------------------------
   Primary button with arrow tile and press spring.
   variant teal = teal fill (light screens)
   variant cream = cream fill (dark screens)
   ------------------------------------------------------------ */

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'teal' | 'cream';
  loading?: boolean;
  disabled?: boolean;
  style?: object;
};

export const PrimaryButton = ({
  label,
  onPress,
  variant = 'teal',
  loading = false,
  disabled = false,
  style,
}: PrimaryButtonProps) => {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, {toValue: 0.96, useNativeDriver: true}).start();

  const pressOut = () =>
    Animated.spring(scale, {toValue: 1, useNativeDriver: true}).start();

  const teal = variant === 'teal';

  const fill = disabled
    ? COLORS.sandLine
    : teal
      ? COLORS.teal
      : COLORS.offWhite;

  const textColor = disabled
    ? COLORS.placeholder
    : teal
      ? COLORS.offWhite
      : COLORS.tealDark;

  const tile = disabled ? COLORS.sand : teal ? COLORS.softTeal : COLORS.teal;
  const arrowColor = disabled
    ? COLORS.placeholder
    : teal
      ? COLORS.teal
      : COLORS.cream;

  return (
    <Animated.View style={[{transform: [{scale}]}, style]}>
      <Pressable
        style={[
          ui.primaryButton,
          {backgroundColor: fill},
          disabled && ui.primaryButtonFlat,
        ]}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={onPress}
        disabled={disabled || loading}>
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <>
            <Text style={[ui.primaryButtonText, {color: textColor}]}>
              {label}
            </Text>
            <View style={[ui.arrowTile, {backgroundColor: tile}]}>
              <Text style={[ui.arrow, {color: arrowColor}]}>→</Text>
            </View>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};

const ui = StyleSheet.create({
  logo: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    transform: [{rotate: '-6deg'}],
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  brandText: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },

  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  primaryButton: {
    height: 60,
    borderRadius: RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.shadowDark,
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: {width: 0, height: 9},
    elevation: 6,
  },

  primaryButtonFlat: {
    shadowOpacity: 0,
    elevation: 0,
  },

  primaryButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },

  arrowTile: {
    position: 'absolute',
    right: 9,
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  arrow: {
    fontSize: 19,
    fontWeight: '600',
  },
});
