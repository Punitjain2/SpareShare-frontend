import React, {useCallback, useState} from 'react';
import {RefreshControl, Text, View} from 'react-native';
import {KeyboardScrollView} from '../../components/KeyboardScroll';
import {DownloadProgress} from '../../components/ProgressBar';
import InfoTip from '../../components/InfoTip';
import CoachMarks from '../../components/CoachMarks';
import {TUTORIALS} from '../../storage/flags';
import {COLORS} from '../../theme';
import {useLoader} from '../../hooks/useLoader';
import {
  AgentStatus,
  ensureAgentRunning,
  getAgentStatus,
  readAgentLog,
} from '../../services/agentManager';
import {RegisteredDevice} from '../../services/deviceRegistry';
import {Device, listDevices, removeDevice, renameDevice} from '../../services/hosting.api';
import {
  Button,
  Card,
  confirm,
  EmptyState,
  ErrorBanner,
  Field,
  formatAgo,
  formatBytes,
  Loading,
  Pill,
  Row,
  ScreenHeader,
  SectionLabel,
  styles,
} from './ui';

/* ============================================================
   DevicesScreen

   Every registered device with its last reported readings, plus
   control of the agent that runs on this phone.
   ============================================================ */

type Props = {
  onBack: () => void;
  thisDevice: RegisteredDevice | null;
  linuxReady: boolean;
};

const megabytes = (value?: number) =>
  typeof value === 'number' ? formatBytes(value * 1024 * 1024) : 'Not available';

