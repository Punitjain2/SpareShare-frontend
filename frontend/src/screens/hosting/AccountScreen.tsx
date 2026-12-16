import React, {useState} from 'react';
import {RefreshControl, Switch, Text, View} from 'react-native';
import {KeyboardScrollView} from '../../components/KeyboardScroll';
import {COLORS} from '../../theme';
import {useLoader} from '../../hooks/useLoader';
import {
  getCurrentUser,
  listSessions,
  logout,
  logoutOtherSessions,
  revokeSession,
  updateNotificationPreferences,
} from '../../services/auth.api';
import {keepAliveAvailable} from '../../services/keepAlive';
import {
  Button,
  Card,
  ErrorBanner,
  formatAgo,
  Loading,
  Pill,
  Row,
  ScreenHeader,
  SectionLabel,
  styles,
} from './ui';

/* ============================================================
   AccountScreen: profile, notification channels, signed-in
   sessions and sign out.
   ============================================================ */

type Props = {
  onBack: () => void;
  onSignedOut: () => void;
  onOpenBackground?: () => void;
};

const AccountScreen = ({onBack, onSignedOut, onOpenBackground}: Props) => {
  const account = useLoader(
    async () => ({user: await getCurrentUser(), sessions: await listSessions()}),
    [],
  );

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (name: string, work: () => Promise<unknown>) => {
    setBusy(name);
    setError(null);
    try {
      await work();
      await account.reload();
    } catch (err: any) {
      setError(err?.message || 'That did not work.');
    } finally {
      setBusy(null);
    }
  };

  // The confirmation is shown on the screen itself, not in a system
  // dialog, so it works the same on every phone.
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  const signOut = async () => {
    setBusy('logout');
    setError(null);
    try {
      await logout();
    } catch {
      // logout already clears the local tokens when the server fails.
    }
    setBusy(null);
    setConfirmingSignOut(false);
    onSignedOut();
  };

  const user = account.data?.user;
  const sessions = account.data?.sessions ?? [];
  const preferences = user?.notificationPreferences ?? {email: true, push: true};

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Account" onBack={onBack} />

      {account.loading && !account.data ? (
        <Loading text="Loading account" />
      ) : (
        <KeyboardScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={account.refreshing}
              onRefresh={account.reload}
              tintColor={COLORS.teal}
            />
          }>
          {account.error ? (
            <ErrorBanner message={account.error} onRetry={account.reload} />
          ) : null}
          {error ? <ErrorBanner message={error} /> : null}

          {user ? (
            <Card>
              <Text style={styles.title}>{user.name}</Text>
              <Text style={styles.caption}>{user.email}</Text>
              {user.roleType ? <Row name="Role" value={user.roleType} /> : null}
            </Card>
          ) : null}

          <SectionLabel>Notifications</SectionLabel>
          <Card>
            <View style={styles.between}>
              <View style={styles.flex}>
                <Text style={styles.title}>Email</Text>
                <Text style={styles.caption}>
                  Outages, failed deployments and failovers.
                </Text>
              </View>
              <Switch
                value={preferences.email}
                disabled={busy !== null || !user}
                onValueChange={email =>
                  act('email', () => updateNotificationPreferences({email}))
                }
                trackColor={{true: COLORS.teal, false: COLORS.line}}
              />
            </View>
            <View style={styles.gap} />
            <View style={styles.between}>
              <View style={styles.flex}>
                <Text style={styles.title}>Push</Text>
                <Text style={styles.caption}>
                  Sent when the server has push messaging set up.
                </Text>
              </View>
              <Switch
                value={preferences.push}
                disabled={busy !== null || !user}
                onValueChange={push =>
                  act('push', () => updateNotificationPreferences({push}))
                }
                trackColor={{true: COLORS.teal, false: COLORS.line}}
              />
            </View>
          </Card>

          <SectionLabel>This phone</SectionLabel>
          <Card>
            <Row
              name="Background hosting"
              value={keepAliveAvailable() ? 'Available' : 'Not installed'}
            />
            {!keepAliveAvailable() ? (
              <Text style={styles.caption}>
                Without the keep-alive module Android can close the app, and
                servers on this phone stop being supervised until you open it
                again.
              </Text>
            ) : null}
            {onOpenBackground ? (
              <Button
                title="Keep hosting in the background"
                kind="secondary"
                compact
                onPress={onOpenBackground}
              />
            ) : null}
          </Card>

          <View style={styles.between}>
            <SectionLabel>Signed-in sessions</SectionLabel>
            {sessions.length > 1 ? (
              <Button
                title="Sign out others"
                kind="secondary"
                compact
                loading={busy === 'others'}
                disabled={busy !== null}
                onPress={() => act('others', logoutOtherSessions)}
              />
            ) : null}
          </View>

          {sessions.map(session => (
            <Card key={session.sessionId}>
              <View style={styles.between}>
                <View style={styles.flex}>
                  <Text style={styles.title} numberOfLines={1}>
                    {session.userAgent || 'Unknown device'}
                  </Text>
                  <Text style={styles.caption}>
                    {session.ipAddress ?? ''}  ·  active{' '}
                    {formatAgo(session.lastActiveAt)}
                  </Text>
                </View>
                {session.isCurrent ? (
                  <Pill status="online" text="this session" />
                ) : (
                  <Button
                    title="Revoke"
                    kind="danger"
                    compact
                    loading={busy === session.sessionId}
                    disabled={busy !== null}
                    onPress={() =>
                      act(session.sessionId, () => revokeSession(session.sessionId))
                    }
                  />
                )}
              </View>
            </Card>
          ))}

          <View style={styles.gap} />
          {confirmingSignOut ? (
            <Card>
              <Text style={styles.title}>Sign out?</Text>
              <Text style={styles.caption}>
                Servers on this phone keep running. You need to sign in again
                to manage them.
              </Text>
              <View style={styles.gap} />
              <Button
                title="Yes, sign out"
                kind="danger"
                loading={busy === 'logout'}
                onPress={signOut}
              />
              <View style={styles.gap} />
              <Button
                title="Cancel"
                kind="secondary"
                disabled={busy === 'logout'}
                onPress={() => setConfirmingSignOut(false)}
              />
            </Card>
          ) : (
            <Button
              title="Sign out"
              kind="danger"
              onPress={() => setConfirmingSignOut(true)}
            />
          )}
          <View style={styles.gap} />
        </KeyboardScrollView>
      )}
    </View>
  );
};

export default AccountScreen;
