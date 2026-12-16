import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from 'react-native';
import {KeyboardScrollView} from '../../components/KeyboardScroll';
import EnvHelp from '../../components/EnvHelp';
import CoachMarks from '../../components/CoachMarks';
import {TUTORIALS} from '../../storage/flags';
import {COLORS} from '../../theme';
import {useLoader} from '../../hooks/useLoader';
import {
  disconnectGitHubAccount,
  getGitHubConnection,
  GitHubRepository,
  startGitHubInstallation,
} from '../../services/github.api';
import {
  createServer,
  listDevices,
  saveEnvironment,
  startDeployment,
} from '../../services/hosting.api';
import {parseEnvLines} from '../../utils/envLines';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  Pill,
  ScreenHeader,
  SectionLabel,
  Tabs,
  styles,
} from './ui';

/* ============================================================
   CreateServerScreen

   One form: name, where the code comes from, where it runs.
   Submitting creates the server, stores its environment variables
   and starts the first deployment. Language, framework and package
   manager are detected on the device, so the form does not ask.
   ============================================================ */

type Props = {
  onBack: () => void;
  onCreated: (serverId: string) => void;
  /* Database id of this phone, preselected as the host. */
  thisDeviceId?: string;
};

type SourceMode = 'github' | 'url';

const CreateServerScreen = ({onBack, onCreated, thisDeviceId}: Props) => {
  const [name, setName] = useState('');
  const [mode, setMode] = useState<SourceMode>('github');
  const [repo, setRepo] = useState<GitHubRepository | null>(null);
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [branch, setBranch] = useState('');
  const [port, setPort] = useState('');
  const [rootDirectory, setRootDirectory] = useState('');
  const [startCommand, setStartCommand] = useState('');
  const [envText, setEnvText] = useState('');
  const [deviceId, setDeviceId] = useState<string | undefined>(thisDeviceId);
  const [autoDeploy, setAutoDeploy] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [removing, setRemoving] = useState<number | null>(null);

  const github = useLoader(getGitHubConnection, []);
  const devices = useLoader(listDevices, []);

  const selectedDevice = useMemo(
    () => devices.data?.find(device => device.id === deviceId) ?? null,
    [devices.data, deviceId],
  );

  const accounts = github.data?.accounts ?? [];
  const repositories = github.data?.repositories ?? [];

  /* GitHub is opened in the browser. When the user comes back to the
     app the list is fetched again, a few times, because GitHub can
     finish a moment after the app is back in front. */
  const waitingForGitHub = useRef(false);
  const retryTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reloadGitHub = github.reload;

  useEffect(() => {
    const clearTimers = () => {
      retryTimers.current.forEach(clearTimeout);
      retryTimers.current = [];
    };

    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active' || !waitingForGitHub.current) {
        return;
      }
      waitingForGitHub.current = false;
      clearTimers();
      reloadGitHub();
      retryTimers.current = [3000, 7000, 12000].map(delay =>
        setTimeout(reloadGitHub, delay),
      );
    });

    return () => {
      subscription.remove();
      clearTimers();
    };
  }, [reloadGitHub]);

  const connectGitHub = async (selectAccount = false) => {
    setConnecting(true);
    setError(null);
    try {
      const url = await startGitHubInstallation({selectAccount});
      waitingForGitHub.current = true;
      await Linking.openURL(url);
    } catch (err: any) {
      waitingForGitHub.current = false;
      setError(err?.message || 'Could not open GitHub.');
    } finally {
      setConnecting(false);
    }
  };

  const removeAccount = async (installationId: number) => {
    setError(null);
    setRemoving(installationId);
    try {
      await disconnectGitHubAccount(installationId);
      setRepo(null);
      await github.reload();
    } catch (err: any) {
      setError(err?.message || 'Could not disconnect that account.');
    } finally {
      setRemoving(null);
    }
  };

  const submit = async () => {
    setError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      return setError('Give the server a name.');
    }

    if (mode === 'github' && !repo) {
      return setError('Choose a repository.');
    }
    if (mode === 'url' && !/^https:\/\/\S+$/i.test(repositoryUrl.trim())) {
      return setError('Enter the HTTPS URL of a Git repository.');
    }

    let portNumber: number | undefined;
    if (port.trim()) {
      portNumber = Number(port.trim());
      if (!Number.isInteger(portNumber) || portNumber < 1024 || portNumber > 65535) {
        return setError('Port must be a number between 1024 and 65535.');
      }
    }

    if (!deviceId) {
      return setError('Choose the device that will run this server.');
    }

    const env = parseEnvLines(envText);
    if (env.error) {
      return setError(env.error);
    }

    setSubmitting(true);

    try {
      const {server} = await createServer({
        name: trimmedName,
        port: portNumber,
        deviceId,
        repository:
          mode === 'github' && repo
            ? {
                provider: 'github',
                fullName: repo.fullName,
                branch: branch.trim() || repo.defaultBranch || undefined,
                autoDeploy,
              }
            : {
                repositoryUrl: repositoryUrl.trim(),
                branch: branch.trim() || undefined,
              },
        build: {
          ...(rootDirectory.trim() ? {rootDirectory: rootDirectory.trim()} : {}),
          ...(startCommand.trim() ? {startCommand: startCommand.trim()} : {}),
        },
      });

      /* The server now exists. From here on, errors are reported on its
         own screen, where the user can retry, instead of leaving them on
         a form that would create a duplicate. */
      try {
        if (env.variables.length > 0) {
          await saveEnvironment(server._id, env.variables);
        }
        if (selectedDevice?.status === 'online') {
          await startDeployment(server._id);
        }
      } catch {
        // Shown on the server screen.
      }

      onCreated(server._id);
    } catch (err: any) {
      setError(err?.message || 'The server could not be created.');
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="New server" onBack={onBack} />

      <KeyboardScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? <ErrorBanner message={error} /> : null}

        <Card>
          <Field
            label="Name"
            tip={{
              title: 'Server name',
              body: 'Only for you, so you can tell your servers apart. It becomes part of the permanent link, for example /s/my-api.',
            }}
            value={name}
            onChangeText={setName}
            placeholder="My API"
            maxLength={100}
            autoCapitalize="words"
          />
        </Card>

        <SectionLabel>Source</SectionLabel>
        <Card style={{padding: 0, overflow: 'hidden'}}>
          <Tabs
            tabs={[
              {key: 'github', title: 'GitHub'},
              {key: 'url', title: 'Git URL'},
            ]}
            active={mode}
            onChange={setMode}
          />
          <View style={{padding: 16}}>
            {mode === 'github' ? (
              github.loading ? (
                <Text style={styles.caption}>Loading repositories</Text>
              ) : github.error && !github.data ? (
                <View>
                  <Text style={styles.caption}>{github.error}</Text>
                  <View style={styles.gap} />
                  <Button title="Try again" kind="secondary" onPress={github.reload} />
                </View>
              ) : accounts.length === 0 ? (
                <View>
                  <Text style={styles.caption}>
                    Sign in to GitHub to pick one of your repositories. You come back here when
                    it is done and the list fills in by itself.
                  </Text>
                  <View style={styles.gap} />
                  <Button
                    title="Connect GitHub"
                    onPress={() => connectGitHub(false)}
                    loading={connecting}
                  />
                  <View style={styles.gap} />
                  <Button
                    title="Refresh"
                    kind="secondary"
                    loading={github.refreshing}
                    onPress={github.reload}
                  />
                </View>
              ) : (
                <View>
                  {accounts.map(account => (
                    <View
                      key={account.installationId}
                      style={[styles.between, {marginBottom: 8}]}>
                      <View style={styles.flex}>
                        <Text style={[styles.title, {fontSize: 13}]} numberOfLines={1}>
                          {account.accountLogin}
                        </Text>
                        <Text style={styles.caption}>
                          {account.repositoryCount ?? 0}{' '}
                          {account.repositoryCount === 1 ? 'repository' : 'repositories'}
                        </Text>
                      </View>
                      <Button
                        title="Disconnect"
                        kind="secondary"
                        compact
                        loading={removing === account.installationId}
                        disabled={removing !== null}
                        onPress={() => removeAccount(account.installationId)}
                      />
                    </View>
                  ))}

                  {repositories.length === 0 ? (
                    <Text style={styles.caption}>
                      SpareShare has no access to any repository on this account. Grant access
                      in the GitHub App settings, then press Refresh.
                    </Text>
                  ) : (
                    repositories.map(item => {
                      const selected = repo?.id === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => setRepo(item)}
                          accessibilityRole="radio"
                          accessibilityState={{selected}}
                          style={[
                            styles.between,
                            {
                              paddingVertical: 10,
                              paddingHorizontal: 12,
                              borderRadius: 12,
                              marginBottom: 6,
                              backgroundColor: selected ? COLORS.softTeal : COLORS.field,
                            },
                          ]}>
                          <Text
                            style={[styles.title, styles.flex, {fontSize: 13}]}
                            numberOfLines={1}>
                            {item.fullName}
                          </Text>
                          {item.private ? <Pill status="info" text="private" /> : null}
                        </Pressable>
                      );
                    })
                  )}

                  <View style={styles.gap} />
                  <Button
                    title="Use another GitHub account"
                    kind="secondary"
                    loading={connecting}
                    onPress={() => connectGitHub(true)}
                  />
                  <View style={styles.gap} />
                  <Button
                    title="Refresh"
                    kind="secondary"
                    loading={github.refreshing}
                    onPress={github.reload}
                  />
                  <View style={styles.gap} />
                </View>
              )
            ) : (
              <Field
                label="Repository URL"
                tip={{
                  title: 'Repository URL',
                  body: 'The web address of a public Git repository. Open the project on GitHub, press the green Code button and copy the HTTPS link.',
                  example: 'https://github.com/owner/project',
                }}
                value={repositoryUrl}
                onChangeText={setRepositoryUrl}
                placeholder="https://github.com/owner/project"
                keyboardType="url"
                hint="A public repository that can be cloned over HTTPS."
              />
            )}

            <Field
              label="Branch"
              tip={{
                title: 'Branch',
                body: 'A repository can have several versions of the code side by side, called branches. Most projects keep the working version on "main" or "master". Leave this empty and the default branch is used.',
              }}
              value={branch}
              onChangeText={setBranch}
              placeholder={repo?.defaultBranch || 'main'}
              hint="Leave empty to use the default branch."
            />

            {mode === 'github' ? (
              <View style={styles.between}>
                <View style={styles.flex}>
                  <Text style={styles.title}>Deploy on push</Text>
                  <Text style={styles.caption}>
                    Redeploy when new commits reach this branch.
                  </Text>
                </View>
                <Switch
                  value={autoDeploy}
                  onValueChange={setAutoDeploy}
                  trackColor={{true: COLORS.teal, false: COLORS.line}}
                />
              </View>
            ) : null}
          </View>
        </Card>

        <SectionLabel>Runs on</SectionLabel>
        <Card>
          {devices.loading ? (
            <Text style={styles.caption}>Loading devices</Text>
          ) : devices.error ? (
            <ErrorBanner message={devices.error} onRetry={devices.reload} />
          ) : (
            (devices.data ?? []).map(device => {
              const selected = device.id === deviceId;
              return (
                <Pressable
                  key={device.id}
                  onPress={() => setDeviceId(device.id)}
                  accessibilityRole="radio"
                  accessibilityState={{selected}}
                  style={[
                    styles.between,
                    {
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      marginBottom: 6,
                      backgroundColor: selected ? COLORS.softTeal : COLORS.field,
                    },
                  ]}>
                  <View style={styles.flex}>
                    <Text style={[styles.title, {fontSize: 13}]}>
                      {device.name}
                      {device.id === thisDeviceId ? '  (this phone)' : ''}
                    </Text>
                  </View>
                  <Pill status={device.status} />
                </Pressable>
              );
            })
          )}
          {selectedDevice && selectedDevice.status !== 'online' ? (
            <Text style={styles.caption}>
              This device is not connected right now. The server will be created and you can deploy
              once its agent is running.
            </Text>
          ) : null}
        </Card>

        <SectionLabel>Environment variables</SectionLabel>
        <Card>
          <EnvHelp
            repository={
              mode === 'github'
                ? repo?.fullName
                  ? `https://github.com/${repo.fullName}`
                  : undefined
                : repositoryUrl.trim() || undefined
            }
          />
          <Field
            label="One per line"
            tip={{
              title: 'Environment variables',
              body: 'Settings your app reads when it starts: database address, API keys, secrets. One per line as NAME=value. Leave empty if your app needs none. PORT is set for you.',
              example: 'DATABASE_URL=mongodb+srv://...\nAPI_KEY=sk_live_123',
            }}
            value={envText}
            onChangeText={setEnvText}
            placeholder={'DATABASE_URL=postgres://...\nAPI_KEY=...'}
            multiline
            hint="Stored encrypted. Written to .env and passed to the process on the device."
            style={{fontFamily: 'monospace', fontSize: 12}}
          />
        </Card>

        <Pressable onPress={() => setShowAdvanced(value => !value)} hitSlop={8}>
          <Text style={[styles.title, {color: COLORS.teal, marginBottom: 12}]}>
            {showAdvanced ? 'Hide advanced settings' : 'Advanced settings'}
          </Text>
        </Pressable>

        {showAdvanced ? (
          <Card>
            <Field
              label="Port"
              tip={{
                title: 'Port',
                body: 'The number an app listens on, like a door number. SpareShare picks one and passes it as PORT. Set this only if your app always uses a fixed number such as 3000 or 8080 and ignores PORT.',
              }}
              value={port}
              onChangeText={setPort}
              placeholder="Chosen automatically"
              keyboardType="number-pad"
              maxLength={5}
              hint="Only needed when the app listens on a fixed port and ignores PORT."
            />
            <Field
              label="Root directory"
              tip={{
                title: 'Root directory',
                body: 'Where the app lives inside the repository. Usually the top level. If the repository has folders like client and server, type the folder of the part you want to run.',
                example: 'server',
              }}
              value={rootDirectory}
              onChangeText={setRootDirectory}
              placeholder="Repository root"
              hint="For a repository that keeps the app in a subfolder, for example server."
            />
            <Field
              label="Start command"
              tip={{
                title: 'Start command',
                body: 'The command that starts your app, the same one you type on your laptop. SpareShare detects it from package.json or the Python files. Fill this only if detection picks the wrong one.',
                example: 'node dist/main.js\npython app.py',
              }}
              value={startCommand}
              onChangeText={setStartCommand}
              placeholder="Detected automatically"
              hint="Overrides the detected command, for example node dist/main.js."
            />
          </Card>
        ) : null}

        <Button
          title={selectedDevice?.status === 'online' ? 'Create and deploy' : 'Create server'}
          onPress={submit}
          loading={submitting}
        />

        <CoachMarks
          flag={TUTORIALS.createServer}
          steps={[
            {
              icon: '+',
              title: 'Three things to fill',
              text: 'A name, where the code is (GitHub or a Git link) and which phone runs it. Everything else is optional.',
            },
            {
              icon: '{ }',
              title: 'Environment variables',
              text: 'Only if your app needs secrets like a database address. Tap "What is a .env file?" for a plain explanation and an AI question that lists what your project needs.',
            },
            {
              icon: '↗',
              title: 'Then deploy',
              text: 'Press Create and deploy. The phone downloads the code, works out the language, installs packages, starts the app and gives you a permanent link. You can watch each stage in Logs.',
            },
          ]}
        />
      </KeyboardScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateServerScreen;