const DevicesScreen = ({onBack, thisDevice, linuxReady}: Props) => {
  const devices = useLoader(listDevices, [], 8000);

  const loadAgent = useCallback(
    async (): Promise<AgentStatus | null> => (linuxReady ? getAgentStatus() : null),
    [linuxReady],
  );
  const agent = useLoader(loadAgent, [linuxReady], 10000);

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agentLog, setAgentLog] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{id: string; name: string} | null>(null);

  const act = async (name: string, work: () => Promise<unknown>) => {
    setBusy(name);
    setError(null);
    try {
      await work();
      await Promise.all([devices.reload(), agent.reload()]);
    } catch (err: any) {
      setError(err?.message || 'That did not work.');
    } finally {
      setBusy(null);
    }
  };

  const renderDevice = (device: Device) => {
    const isThis = device.id === thisDevice?.id;
    const metrics = device.metrics ?? {};

    return (
      <Card key={device.id}>
        <View style={styles.between}>
          <View style={styles.flex}>
            <Text style={styles.title}>
              {device.name}
              {isThis ? '  (this phone)' : ''}
            </Text>
            <Text style={styles.caption}>
              {device.deviceId}  ·  {device.serverCount ?? 0} server(s)  ·  seen {formatAgo(device.lastSeenAt)}
            </Text>
          </View>
          <Pill status={device.status} />
        </View>

        {device.status === 'online' ? (
          <View style={{marginTop: 8}}>
            <Row
              name="CPU"
              value={typeof metrics.cpuPercent === 'number' ? `${metrics.cpuPercent.toFixed(0)}%` : 'Not available'}
            />
            <Row name="Memory" value={`${megabytes(metrics.memoryUsedMb)} of ${megabytes(metrics.memoryTotalMb)}`} />
            <Row name="Storage" value={`${megabytes(metrics.diskUsedMb)} of ${megabytes(metrics.diskTotalMb)}`} />
            {typeof metrics.batteryPercent === 'number' ? (
              <Row name="Battery" value={`${metrics.batteryPercent}%`} />
            ) : null}
            <Row name="Agent" value={device.agentVersion ?? 'Not available'} />
          </View>
        ) : null}

        {renaming?.id === device.id ? (
          <View style={{marginTop: 12}}>
            <Field
              label="Device name"
              value={renaming.name}
              onChangeText={name => setRenaming({id: device.id, name})}
              maxLength={100}
              autoCapitalize="words"
            />
            <View style={styles.inline}>
              <Button
                title="Save"
                compact
                loading={busy === `rename:${device.id}`}
                disabled={busy !== null || renaming.name.trim().length < 1}
                onPress={() =>
                  act(`rename:${device.id}`, async () => {
                    await renameDevice(device.id, renaming.name.trim());
                    setRenaming(null);
                  })
                }
              />
              <Button title="Cancel" kind="secondary" compact onPress={() => setRenaming(null)} />
            </View>
          </View>
        ) : (
          <View style={[styles.inline, {marginTop: 12}]}>
            <Button
              title="Rename"
              kind="secondary"
              compact
              disabled={busy !== null}
              onPress={() => setRenaming({id: device.id, name: device.name})}
            />
            {!isThis ? (
              <Button
                title="Remove"
                kind="danger"
                compact
                loading={busy === `remove:${device.id}`}
                disabled={busy !== null}
                onPress={() =>
                  confirm(
                    `Remove ${device.name}?`,
                    'Its agent is signed out and it is detached from every server.',
                    'Remove',
                    () => act(`remove:${device.id}`, () => removeDevice(device.id)),
                    true,
                  )
                }
              />
            ) : null}
          </View>
        )}
      </Card>
    );
  };

  const status = agent.data;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Devices" onBack={onBack} />

      <KeyboardScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={devices.refreshing}
            onRefresh={() => {
              devices.reload();
              agent.reload();
            }}
            tintColor={COLORS.teal}
          />
        }>
        {error ? <ErrorBanner message={error} /> : null}

        <CoachMarks
          flag={TUTORIALS.devices}
          steps={[
            {
              icon: '▣',
              title: 'Your devices',
              text: 'Every phone signed into your account appears here with its online state, servers, memory and storage.',
            },
            {
              icon: '⚙',
              title: 'The agent',
              text: 'The agent is the worker inside the phone\'s Linux. It must show Running for the phone to host anything. Tap Install and start if it does not.',
            },
            {
              icon: '∞',
              title: 'Keep it alive',
              text: 'Phones stop background apps. Open Account, then "Keep hosting in the background", and allow the settings there.',
            },
          ]}
        />

        <SectionLabel>Agent on this phone</SectionLabel>
        <Card>
          {!linuxReady ? (
            <Text style={styles.caption}>
              The Linux environment is not ready. Finish setup before starting the agent.
            </Text>
          ) : !thisDevice ? (
            <Text style={styles.caption}>This phone is not registered yet.</Text>
          ) : (
            <>
              <View style={styles.between}>
                <View style={styles.flex}>
                  <View style={styles.inline}>
                    <Text style={styles.title}>SpareShare agent</Text>
                    <InfoTip
                      title="The device agent"
                      body="A small program that runs inside the phone's Linux. It asks the SpareShare backend for work every 10 seconds, downloads and builds your code, starts the app, opens the public link, restarts the app if it crashes and sends logs. Without it this phone cannot host."
                      steps={[
                        'Install and start downloads it from the backend (about 1 MB) and starts it.',
                        'Running means the phone shows as Online and can take deployments.',
                        'Reconnect issues a new token and reinstalls it. Use it when the phone shows Offline while the app is open.',
                      ]}
                    />
                  </View>
                  <Text style={styles.caption}>
                    {status?.running
                      ? `Running, version ${status.version ?? 'unknown'}. It deploys and supervises your servers.`
                      : status?.installed
                        ? 'Installed but not running. Servers on this phone are not supervised.'
                        : 'Not installed.'}
                  </Text>
                </View>
                <Pill status={status?.running ? 'running' : 'stopped'} />
              </View>

              {agent.error ? <Text style={[styles.caption, {color: COLORS.errorText}]}>{agent.error}</Text> : null}

              {busy === 'agent' || busy === 'reprovision' ? <DownloadProgress /> : null}

              <View style={[styles.inline, {marginTop: 12, flexWrap: 'wrap'}]}>
                {!status?.running ? (
                  <Button
                    title={status?.installed ? 'Start agent' : 'Install and start'}
                    compact
                    loading={busy === 'agent'}
                    disabled={busy !== null}
                    onPress={() => act('agent', () => ensureAgentRunning(thisDevice.id))}
                  />
                ) : null}
                <Button
                  title="Reconnect"
                  kind="secondary"
                  compact
                  loading={busy === 'reprovision'}
                  disabled={busy !== null}
                  onPress={() =>
                    confirm(
                      'Reconnect the agent?',
                      'A new agent token is issued and the agent is reinstalled. Use this when the device shows offline while the app is open.',
                      'Reconnect',
                      () => act('reprovision', () => ensureAgentRunning(thisDevice.id, {forceReprovision: true})),
                    )
                  }
                />
                <Button
                  title={agentLog === null ? 'Show log' : 'Hide log'}
                  kind="secondary"
                  compact
                  disabled={busy !== null}
                  onPress={() =>
                    agentLog === null
                      ? act('log', async () => setAgentLog((await readAgentLog(60)) || 'The log is empty.'))
                      : setAgentLog(null)
                  }
                />
              </View>

              {agentLog !== null ? (
                <Text style={[styles.caption, styles.mono, {marginTop: 12}]} selectable>
                  {agentLog}
                </Text>
              ) : null}
            </>
          )}
        </Card>

        <SectionLabel>All devices</SectionLabel>
        {devices.loading && !devices.data ? (
          <Loading text="Loading devices" />
        ) : devices.error && !devices.data ? (
          <ErrorBanner message={devices.error} onRetry={devices.reload} />
        ) : (devices.data ?? []).length === 0 ? (
          <EmptyState title="No devices" message="Devices appear here after they are registered." />
        ) : (
          (devices.data ?? []).map(renderDevice)
        )}
      </KeyboardScrollView>
    </View>
  );
};

export default DevicesScreen;
