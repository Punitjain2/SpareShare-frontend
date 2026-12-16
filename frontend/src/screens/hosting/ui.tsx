import React, {useRef} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import InfoTip, {TipContent} from '../../components/InfoTip';
import {useScrollIntoView} from '../../components/KeyboardScroll';
import {COLORS, RADIUS, SPACING} from '../../theme';

/* ============================================================
   Shared building blocks for the hosting screens.
   Colours and spacing come from the global theme.
   ============================================================ */

const STATUS = {
  good: {fg: '#157347', bg: '#E3F4EA'},
  warn: {fg: '#9A6700', bg: '#FFF4D6'},
  bad: {fg: COLORS.errorText, bg: COLORS.errorBg},
  idle: {fg: COLORS.muted, bg: COLORS.mist},
  info: {fg: COLORS.teal, bg: COLORS.softTeal},
};

export type Tone = keyof typeof STATUS;

const TONE_BY_STATUS: Record<string, Tone> = {
  running: 'good',
  online: 'good',
  connected: 'good',
  completed: 'good',
  healthy: 'good',
  success: 'good',
  starting: 'warn',
  stopping: 'warn',
  queued: 'warn',
  pending: 'warn',
  uploading: 'warn',
  deploying: 'warn',
  awaiting_tunnel: 'warn',
  degraded: 'warn',
  warning: 'warn',
  cloning: 'warn',
  detecting: 'warn',
  installing_runtime: 'warn',
  installing_dependencies: 'warn',
  building: 'warn',
  failed: 'bad',
  down: 'bad',
  critical: 'bad',
  offline: 'bad',
  disconnected: 'bad',
  stopped: 'idle',
  cancelled: 'idle',
  superseded: 'idle',
  unknown: 'idle',
  disabled: 'idle',
  info: 'info',
};

export const toneFor = (status?: string | null): Tone =>
  TONE_BY_STATUS[String(status ?? 'unknown')] ?? 'idle';

export const label = (value?: string | null): string =>
  String(value ?? 'unknown').replace(/_/g, ' ');

/* ---------- Formatters */

