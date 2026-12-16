import React, {useCallback, useEffect, useRef, useState} from 'react';
import {FlatList, Pressable, Switch, Text, View} from 'react-native';
import {KeyboardScrollView} from '../../components/KeyboardScroll';
import {COLORS} from '../../theme';
import {useLoader} from '../../hooks/useLoader';
import {
  assignDevice,
  Backup,
  cancelDeployment,
  createBackup,
  deleteBackup,
  deleteEnvironmentVariable,
  Deployment,
  EnvTarget,
  getEnvironment,
  getFailover,
  getLogs,
  listBackups,
  listDeployments,
  listDevices,
  LogLine,
  LogStream,
  restoreBackup,
  rollbackDeployment,
  saveEnvironment,
  ServerOverview,
  setFailoverEnabled,
  syncEnvironment,
  triggerFailover,
  unassignDevice,
  updateBackupSettings,
} from '../../services/hosting.api';
import {
  Button,
  Card,
  confirm,
  EmptyState,
  ErrorBanner,
  Field,
  formatAgo,
  formatBytes,
  label,
  Loading,
  Pill,
  Row,
  SectionLabel,
  Tabs,
  styles,
} from './ui';

/* Runs one action at a time for a tab and surfaces its error. */
const useAction = (after?: () => Promise<void> | void) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (name: string, work: () => Promise<unknown>) => {
      setBusy(name);
      setError(null);
      try {
        await work();
        await after?.();
      } catch (err: any) {
        setError(err?.message || 'That did not work.');
      } finally {
        setBusy(null);
      }
    },
    [after],
  );

  return {busy, error, run, setError};
};

/* ============================================================
   LOGS
   ============================================================ */

const LOG_FILTERS: {key: 'all' | LogStream; title: string}[] = [
  {key: 'all', title: 'All'},
  {key: 'app', title: 'App'},
  {key: 'build', title: 'Build'},
  {key: 'tunnel', title: 'Tunnel'},
  {key: 'agent', title: 'Agent'},
];

const MAX_LINES = 1500;

const LEVEL_COLOR = {
  info: '#D6E6E8',
  warn: '#F5D58A',
  error: '#F2A696',
};

