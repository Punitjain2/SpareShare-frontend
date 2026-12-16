import React, {useState} from 'react';
import {Linking, RefreshControl, ScrollView, Share, Text, View} from 'react-native';
import {COLORS} from '../../theme';
import InfoTip from '../../components/InfoTip';
import {useLoader} from '../../hooks/useLoader';
import {
  deleteServer,
  getServerOverview,
  sendServerAction,
  ServerOverview,
  setMonitoring,
  startDeployment,
} from '../../services/hosting.api';
import {
  Button,
  Card,
  confirm,
  ErrorBanner,
  formatAgo,
  formatBytes,
  formatDuration,
  label,
  Loading,
  Pill,
  Row,
  ScreenHeader,
  SectionLabel,
  Tabs,
  styles,
} from './ui';
import {BackupsTab, DevicesTab, EnvironmentTab, HistoryTab, LogsTab} from './serverTabs';

/* ============================================================
   ServerDetailScreen

   Everything about one server. The overview polls the backend, so
   status, deployment progress and metrics are the stored values,
   refreshed every few seconds.
   ============================================================ */

type Props = {
  serverId: string;
  onBack: () => void;
  onDeleted: () => void;
};

type TabKey = 'overview' | 'logs' | 'env' | 'devices' | 'backups' | 'history';

const TABS: {key: TabKey; title: string}[] = [
  {key: 'overview', title: 'Overview'},
  {key: 'logs', title: 'Logs'},
  {key: 'env', title: 'Env'},
  {key: 'devices', title: 'Devices'},
  {key: 'backups', title: 'Backups'},
  {key: 'history', title: 'History'},
];

const STEP_TITLES: Record<string, string> = {
  queued: 'Waiting for the device',
  cloning: 'Fetching source',
  detecting: 'Detecting language and framework',
  installing_runtime: 'Preparing runtime',
  installing_dependencies: 'Installing dependencies',
  building: 'Building',
  starting: 'Starting and health check',
};

