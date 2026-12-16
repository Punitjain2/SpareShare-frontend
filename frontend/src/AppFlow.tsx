import React, {useCallback, useEffect, useRef, useState} from 'react';
import {BackHandler, Pressable, StatusBar, StyleSheet, Text, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import {COLORS} from './theme';
import LoadingScreen from './screens/LoadingScreen';
import DashboardScreen from './screens/setup/DashboardScreen';
import TerminalScreen from './screens/setup/TerminalScreen';
import ServersScreen from './screens/hosting/ServersScreen';
import CreateServerScreen from './screens/hosting/CreateServerScreen';
import ServerDetailScreen from './screens/hosting/ServerDetailScreen';
import DevicesScreen from './screens/hosting/DevicesScreen';
import NotificationsScreen from './screens/hosting/NotificationsScreen';
import AccountScreen from './screens/hosting/AccountScreen';
import BackgroundHostingScreen from './screens/hosting/BackgroundHostingScreen';
import {localNotify, startKeepAlive} from './services/keepAlive';
import {requestNotifications} from './services/permissions';

import {DashboardSummary, getDashboardSummary} from './services/hosting.api';
import {ensureAgentRunning} from './services/agentManager';
import {
  getRegisteredDevice,
  RegisteredDevice,
  registerThisDevice,
} from './services/deviceRegistry';

/* ============================================================
   AppFlow

   Owns everything after login.

   Rules:
   - Setup runs once per account. A flag in AsyncStorage,
     keyed by userId, records that it finished. Later logins
     by the same user skip straight to the loading animation
     and then the dashboard.
   - The flag alone is never trusted. If it is set but the
     Linux environment is gone (app data cleared, reinstall,
     rootfs deleted), setup runs again as the repair path.
   - After setup completes, one loading animation plays and
     hands over to the dashboard.
   - The dashboard has no setup timeline. The terminal opens
     from the dashboard and back always returns to the
     dashboard, never to setup.
   - Once the dashboard is reached, this phone is registered
     with the backend and the device agent is started inside
     Debian. Hosting is done by that agent. The screens here
     only talk to the backend.
   - Safe area is applied here, once, for every screen.
   ============================================================ */

const setupKey = (userId?: string) =>
  `@spareshare/setup_complete:${userId ?? 'device'}`;

type Screen =
  | 'boot'
  | 'setup'
  | 'loading'
  | 'dashboard'
  | 'terminal'
  | 'servers'
  | 'createServer'
  | 'server'
  | 'devices'
  | 'notifications'
  | 'account'
  | 'background';

type Props = {
  linuxReady: boolean;
  terminalRunning: boolean;
  terminalOutput: string;
  deviceInfo?: any;
  userId?: string;
  startTerminal: () => void;
  stopTerminal: () => void;
  writeTerminal: (input: string) => Promise<void> | void;
  renderSetup: (opts: {onComplete: () => void}) => React.ReactNode;
  /* Accepted so an existing App.tsx keeps compiling. Navigation to the
     hosting screens is handled inside AppFlow. */
  onCreateServer?: () => void;
  onDeployProject?: () => void;
  onLoadGitHubRepositories?: () => Promise<unknown>;
  /* Called after the user signs out, to return to the login screen. */
  onSignedOut?: () => void;
};

/* Where the hardware back button and the header back arrow lead. */
const PARENT: Partial<Record<Screen, Screen>> = {
  terminal: 'dashboard',
  servers: 'dashboard',
  devices: 'dashboard',
  notifications: 'dashboard',
  account: 'dashboard',
  background: 'dashboard',
  createServer: 'servers',
  server: 'servers',
};

const HOSTING_SCREENS: Screen[] = [
  'dashboard',
  'servers',
  'createServer',
  'server',
  'devices',
  'notifications',
  'account',
  'background',
];

const AppFlow = ({
  linuxReady,
  terminalRunning,
  terminalOutput,
  deviceInfo,
  userId,
  startTerminal,
  stopTerminal,
  writeTerminal,
  renderSetup,
  onSignedOut,
}: Props) => {
  const [screen, setScreen] = useState<Screen>('boot');
  const [serverId, setServerId] = useState<string | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [thisDevice, setThisDevice] = useState<RegisteredDevice | null>(null);
  const [agentProblem, setAgentProblem] = useState<string | null>(null);

  /* Decide the first screen once, on mount */
  useEffect(() => {
    let mounted = true;

    const decide = async () => {
      let done = false;
      try {
        done = (await AsyncStorage.getItem(setupKey(userId))) === '1';
      } catch {
        done = false;
      }
      if (!mounted) {
        return;
      }
      if (done && linuxReady) {
        setScreen('loading');
      } else {
        setScreen('setup');
      }
    };

    decide();
    return () => {
      mounted = false;
    };
    /* linuxReady is read once at boot on purpose. MainScreen
       in App.tsx must not mount AppFlow until the hook has
       finished its first environment check. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Setup finished: persist the flag, play the loading pass */
  const completeSetup = useCallback(() => {
    AsyncStorage.setItem(setupKey(userId), '1').catch(() => {});
    setScreen('loading');
  }, [userId]);

  const inHosting = HOSTING_SCREENS.includes(screen);

  /* Register this phone and bring its agent up. Runs once per mount
     after the dashboard is first reached. */
  const bootstrapped = useRef(false);

  const bootstrapHosting = useCallback(async () => {
    try {
      const cached = await getRegisteredDevice(userId);
      if (cached) {
        setThisDevice(cached);
      }

      const device = await registerThisDevice(userId);
      setThisDevice(device);

      if (linuxReady) {
        // Notifications first (Android 13+ asks once), then ask Android
        // to keep the process alive before starting to host.
        await requestNotifications();
        await startKeepAlive();
        const status = await ensureAgentRunning(device.id);
        setAgentProblem(
          status.running
            ? null
            : 'The device agent is not running, so this phone cannot host servers.',
        );
      }
    } catch (error: any) {
      setAgentProblem(error?.message?.split('\n')[0] || 'The device agent could not be started.');
    }
  }, [userId, linuxReady]);

  useEffect(() => {
    if (inHosting && !bootstrapped.current) {
      bootstrapped.current = true;
      bootstrapHosting();
    }
  }, [inHosting, bootstrapHosting]);

  /* Live dashboard figures. Refreshed every 10 s while the dashboard is
     open and every 45 s on other screens, so new alerts can be turned
     into system notifications while the app is in the background. */
  const lastUnread = useRef<number | null>(null);

  useEffect(() => {
    if (!inHosting) {
      return;
    }

    let active = true;

    const load = async () => {
      try {
        const data = await getDashboardSummary();
        if (!active) {
          return;
        }
        setSummary(data);

        const unread = data.notifications?.unread ?? 0;
        if (lastUnread.current !== null && unread > lastUnread.current) {
          const fresh = unread - lastUnread.current;
          localNotify(
            'SpareShare',
            fresh === 1
              ? 'You have a new alert about your servers.'
              : `You have ${fresh} new alerts about your servers.`,
          );
        }
        lastUnread.current = unread;
      } catch {
        // The last good figures stay on screen.
      }
    };

    load();
    const timer = setInterval(load, screen === 'dashboard' ? 10000 : 45000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [screen, inHosting]);

  const go = useCallback((next: Screen) => setScreen(next), []);

  const openServer = useCallback((id: string) => {
    setServerId(id);
    setScreen('server');
  }, []);

  const goBack = useCallback(() => {
    setScreen(current => PARENT[current] ?? current);
  }, []);

  /* Hardware back: every sub-screen returns to its parent */
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (PARENT[screen]) {
        goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen, goBack]);

  const darkScreen =
    screen === 'terminal' || screen === 'loading' || screen === 'boot';

  return (
    <SafeAreaView
      style={[styles.safe, darkScreen ? styles.safeDark : styles.safeLight]}
      edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar
        barStyle={darkScreen ? 'light-content' : 'dark-content'}
        backgroundColor={darkScreen ? COLORS.tealDark : COLORS.cream}
      />

      {screen === 'boot' && <View style={styles.boot} />}

      {screen === 'setup' && (
        <View style={styles.page}>
          {renderSetup({onComplete: completeSetup})}
        </View>
      )}

      {screen === 'loading' && (
        <LoadingScreen onDone={() => setScreen('dashboard')} />
      )}

      {screen === 'dashboard' && (
        <View style={styles.page}>
          {agentProblem ? (
            <Pressable
              onPress={() => go('devices')}
              accessibilityRole="button"
              style={styles.notice}>
              <Text style={styles.noticeText} numberOfLines={2}>
                {agentProblem}
              </Text>
              <Text style={styles.noticeAction}>Fix</Text>
            </Pressable>
          ) : null}

          <DashboardScreen
            linuxReady={linuxReady}
            terminalRunning={terminalRunning}
            deviceInfo={deviceInfo}
            onOpenTerminal={() => go('terminal')}
            onCreateServer={() => go('createServer')}
            onDeployProject={() => go('createServer')}
            onOpenServer={openServer}
            onOpenServers={() => go('servers')}
            onOpenDevices={() => go('devices')}
            onOpenNotifications={() => go('notifications')}
            onOpenAccount={() => go('account')}
            onOpenBackground={() => go('background')}
            unreadNotifications={summary?.notifications.unread ?? 0}
            serverRegistryReady={summary !== null}
            servers={
              summary
                ? summary.servers.items.map(item => ({
                    id: item.id,
                    name: item.name,
                    runtime: item.runtime ?? undefined,
                    port: item.port ?? undefined,
                    totalRequests: item.totalRequests ?? 0,
                    health: item.health ?? undefined,
                    status:
                      item.status === 'running'
                        ? 'running'
                        : item.status === 'failed'
                          ? 'error'
                          : 'stopped',
                  }))
                : null
            }
            deploymentCount={summary ? summary.deployments.total : null}
            cloudflareConnected={(summary?.tunnels.connected ?? 0) > 0}
          />
        </View>
      )}

      {screen === 'terminal' && (
        <TerminalScreen
          terminalRunning={terminalRunning}
          terminalOutput={terminalOutput}
          linuxReady={linuxReady}
          onStart={startTerminal}
          onStop={stopTerminal}
          writeTerminal={writeTerminal}
          onBack={goBack}
        />
      )}

      {screen === 'servers' && (
        <ServersScreen
          onBack={goBack}
          onOpenServer={openServer}
          onCreateServer={() => go('createServer')}
        />
      )}

      {screen === 'createServer' && (
        <CreateServerScreen
          onBack={goBack}
          onCreated={openServer}
          thisDeviceId={thisDevice?.id}
        />
      )}

      {screen === 'server' && serverId && (
        <ServerDetailScreen
          serverId={serverId}
          onBack={goBack}
          onDeleted={() => go('servers')}
        />
      )}

      {screen === 'devices' && (
        <DevicesScreen
          onBack={goBack}
          thisDevice={thisDevice}
          linuxReady={linuxReady}
        />
      )}

      {screen === 'account' && (
        <AccountScreen
          onBack={goBack}
          onSignedOut={() => onSignedOut?.()}
          onOpenBackground={() => go('background')}
        />
      )}

      {screen === 'background' && <BackgroundHostingScreen onBack={goBack} />}

      {screen === 'notifications' && (
        <NotificationsScreen onBack={goBack} onOpenServer={openServer} />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  safeLight: {
    backgroundColor: COLORS.cream,
  },
  safeDark: {
    backgroundColor: COLORS.tealDark,
  },
  boot: {
    flex: 1,
    backgroundColor: COLORS.tealDark,
  },
  page: {
    flex: 1,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.errorBg,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.errorText,
  },
  noticeAction: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.errorText,
  },
});

export default AppFlow;