export const LogsTab = ({serverId}: {serverId: string}) => {
  const [filter, setFilter] = useState<'all' | LogStream>('all');
  const [lines, setLines] = useState<LogLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [following, setFollowing] = useState(true);
  const [loadingEarlier, setLoadingEarlier] = useState(false);

  const cursor = useRef<string | null>(null);
  const earliest = useRef<string | null>(null);
  const list = useRef<FlatList<LogLine>>(null);
  const alive = useRef(true);

  const stream = filter === 'all' ? undefined : filter;

  useEffect(() => {
    alive.current = true;
    let stopped = false;
    cursor.current = null;
    earliest.current = null;
    setLines([]);
    setLoading(true);

    /* First call fetches the most recent lines. Later calls only ask
       for lines after the last one received. */
    const poll = async () => {
      try {
        const result = await getLogs(serverId, {
          stream,
          limit: 300,
          ...(cursor.current ? {after: cursor.current} : {}),
        });
        if (stopped) {
          return;
        }
        if (result.logs.length > 0) {
          if (!cursor.current) {
            earliest.current = result.previousCursor;
          }
          cursor.current = result.nextCursor;
          setLines(current => [...current, ...result.logs].slice(-MAX_LINES));
        }
        setError(null);
      } catch (err: any) {
        if (!stopped) {
          setError(err?.message || 'Logs could not be loaded.');
        }
      } finally {
        if (!stopped) {
          setLoading(false);
        }
      }
    };

    poll();
    const timer = setInterval(poll, 3000);

    return () => {
      stopped = true;
      alive.current = false;
      clearInterval(timer);
    };
  }, [serverId, stream]);

  const loadEarlier = async () => {
    if (!earliest.current || loadingEarlier) {
      return;
    }
    setLoadingEarlier(true);
    try {
      const result = await getLogs(serverId, {stream, limit: 300, before: earliest.current});
      if (alive.current) {
        earliest.current = result.logs.length > 0 ? result.previousCursor : null;
        setFollowing(false);
        setLines(current => [...result.logs, ...current]);
      }
    } catch (err: any) {
      if (alive.current) {
        setError(err?.message || 'Earlier logs could not be loaded.');
      }
    } finally {
      if (alive.current) {
        setLoadingEarlier(false);
      }
    }
  };

  return (
    <View style={styles.flex}>
      <Tabs tabs={LOG_FILTERS} active={filter} onChange={setFilter} />
      {error ? (
        <View style={{padding: 12, paddingBottom: 0}}>
          <ErrorBanner message={error} />
        </View>
      ) : null}

      {loading ? (
        <Loading text="Loading logs" />
      ) : lines.length === 0 ? (
        <EmptyState
          title="No logs yet"
          message="Output from builds, the application and the tunnel appears here a few seconds after it is written."
        />
      ) : (
        <FlatList
          ref={list}
          data={lines}
          keyExtractor={item => item.id}
          style={{backgroundColor: COLORS.shadowDark}}
          contentContainerStyle={{padding: 12}}
          onContentSizeChange={() => {
            if (following) {
              list.current?.scrollToEnd({animated: false});
            }
          }}
          onScrollBeginDrag={() => setFollowing(false)}
          ListHeaderComponent={
            earliest.current ? (
              <Pressable onPress={loadEarlier} hitSlop={8} style={{paddingBottom: 10}}>
                <Text style={{color: COLORS.tealTextOnDark, fontSize: 12, fontWeight: '700'}}>
                  {loadingEarlier ? 'Loading' : 'Load earlier lines'}
                </Text>
              </Pressable>
            ) : null
          }
          renderItem={({item}) => (
            <Text
              selectable
              style={{
                fontFamily: 'monospace',
                fontSize: 11,
                lineHeight: 16,
                color: LEVEL_COLOR[item.level] ?? LEVEL_COLOR.info,
              }}>
              <Text style={{color: COLORS.tealTextOnDark}}>
                {new Date(item.ts).toLocaleTimeString()} {item.stream.padEnd(6)}{' '}
              </Text>
              {item.message}
            </Text>
          )}
        />
      )}

      {!following && lines.length > 0 ? (
        <View style={{position: 'absolute', right: 14, bottom: 14}}>
          <Button
            title="Follow"
            compact
            onPress={() => {
              setFollowing(true);
              list.current?.scrollToEnd({animated: true});
            }}
          />
        </View>
      ) : null}
    </View>
  );
};

/* ============================================================
   ENVIRONMENT VARIABLES
   ============================================================ */

const TARGETS: {key: EnvTarget; title: string}[] = [
  {key: 'both', title: 'Both'},
  {key: 'file', title: '.env file'},
  {key: 'process', title: 'Process'},
];

const TARGET_LABEL: Record<EnvTarget, string> = {
  both: '.env file and process',
  file: '.env file only',
  process: 'process only',
};