const Overview = ({
  data,
  reload,
  refreshing,
  onDeleted,
}: {
  data: ServerOverview;
  reload: () => Promise<void>;
  refreshing: boolean;
  onDeleted: () => void;
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {server, runtime, metrics, latestDeployment} = data;
  const activeDevice = data.devices.find(device => device.isActiveDevice) ?? null;
  const deploying = Boolean(latestDeployment?.isActive);
  const deployed = Boolean(server.currentDeploymentId);
  const hasRepository = Boolean(server.repository?.repositoryUrl);

  const act = async (name: string, work: () => Promise<string | void>) => {
    setBusy(name);
    setError(null);
    setNotice(null);
    try {
      const message = await work();
      if (message) {
        setNotice(message);
      }
      await reload();
    } catch (err: any) {
      setError(err?.message || 'That did not work.');
    } finally {
      setBusy(null);
    }
  };

  const runAction = (action: 'start' | 'stop' | 'restart') =>
    act(action, async () => {
      const result = await sendServerAction(server._id, action);
      return result.deviceOnline
        ? undefined
        : 'The device is offline. It will apply this when it reconnects.';
    });

  const remove = () =>
    confirm(
      `Delete ${server.name}?`,
      'The app is stopped and removed from every device, and its permanent URL stops working. Backups are kept on the server.',
      'Delete',
      () =>
        act('delete', async () => {
          await deleteServer(server._id);
          onDeleted();
        }),
      true,
    );

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={COLORS.teal} />
      }>
      {error ? <ErrorBanner message={error} /> : null}
      {notice ? (
        <Card>
          <Text style={styles.caption}>{notice}</Text>
        </Card>
      ) : null}

      <Card>
        <View style={styles.between}>
          <Pill status={server.status} />
          <Text style={styles.caption}>
            {activeDevice ? `on ${activeDevice.name}` : 'No device assigned'}
          </Text>
        </View>

        <View style={styles.gap} />
        <View style={styles.inline}>
          <Text style={styles.caption}>Permanent URL</Text>
          <InfoTip
            size={16}
            title="Permanent URL"
            body="The address you share. It never changes, even when the phone's temporary tunnel link does. SpareShare forwards visitors from this link to the phone, and repairs the forwarding when the tunnel breaks."
            steps={[
              'Open: loads your app in the browser, only while the server is Running.',
              'Share: sends the link to anyone. It works from any network.',
              'If it does not open, check Health below: the tunnel must be connected and the phone online.',
            ]}
          />
        </View>
        <Text style={[styles.title, styles.mono, {fontSize: 13, marginTop: 4}]} selectable>
          {data.permanentUrl}
        </Text>

        <View style={[styles.inline, {marginTop: 12}]}>
          <Button
            title="Open"
            kind="secondary"
            compact
            disabled={server.status !== 'running'}
            onPress={() => Linking.openURL(data.permanentUrl).catch(() => {})}
          />
          <Button
            title="Share"
            kind="secondary"
            compact
            onPress={() => Share.share({message: data.permanentUrl}).catch(() => {})}
          />
        </View>
      </Card>

      <Card>
        <View style={styles.inline}>
          {server.desiredState === 'running' ? (
            <>
              <Button
                title="Restart"
                kind="secondary"
                style={styles.flex}
                loading={busy === 'restart'}
                disabled={!deployed || deploying || busy !== null}
                onPress={() => runAction('restart')}
              />
              <Button
                title="Stop"
                kind="danger"
                style={styles.flex}
                loading={busy === 'stop'}
                disabled={!deployed || deploying || busy !== null}
                onPress={() =>
                  confirm('Stop this server?', 'Its URL returns an error until you start it again.', 'Stop', () =>
                    runAction('stop'),
                  )
                }
              />
            </>
          ) : (
            <Button
              title="Start"
              style={styles.flex}
              loading={busy === 'start'}
              disabled={!deployed || deploying || busy !== null}
              onPress={() => runAction('start')}
            />
          )}
        </View>
        <View style={styles.gap} />
        <Button
          title={deploying ? 'Deployment in progress' : deployed ? 'Deploy latest commit' : 'Deploy'}
          loading={busy === 'deploy'}
          disabled={deploying || busy !== null || !hasRepository || !activeDevice}
          onPress={() => act('deploy', async () => void (await startDeployment(server._id)))}
        />
        {!hasRepository ? (
          <Text style={styles.caption}>This server has no repository to deploy from.</Text>
        ) : !activeDevice ? (
          <Text style={styles.caption}>Assign a device on the Devices tab before deploying.</Text>
        ) : activeDevice.status !== 'online' ? (
          <Text style={styles.caption}>
            {activeDevice.name} is offline. Open SpareShare on it so its agent can connect.
          </Text>
        ) : null}
      </Card>

      {latestDeployment ? (
        <>
          <SectionLabel>Latest deployment</SectionLabel>
          <Card>
            <View style={styles.between}>
              <Pill status={latestDeployment.status} />
              <Text style={styles.caption}>
                {label(latestDeployment.trigger)}  ·  {formatAgo(latestDeployment.createdAt)}
              </Text>
            </View>

            {latestDeployment.source.commitSha ? (
              <Row name="Commit" value={latestDeployment.source.commitSha.slice(0, 12)} mono />
            ) : null}
            {latestDeployment.detection?.framework ? (
              <Row
                name="Detected"
                value={`${latestDeployment.detection.framework} (${latestDeployment.detection.packageManager ?? 'no package manager'})`}
              />
            ) : null}

            {latestDeployment.isActive || latestDeployment.status === 'failed'
              ? latestDeployment.steps.map(step => (
                  <View key={step.name} style={[styles.between, {paddingVertical: 5}]}>
                    <Text style={[styles.caption, styles.flex]}>
                      {STEP_TITLES[step.name] ?? label(step.name)}
                    </Text>
                    <Pill
                      status={step.status === 'running' ? 'starting' : step.status}
                      text={step.status === 'running' ? 'in progress' : step.status}
                    />
                  </View>
                ))
              : null}

            {latestDeployment.error ? (
              <Text style={[styles.caption, {color: COLORS.errorText}]} selectable>
                {latestDeployment.error}
              </Text>
            ) : null}
          </Card>
        </>
      ) : null}

      <SectionLabel>Health</SectionLabel>
      <Card>
        <Row name="Application" value={label(runtime.applicationStatus)} />
        <Row name="Tunnel" value={label(runtime.tunnelStatus)} />
        <Row name="Last heartbeat" value={formatAgo(runtime.lastHeartbeatAt)} />
        {runtime.consecutiveFailures > 0 ? (
          <Row
            name="Failed checks"
            value={`${runtime.consecutiveFailures} (${label(runtime.lastFailureType)})`}
          />
        ) : null}
        {runtime.recoveryStatus !== 'idle' ? (
          <Row name="Recovery" value={label(runtime.recoveryStatus)} />
        ) : null}
        {runtime.lastError ? (
          <Text style={[styles.caption, {color: COLORS.errorText}]} selectable>
            {runtime.lastError}
          </Text>
        ) : null}
      </Card>

      {metrics ? (
        <>
          <SectionLabel>Usage</SectionLabel>
          <Card>
            <Row
              name="CPU"
              value={
                typeof metrics.cpu?.usagePercent === 'number'
                  ? `${metrics.cpu.usagePercent.toFixed(1)}%`
                  : 'Not available'
              }
            />
            <Row
              name="Memory"
              value={
                typeof metrics.memory?.usageMb === 'number'
                  ? formatBytes(metrics.memory.usageMb * 1024 * 1024)
                  : 'Not available'
              }
            />
            <Row name="Uptime" value={formatDuration(metrics.uptimeSeconds)} />
            <Row name="Requests" value={String(metrics.traffic.totalRequests)} />
            <Row name="Failed requests" value={String(metrics.traffic.failedRequests)} />
            <Row
              name="Average response"
              value={
                metrics.traffic.totalRequests > 0
                  ? `${metrics.traffic.averageResponseTimeMs} ms`
                  : 'Not available'
              }
            />
            <Row name="Data out" value={formatBytes(metrics.traffic.bytesOut)} />
          </Card>
        </>
      ) : null}

      <SectionLabel>Settings</SectionLabel>
      <Card>
        <View style={styles.between}>
          <View style={styles.flex}>
            <Text style={styles.title}>Monitoring and self-healing</Text>
            <Text style={styles.caption}>
              {server.monitoringEnabled
                ? 'Health checks run and failures are repaired automatically.'
                : 'Off. Failures are not detected and failover will not run.'}
            </Text>
          </View>
          <Button
            title={server.monitoringEnabled ? 'Turn off' : 'Turn on'}
            kind="secondary"
            compact
            loading={busy === 'monitoring'}
            disabled={busy !== null}
            onPress={() =>
              act('monitoring', async () => void (await setMonitoring(server._id, !server.monitoringEnabled)))
            }
          />
        </View>
      </Card>

      <Button
        title="Delete server"
        kind="danger"
        loading={busy === 'delete'}
        disabled={busy !== null}
        onPress={remove}
      />
    </ScrollView>
  );
};