export const formatBytes = (bytes?: number | null): string => {
  if (typeof bytes !== 'number' || !isFinite(bytes) || bytes < 0) {
    return 'Not available';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
};

export const formatAgo = (iso?: string | null): string => {
  if (!iso) {
    return 'never';
  }
  const seconds = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (!isFinite(seconds)) {
    return 'unknown';
  }
  if (seconds < 10) {
    return 'just now';
  }
  if (seconds < 60) {
    return `${seconds}s ago`;
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ago`;
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ago`;
  }
  return `${Math.floor(seconds / 86400)}d ago`;
};

export const formatDuration = (seconds?: number | null): string => {
  if (typeof seconds !== 'number' || !isFinite(seconds) || seconds <= 0) {
    return 'Not available';
  }
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m`;
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  }
  return `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h`;
};

/* ---------- Confirm dialog */

export const confirm = (
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  destructive = false,
) =>
  Alert.alert(title, message, [
    {text: 'Cancel', style: 'cancel'},
    {
      text: confirmLabel,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);

/* ---------- Components */

export const ScreenHeader = ({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) => (
  <View style={styles.header}>
    {onBack ? (
      <Pressable
        onPress={onBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({pressed}) => [styles.backButton, pressed && styles.pressed]}>
        <Text style={styles.backText}>‹</Text>
      </Pressable>
    ) : null}
    <View style={styles.headerText}>
      <Text style={styles.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={styles.headerSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
    {right}
  </View>
);

export const Card = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) => <View style={[styles.card, style]}>{children}</View>;

export const SectionLabel = ({children}: {children: string}) => (
  <Text style={styles.sectionLabel}>{children}</Text>
);

export const Pill = ({
  status,
  text,
}: {
  status?: string | null;
  text?: string;
}) => {
  const tone = STATUS[toneFor(status)];
  return (
    <View style={[styles.pill, {backgroundColor: tone.bg}]}>
      <View style={[styles.pillDot, {backgroundColor: tone.fg}]} />
      <Text style={[styles.pillText, {color: tone.fg}]}>
        {text ?? label(status)}
      </Text>
    </View>
  );
};

export const Button = ({
  title,
  onPress,
  kind = 'primary',
  loading = false,
  disabled = false,
  compact = false,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: object;
}) => {
  const inactive = disabled || loading;
  const background =
    kind === 'primary'
      ? COLORS.teal
      : kind === 'danger'
        ? COLORS.errorBg
        : COLORS.mist;
  const color =
    kind === 'primary'
      ? COLORS.white
      : kind === 'danger'
        ? COLORS.errorText
        : COLORS.tealDark;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{disabled: inactive, busy: loading}}
      style={({pressed}) => [
        styles.button,
        compact && styles.buttonCompact,
        {backgroundColor: background},
        inactive && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : (
        <Text style={[styles.buttonText, compact && styles.buttonTextCompact, {color}]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
};

export const Field = ({
  label: fieldLabel,
  hint,
  error,
  tip,
  onFocus,
  ...input
}: {
  label: string;
  hint?: string;
  error?: string | null;
  /* Optional explainer shown as a small "i" next to the label. */
  tip?: TipContent;
} & TextInputProps) => {
  const wrap = useRef<View>(null);
  const scrollIntoView = useScrollIntoView(wrap);

  return (
    <View ref={wrap} style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{fieldLabel}</Text>
        {tip ? <InfoTip {...tip} size={17} /> : null}
      </View>
      <TextInput
        placeholderTextColor={COLORS.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        {...input}
        onFocus={event => {
          scrollIntoView();
          onFocus?.(event);
        }}
        style={[styles.input, input.multiline && styles.inputMultiline, input.style]}
      />
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
};

export const Tabs = <T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: {key: T; title: string}[];
  active: T;
  onChange: (key: T) => void;
}) => (
  <View style={styles.tabs}>
    {tabs.map(tab => {
      const selected = tab.key === active;
      return (
        <Pressable
          key={tab.key}
          onPress={() => onChange(tab.key)}
          accessibilityRole="tab"
          accessibilityState={{selected}}
          style={[styles.tab, selected && styles.tabActive]}>
          <Text style={[styles.tabText, selected && styles.tabTextActive]}>
            {tab.title}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

export const Row = ({
  name,
  value,
  mono = false,
}: {
  name: string;
  value: string;
  mono?: boolean;
}) => (
  <View style={styles.row}>
    <Text style={styles.rowName}>{name}</Text>
    <Text
      style={[styles.rowValue, mono && styles.mono]}
      selectable
      numberOfLines={2}>
      {value}
    </Text>
  </View>
);

export const ErrorBanner = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) => (
  <View style={styles.errorBanner} accessibilityRole="alert">
    <Text style={styles.errorText}>{message}</Text>
    {onRetry ? (
      <Pressable onPress={onRetry} hitSlop={8}>
        <Text style={styles.errorRetry}>Retry</Text>
      </Pressable>
    ) : null}
  </View>
);

export const EmptyState = ({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: React.ReactNode;
}) => (
  <View style={styles.empty}>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyMessage}>{message}</Text>
    {action}
  </View>
);

export const Loading = ({text = 'Loading'}: {text?: string}) => (
  <View style={styles.loading}>
    <ActivityIndicator color={COLORS.teal} />
    <Text style={styles.loadingText}>{text}</Text>
  </View>
);

export const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: COLORS.cream},
  content: {padding: SPACING.md, paddingBottom: SPACING.xl},

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
    gap: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {fontSize: 24, lineHeight: 26, color: COLORS.tealDark, fontWeight: '700'},
  headerText: {flex: 1},
  headerTitle: {fontSize: 18, fontWeight: '800', color: COLORS.ink},
  headerSubtitle: {fontSize: 12, color: COLORS.muted, marginTop: 1},

  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACING.md,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 6,
    marginBottom: 8,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  pillDot: {width: 6, height: 6, borderRadius: 3},
  pillText: {fontSize: 11, fontWeight: '800', textTransform: 'capitalize'},

  button: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCompact: {minHeight: 38, paddingHorizontal: 14, borderRadius: RADIUS.sm},
  buttonText: {fontSize: 14, fontWeight: '800'},
  buttonTextCompact: {fontSize: 12},
  disabled: {opacity: 0.45},
  pressed: {opacity: 0.7},

  field: {marginBottom: 14},
  fieldLabelRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 6},
  fieldLabel: {fontSize: 13, fontWeight: '700', color: COLORS.ink},
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    backgroundColor: COLORS.field,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.ink,
  },
  inputMultiline: {minHeight: 88, paddingTop: 12, textAlignVertical: 'top'},
  fieldHint: {fontSize: 11, lineHeight: 16, color: COLORS.muted, marginTop: 5},
  fieldError: {fontSize: 11, lineHeight: 16, color: COLORS.errorText, marginTop: 5},

  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {borderBottomColor: COLORS.teal},
  tabText: {fontSize: 12, fontWeight: '700', color: COLORS.muted},
  tabTextActive: {color: COLORS.teal},

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 7,
    gap: 12,
  },
  rowName: {fontSize: 13, color: COLORS.muted},
  rowValue: {flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.ink, textAlign: 'right'},
  mono: {fontFamily: 'monospace', fontWeight: '400', fontSize: 12},

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.errorBg,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {flex: 1, fontSize: 13, lineHeight: 18, color: COLORS.errorText},
  errorRetry: {fontSize: 13, fontWeight: '800', color: COLORS.errorText},

  empty: {alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20},
  emptyTitle: {fontSize: 16, fontWeight: '800', color: COLORS.ink, marginBottom: 6},
  emptyMessage: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.muted,
    textAlign: 'center',
    marginBottom: 16,
  },

  loading: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10},
  loadingText: {fontSize: 13, color: COLORS.muted},

  inline: {flexDirection: 'row', alignItems: 'center', gap: 8},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
  title: {fontSize: 15, fontWeight: '800', color: COLORS.ink},
  caption: {fontSize: 12, lineHeight: 17, color: COLORS.muted, marginTop: 2},
  gap: {height: 10},
  flex: {flex: 1},
});