export const EnvironmentTab = ({serverId}: {serverId: string}) => {
  const env = useLoader(() => getEnvironment(serverId), [serverId]);
  const {busy, error, run, setError} = useAction(env.reload);

  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [target, setTarget] = useState<EnvTarget>('both');
  const [notice, setNotice] = useState<string | null>(null);

  const save = () => {
    const name = key.trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(name)) {
      return setError('Names use letters, digits and underscores, and cannot start with a digit.');
    }
    if (name.startsWith('SPARESHARE_')) {
      return setError('Names starting with SPARESHARE_ are reserved.');
    }
    setNotice(null);
    return run('save', async () => {
      const result = await saveEnvironment(serverId, [{key: name, value, target}]);
      setKey('');
      setValue('');
      setNotice(
        result.syncQueuedDevices > 0
          ? `Saved as revision ${result.revision}. The device will apply it and restart the app.`
          : `Saved as revision ${result.revision}. It will be applied on the next deployment.`,
      );
    });
  };

  if (env.loading && !env.data) {
    return <Loading text="Loading variables" />;
  }

  const variables = env.data?.variables ?? [];

  return (
    <KeyboardScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {env.error ? <ErrorBanner message={env.error} onRetry={env.reload} /> : null}
      {error ? <ErrorBanner message={error} /> : null}
      {notice ? (
        <Card>
          <Text style={styles.caption}>{notice}</Text>
        </Card>
      ) : null}

      <SectionLabel>Add or replace a variable</SectionLabel>
      <Card>
        <Field label="Name" value={key} onChangeText={setKey} placeholder="DATABASE_URL" maxLength={128} />
        <Field
          label="Value"
          value={value}
          onChangeText={setValue}
          placeholder="Value"
          secureTextEntry
          hint="Stored encrypted. It cannot be read back, only replaced."
        />
        <Text style={[styles.caption, {marginBottom: 6}]}>Deliver to</Text>
        <View style={{borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.line}}>
          <Tabs tabs={TARGETS} active={target} onChange={setTarget} />
        </View>
        <View style={styles.gap} />
        <Button title="Save variable" onPress={save} loading={busy === 'save'} disabled={busy !== null} />
      </Card>

      <View style={styles.between}>
        <SectionLabel>{`Stored variables (revision ${env.data?.revision ?? 0})`}</SectionLabel>
        {variables.length > 0 ? (
          <Button
            title="Sync now"
            kind="secondary"
            compact
            loading={busy === 'sync'}
            disabled={busy !== null}
            onPress={() => run('sync', () => syncEnvironment(serverId))}
          />
        ) : null}
      </View>

      {variables.length === 0 ? (
        <EmptyState
          title="No variables"
          message="Variables you add are written to the app's .env file, injected into its process, or both."
        />
      ) : (
        variables.map(item => (
          <Card key={item.key}>
            <View style={styles.between}>
              <View style={styles.flex}>
                <Text style={[styles.title, styles.mono, {fontSize: 13}]} selectable>
                  {item.key}
                </Text>
                <Text style={styles.caption}>{TARGET_LABEL[item.target] ?? item.target}</Text>
              </View>
              <Button
                title="Delete"
                kind="danger"
                compact
                loading={busy === `delete:${item.key}`}
                disabled={busy !== null}
                onPress={() =>
                  confirm(`Delete ${item.key}?`, 'The app is restarted without it.', 'Delete', () =>
                    run(`delete:${item.key}`, () => deleteEnvironmentVariable(serverId, item.key)),
                    true,
                  )
                }
              />
            </View>
          </Card>
        ))
      )}
    </KeyboardScrollView>
  );
};

/* ============================================================
   DEVICES AND FAILOVER
   ============================================================ */