const ServerDetailScreen = ({serverId, onBack, onDeleted}: Props) => {
  const [tab, setTab] = useState<TabKey>('overview');

  const {data, error, loading, refreshing, reload} = useLoader(
    () => getServerOverview(serverId),
    [serverId],
    4000,
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={data?.server.name ?? 'Server'}
        subtitle={
          data?.server.runtime?.framework
            ? `${data.server.runtime.framework}  ·  ${data.server.repository?.branch ?? ''}`
            : data?.server.repository?.fullName
        }
        onBack={onBack}
      />
      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {loading && !data ? (
        <Loading text="Loading server" />
      ) : !data ? (
        <View style={styles.content}>
          <ErrorBanner message={error ?? 'Server not found.'} onRetry={reload} />
        </View>
      ) : tab === 'overview' ? (
        <Overview data={data} reload={reload} refreshing={refreshing} onDeleted={onDeleted} />
      ) : tab === 'logs' ? (
        <LogsTab serverId={serverId} />
      ) : tab === 'env' ? (
        <EnvironmentTab serverId={serverId} />
      ) : tab === 'devices' ? (
        <DevicesTab overview={data} reloadOverview={reload} />
      ) : tab === 'backups' ? (
        <BackupsTab serverId={serverId} canBackUp={data.server.status === 'running'} />
      ) : (
        <HistoryTab serverId={serverId} />
      )}
    </View>
  );
};

export default ServerDetailScreen;
