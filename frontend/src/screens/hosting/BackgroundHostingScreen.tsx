import React, {useCallback, useEffect, useState} from 'react';
import {AppState, Pressable, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../../theme';
import {KeyboardScrollView} from '../../components/KeyboardScroll';
import InfoTip from '../../components/InfoTip';
import {
  loadPermissionPool,
  PermissionItem,
  PermissionState,
} from '../../services/permissions';
import {setFlag, TUTORIALS} from '../../storage/flags';
import {Button, Card, ScreenHeader, SectionLabel} from './ui';

/* ============================================================
   Keep hosting in the background

   One checklist with everything the phone needs so servers keep
   running after the app is closed. Each row shows its state and
   has one button that asks for the permission or opens the right
   settings page. The list refreshes when the user comes back
   from settings.
   ============================================================ */

type Props = {onBack: () => void};

const stateLabel = (state: PermissionState) =>
  state === 'granted'
    ? 'OK'
    : state === 'denied'
      ? 'Needed'
      : state === 'unavailable'
        ? 'Not in this build'
        : 'Check by hand';

const stateColor = (state: PermissionState) =>
  state === 'granted'
    ? '#2E8B57'
    : state === 'denied'
      ? COLORS.error
      : COLORS.muted;

const BackgroundHostingScreen = ({onBack}: Props) => {
  const [items, setItems] = useState<PermissionItem[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setItems(await loadPermissionPool());
  }, []);

  useEffect(() => {
    reload();
    setFlag(TUTORIALS.backgroundAsked, true);
    // Refresh when the user returns from the settings app.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        reload();
      }
    });
    return () => sub.remove();
  }, [reload]);

  const press = async (item: PermissionItem) => {
    setBusy(item.key);
    try {
      await item.request();
    } finally {
      setBusy(null);
      reload();
    }
  };

  const ready = items.filter(item => item.state === 'granted').length;
  const total = items.filter(item => item.state !== 'unavailable').length;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Background hosting"
        subtitle={total ? `${ready} of ${total} ready` : undefined}
        onBack={onBack}
      />

      <KeyboardScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.introRow}>
            <Text style={styles.introTitle}>Why this matters</Text>
            <InfoTip
              title="Background hosting"
              body="Android stops apps that are not on screen to save battery. For a server that is the worst thing that can happen: visitors get nothing. These settings tell the phone that SpareShare may stay awake."
              steps={[
                'Allow notifications, so the phone shows the hosting notice and alerts.',
                'Turn battery optimisation off for SpareShare.',
                'On phones with Autostart or background limits, allow SpareShare by hand.',
                'Keep the phone on charge and on Wi-Fi.',
              ]}
            />
          </View>
          <Text style={styles.introText}>
            Go through each row once. Green rows are done. Rows marked "Check by
            hand" open the phone settings, where only you can change them.
          </Text>
        </Card>

        <SectionLabel>Checklist</SectionLabel>
        {items.map(item => (
          <Card key={item.key}>
            <View style={styles.rowTop}>
              <View style={styles.flex}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.caption}>{item.why}</Text>
              </View>
              <View
                style={[
                  styles.pill,
                  {backgroundColor: stateColor(item.state) + '22'},
                ]}>
                <Text style={[styles.pillText, {color: stateColor(item.state)}]}>
                  {stateLabel(item.state)}
                </Text>
              </View>
            </View>

            {item.manualSteps ? (
              <View style={styles.steps}>
                {item.manualSteps.map((step, index) => (
                  <Text key={index} style={styles.step}>
                    {index + 1}. {step}
                  </Text>
                ))}
              </View>
            ) : null}

            {item.state !== 'granted' && item.state !== 'unavailable' ? (
              <Button
                title={item.action}
                onPress={() => press(item)}
                loading={busy === item.key}
                compact
              />
            ) : null}

            {item.key === 'keepAlive' && item.state === 'unavailable' ? (
              <Text style={styles.note}>
                This build of the app does not include the hosting service, so
                servers run only while the app is open. The service is in
                android-native/ and needs to be compiled into the Android app.
              </Text>
            ) : null}
          </Card>
        ))}

        <SectionLabel>Also</SectionLabel>
        <Card>
          <Text style={styles.title}>Keep the phone on charge</Text>
          <Text style={styles.caption}>
            A hosting phone should stay plugged in and on Wi-Fi. Turn off
            "Adaptive battery" or "Sleeping apps" if your phone has them.
          </Text>
        </Card>

        <Pressable
          onPress={reload}
          accessibilityRole="button"
          style={({pressed}) => [styles.refresh, pressed && styles.pressed]}>
          <Text style={styles.refreshText}>Check again</Text>
        </Pressable>
      </KeyboardScrollView>
    </View>
  );
};

export default BackgroundHostingScreen;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: COLORS.white},
  content: {padding: 16, paddingBottom: 40},
  flex: {flex: 1},
  introRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 6},
  introTitle: {fontSize: 16, fontWeight: '800', color: COLORS.ink},
  introText: {fontSize: 14, lineHeight: 20, color: COLORS.muted},
  rowTop: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10},
  title: {fontSize: 15, fontWeight: '800', color: COLORS.ink, marginBottom: 3},
  caption: {fontSize: 13, lineHeight: 18, color: COLORS.muted, paddingRight: 8},
  pill: {paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, marginLeft: 8},
  pillText: {fontSize: 11, fontWeight: '800'},
  steps: {marginBottom: 10},
  step: {fontSize: 13, lineHeight: 19, color: COLORS.ink, marginBottom: 2},
  note: {fontSize: 12.5, lineHeight: 18, color: COLORS.muted, marginTop: 6},
  refresh: {alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 18},
  refreshText: {fontSize: 14, fontWeight: '700', color: COLORS.teal},
  pressed: {opacity: 0.7},
});