export const DevicesTab = ({
  overview,
  reloadOverview,
}: {
  overview: ServerOverview;
  reloadOverview: () => Promise<void>;
}) => {
  const serverId = overview.server._id;
  const all = useLoader(listDevices, []);
  const failover = useLoader(() => getFailover(serverId), [serverId], 5000);

  const refresh = useCallback(async () => {
    await Promise.all([reloadOverview(), failover.reload(), all.reload()]);
  }, [reloadOverview, failover, all]);

  const {busy, error, run} = useAction(refresh);

  const assigned = new Set(overview.devices.map(device => device.id));
  const available = (all.data ?? []).filter(device => !assigned.has(device.id));
  const inProgress = failover.data?.events.find(event =>
    ['deploying', 'awaiting_tunnel'].includes(event.status),
  );

  return (
    <KeyboardScrollView contentContainerStyle={styles.content}>
      {error ? <ErrorBanner message={error} /> : null}

      {inProgress ? (
        <Card>
          <Pill status={inProgress.status} text="failover in progress" />
          <Text style={styles.caption}>
            Moving to {inProgress.toDeviceId?.name ?? 'the standby device'}. {inProgress.reason ?? ''}
          </Text>
        </Card>
      ) : null}

      <SectionLabel>Assigned devices</SectionLabel>
      {overview.devices.length === 0 ? (
        <EmptyState title="No device assigned" message="Assign a device below to run this server." />
      ) : (
        overview.devices.map(device => (
          <Card key={device.id}>
            <View style={styles.between}>
              <View style={styles.flex}>
                <Text style={styles.title}>{device.name}</Text>
                <Text style={styles.caption}>
                  {device.isActiveDevice ? 'Serving traffic' : 'Standby'}  ·  seen {formatAgo(device.lastSeenAt)}
                </Text>
              </View>
              <Pill status={device.status} />
            </View>

            {!device.isActiveDevice ? (
              <View style={[styles.inline, {marginTop: 12}]}>
                <Button
                  title="Move server here"
                  kind="secondary"
                  compact
                  loading={busy === `failover:${device.id}`}
                  disabled={busy !== null || device.status !== 'online' || Boolean(inProgress)}
                  onPress={() =>
                    confirm(
                      `Move to ${device.name}?`,
                      'The server is brought up on this device from the latest backup, or from the repository when there is no backup. Expect a short interruption.',
                      'Move',
                      () => run(`failover:${device.id}`, () => triggerFailover(serverId, device.id)),
                    )
                  }
                />
                <Button
                  title="Remove"
                  kind="danger"
                  compact
                  loading={busy === `remove:${device.id}`}
                  disabled={busy !== null}
                  onPress={() =>
                    confirm(`Remove ${device.name}?`, 'Its copy of the app is deleted.', 'Remove', () =>
                      run(`remove:${device.id}`, () => unassignDevice(serverId, device.id)),
                      true,
                    )
                  }
                />
              </View>
            ) : null}
          </Card>
        ))
      )}

      <SectionLabel>Automatic failover</SectionLabel>
      <Card>
        <View style={styles.between}>
          <View style={styles.flex}>
            <Text style={styles.title}>Fail over when the device goes down</Text>
            <Text style={styles.caption}>
              {failover.data?.standbyReady.length
                ? `${failover.data.standbyReady.length} standby device(s) online and ready.`
                : 'No standby device is online. Add a second device to protect this server.'}
            </Text>
          </View>
          <Switch
            value={failover.data?.enabled ?? true}
            disabled={busy !== null || !failover.data}
            onValueChange={enabled => run('toggle', () => setFailoverEnabled(serverId, enabled))}
            trackColor={{true: COLORS.teal, false: COLORS.line}}
          />
        </View>
        <Text style={styles.caption}>
          Data written after the last backup is not on the standby. Turn on scheduled backups to keep that gap small.
        </Text>
      </Card>

      {available.length > 0 ? (
        <>
          <SectionLabel>Add a device</SectionLabel>
          {available.map(device => (
            <Card key={device.id}>
              <View style={styles.between}>
                <View style={styles.flex}>
                  <Text style={styles.title}>{device.name}</Text>
                  <Text style={styles.caption}>{label(device.status)}</Text>
                </View>
                <Button
                  title={overview.devices.length === 0 ? 'Assign' : 'Add as standby'}
                  kind="secondary"
                  compact
                  loading={busy === `assign:${device.id}`}
                  disabled={busy !== null}
                  onPress={() => run(`assign:${device.id}`, () => assignDevice(serverId, device.id))}
                />
              </View>
            </Card>
          ))}
        </>
      ) : null}

      {failover.data && failover.data.events.length > 0 ? (
        <>
          <SectionLabel>Failover history</SectionLabel>
          {failover.data.events.map(event => (
            <Card key={event._id}>
              <View style={styles.between}>
                <Pill status={event.status} />
                <Text style={styles.caption}>{formatAgo(event.startedAt)}</Text>
              </View>
              <Text style={styles.caption}>
                {event.fromDeviceId?.name ?? 'none'} to {event.toDeviceId?.name ?? 'unknown'}  ·  {event.trigger}  ·  from {event.strategy}
              </Text>
              {event.error ? (
                <Text style={[styles.caption, {color: COLORS.errorText}]}>{event.error}</Text>
              ) : null}
            </Card>
          ))}
        </>
      ) : null}
    </KeyboardScrollView>
  );
};

/* ============================================================
   BACKUPS
   ============================================================ */

export const BackupsTab = ({serverId, canBackUp}: {serverId: string; canBackUp: boolean}) => {
  const backups = useLoader(() => listBackups(serverId), [serverId], 5000);
  const {busy, error, run} = useAction(backups.reload);

  if (backups.loading && !backups.data) {
    return <Loading text="Loading backups" />;
  }

  const settings = backups.data?.settings;
  const items = backups.data?.backups ?? [];
  const running = items.some(item => item.status === 'pending' || item.status === 'uploading');

  const describe = (item: Backup) =>
    item.status === 'completed'
      ? `${formatBytes(item.sizeBytes)}  ·  ${item.trigger}  ·  ${formatAgo(item.completedAt)}`
      : item.status === 'failed'
        ? item.error ?? 'Failed'
        : 'In progress';

  return (
    <KeyboardScrollView contentContainerStyle={styles.content}>
      {backups.error ? <ErrorBanner message={backups.error} onRetry={backups.reload} /> : null}
      {error ? <ErrorBanner message={error} /> : null}

      <Card>
        <Button
          title={running ? 'Backup in progress' : 'Back up now'}
          loading={busy === 'create'}
          disabled={busy !== null || running || !canBackUp}
          onPress={() => run('create', () => createBackup(serverId))}
        />
        <Text style={styles.caption}>
          {canBackUp
            ? 'Saves the app and its data folder. Installed dependencies and the generated .env are left out.'
            : 'The server must be running to take a backup.'}
        </Text>
      </Card>

      {settings ? (
        <>
          <SectionLabel>Scheduled backups</SectionLabel>
          <Card>
            <View style={styles.between}>
              <View style={styles.flex}>
                <Text style={styles.title}>Back up automatically</Text>
                <Text style={styles.caption}>
                  Every {settings.intervalHours} hour(s), keeping the latest {settings.retentionCount}.
                </Text>
              </View>
              <Switch
                value={settings.enabled}
                disabled={busy !== null}
                onValueChange={enabled => run('settings', () => updateBackupSettings(serverId, {enabled}))}
                trackColor={{true: COLORS.teal, false: COLORS.line}}
              />
            </View>
            <View style={[styles.inline, {marginTop: 12, flexWrap: 'wrap'}]}>
              {[1, 6, 24, 168].map(hours => (
                <Button
                  key={hours}
                  title={hours < 24 ? `${hours}h` : hours === 24 ? 'Daily' : 'Weekly'}
                  kind={settings.intervalHours === hours ? 'primary' : 'secondary'}
                  compact
                  disabled={busy !== null}
                  onPress={() => run('settings', () => updateBackupSettings(serverId, {intervalHours: hours}))}
                />
              ))}
            </View>
            <Row name="Last backup" value={formatAgo(settings.lastBackupAt)} />
          </Card>
        </>
      ) : null}

      <SectionLabel>Backups</SectionLabel>
      {items.length === 0 ? (
        <EmptyState title="No backups yet" message="A backup lets you restore this server, here or on another device." />
      ) : (
        items.map(item => (
          <Card key={item.backupId}>
            <View style={styles.between}>
              <Pill status={item.status} />
              <Text style={styles.caption}>{item.device.name ?? ''}</Text>
            </View>
            <Text style={[styles.caption, item.status === 'failed' && {color: COLORS.errorText}]}>
              {describe(item)}
            </Text>
            {item.status !== 'pending' && item.status !== 'uploading' ? (
              <View style={[styles.inline, {marginTop: 12}]}>
                {item.status === 'completed' ? (
                  <Button
                    title="Restore"
                    kind="secondary"
                    compact
                    loading={busy === `restore:${item.backupId}`}
                    disabled={busy !== null}
                    onPress={() =>
                      confirm(
                        'Restore this backup?',
                        'The app and its data are replaced with the contents of this backup. The data being replaced is kept on the device until the next restore.',
                        'Restore',
                        () => run(`restore:${item.backupId}`, () => restoreBackup(serverId, item.backupId)),
                      )
                    }
                  />
                ) : null}
                <Button
                  title="Delete"
                  kind="danger"
                  compact
                  loading={busy === `delete:${item.backupId}`}
                  disabled={busy !== null}
                  onPress={() =>
                    confirm('Delete this backup?', 'This cannot be undone.', 'Delete', () =>
                      run(`delete:${item.backupId}`, () => deleteBackup(serverId, item.backupId)),
                      true,
                    )
                  }
                />
              </View>
            ) : null}
          </Card>
        ))
      )}
    </KeyboardScrollView>
  );
};

/* ============================================================
   DEPLOYMENT HISTORY
   ============================================================ */

export const HistoryTab = ({serverId}: {serverId: string}) => {
  const history = useLoader(() => listDeployments(serverId, 30), [serverId], 5000);
  const {busy, error, run} = useAction(history.reload);
  const [expanded, setExpanded] = useState<string | null>(null);

  if (history.loading && !history.data) {
    return <Loading text="Loading deployments" />;
  }

  const items = history.data ?? [];
  const canRollBack = (item: Deployment) =>
    item.source.type === 'git' && item.status === 'superseded' && Boolean(item.source.commitSha);

  return (
    <KeyboardScrollView contentContainerStyle={styles.content}>
      {history.error ? <ErrorBanner message={history.error} onRetry={history.reload} /> : null}
      {error ? <ErrorBanner message={error} /> : null}

      {items.length === 0 ? (
        <EmptyState title="No deployments yet" message="Deployments of this server are listed here." />
      ) : (
        items.map(item => (
          <Pressable
            key={item.deploymentId}
            onPress={() => setExpanded(current => (current === item.deploymentId ? null : item.deploymentId))}
            accessibilityRole="button">
            <Card>
              <View style={styles.between}>
                <Pill status={item.status} text={item.status === 'running' ? 'current' : undefined} />
                <Text style={styles.caption}>
                  {label(item.trigger)}  ·  {formatAgo(item.createdAt)}
                </Text>
              </View>
              <Text style={[styles.caption, styles.mono]}>
                {item.source.type === 'backup'
                  ? `backup ${String(item.source.backupId).slice(0, 8)}`
                  : `${item.source.branch ?? ''} ${item.source.commitSha?.slice(0, 10) ?? ''}`}
                {item.device.name ? `  on ${item.device.name}` : ''}
              </Text>

              {expanded === item.deploymentId ? (
                <View style={{marginTop: 8}}>
                  {item.steps.map(step => (
                    <Row key={step.name} name={label(step.name)} value={step.status} />
                  ))}
                  {item.detection?.startCommand ? (
                    <Row name="Start command" value={item.detection.startCommand} mono />
                  ) : null}
                  {(item.detection?.notes ?? []).map(note => (
                    <Text key={note} style={styles.caption}>
                      {note}
                    </Text>
                  ))}
                  {item.error ? (
                    <Text style={[styles.caption, {color: COLORS.errorText}]} selectable>
                      {item.error}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {item.isActive || canRollBack(item) ? (
                <View style={[styles.inline, {marginTop: 12}]}>
                  {item.isActive ? (
                    <Button
                      title="Cancel"
                      kind="danger"
                      compact
                      loading={busy === `cancel:${item.deploymentId}`}
                      disabled={busy !== null}
                      onPress={() => run(`cancel:${item.deploymentId}`, () => cancelDeployment(serverId, item.deploymentId))}
                    />
                  ) : (
                    <Button
                      title="Roll back to this"
                      kind="secondary"
                      compact
                      loading={busy === `rollback:${item.deploymentId}`}
                      disabled={busy !== null}
                      onPress={() =>
                        confirm(
                          'Roll back?',
                          `Deploys commit ${item.source.commitSha?.slice(0, 10)} again.`,
                          'Roll back',
                          () => run(`rollback:${item.deploymentId}`, () => rollbackDeployment(serverId, item.deploymentId)),
                        )
                      }
                    />
                  )}
                </View>
              ) : null}
            </Card>
          </Pressable>
        ))
      )}
    </KeyboardScrollView>
  );
};
