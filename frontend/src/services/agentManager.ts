import {NativeModules} from 'react-native';
import {pollDebianProgress} from './progress';
import API_BASE_URL from './api';
import {provisionAgentToken} from './hosting.api';
import {ensureRuntimeBootstrap} from './bootstrapManager';

/* ============================================================
   agentManager

   Installs and runs the SpareShare device agent inside the Debian
   environment on this phone.

   The agent is a single JavaScript file served by the backend. It
   deploys repositories, supervises the applications, keeps the
   tunnel up and reports to the backend. This module only gets it
   onto the device and keeps it running. All hosting work is done
   by the agent, driven by the backend.

   The agent token is written to a root-only file inside Debian and
   is never kept in app storage.
   ============================================================ */

type NativeCommandResult = {output: string; exitCode: number};

const NativeBridge = NativeModules.NativeBridge as
  | {
      runDebianCommand?: (command: string) => Promise<NativeCommandResult>;
      startDebianShell?: () => Promise<boolean>;
      stopDebianShell?: () => Promise<boolean>;
      isDebianShellRunning?: () => Promise<boolean>;
      sendDebianCommand?: (command: string) => Promise<boolean>;
      getDebianOutput?: () => Promise<string>;
    }
  | undefined;

/* The Debian environment may not be able to resolve the name
   "localhost" (it has no hosts entry for it), so commands that run
   inside it use the loopback address directly. */
const DEBIAN_API_URL = API_BASE_URL.replace(
  /^(https?:\/\/)localhost(?=[:/]|$)/i,
  (_match, scheme: string) => `${scheme}127.0.0.1`,
);

const API_HOST = (() => {
  const match = /^https?:\/\/([^/:]+)/i.exec(DEBIAN_API_URL);
  return match ? match[1] : '127.0.0.1';
})();

const AGENT_HOME = '/root/spareshare';
const AGENT_FILE = `${AGENT_HOME}/spareshare-agent.js`;
const CONFIG_FILE = `${AGENT_HOME}/agent.json`;

const shellQuote = (value: string): string =>
  `'${value.replace(/'/g, "'\\''")}'`;

const run = async (command: string): Promise<NativeCommandResult> => {
  if (!NativeBridge?.runDebianCommand) {
    throw new Error(
      'NativeBridge.runDebianCommand is unavailable. Rebuild the Android app.',
    );
  }

  const result = await NativeBridge.runDebianCommand(command);

  return {
    exitCode: result?.exitCode ?? 1,
    output: String(result?.output ?? '')
      .split(/\r?\n/)
      .filter(line => !line.startsWith('proot warning:'))
      .join('\n')
      .trim(),
  };
};

const runOrThrow = async (command: string, failure: string) => {
  const result = await run(command);
  if (result.exitCode !== 0) {
    throw new Error(`${failure}\n${result.output.slice(-1500)}`);
  }
  return result.output;
};

export type AgentStatus = {
  installed: boolean;
  configured: boolean;
  running: boolean;
  version: string | null;
  servers: Record<
    string,
    {
      name: string | null;
      running: boolean;
      port: number | null;
      tunnelUrl: string | null;
    }
  >;
};

export const getAgentStatus = async (): Promise<AgentStatus> => {
  const result = await run(
    [
      `test -f ${AGENT_FILE} && echo INSTALLED=1 || echo INSTALLED=0`,
      `test -f ${CONFIG_FILE} && echo CONFIGURED=1 || echo CONFIGURED=0`,
      `test -f ${AGENT_FILE} && node ${AGENT_FILE} status 2>/dev/null || true`,
    ].join('; '),
  );

  const status: AgentStatus = {
    installed: result.output.includes('INSTALLED=1'),
    configured: result.output.includes('CONFIGURED=1'),
    running: false,
    version: null,
    servers: {},
  };

  const jsonStart = result.output.indexOf('{');
  const jsonEnd = result.output.lastIndexOf('}');

  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    try {
      const parsed = JSON.parse(result.output.slice(jsonStart, jsonEnd + 1));
      status.running = Boolean(parsed.agentRunning);
      status.version = parsed.version ?? null;
      status.servers = parsed.servers ?? {};
    } catch {
      // Status output was not readable. Report what the file checks found.
    }
  }

  return status;
};

/* Runs inside Debian with Node.js, which the agent needs anyway, so
   the download does not depend on curl being installed. It checks the
   file against the checksum the backend publishes before putting it
   in place. */
const INSTALL_SCRIPT = `
const fs = require('fs');
const crypto = require('crypto');
try { require('dns').setDefaultResultOrder('ipv4first'); } catch (error) {}
const api = process.env.SS_API;
const file = process.env.SS_FILE;
const headers = {Authorization: 'Bearer ' + process.env.SS_TOKEN};
const progressFile = '/root/ucd/state/progress.json';
const get = (url, timeoutMs) => new Promise((resolve, reject) => {
  const lib = url.startsWith('https:') ? require('https') : require('http');
  const request = lib.get(url, {headers, family: 4}, response => {
    if (response.statusCode !== 200) {
      response.resume();
      reject(new Error('The server answered ' + response.statusCode + ' for ' + url));
      return;
    }
    const chunks = [];
    const total = Number(response.headers['content-length']) || 0;
    let done = 0;
    let last = 0;
    const report = () => {
      try {
        fs.mkdirSync('/root/ucd/state', {recursive: true});
        fs.writeFileSync(progressFile, JSON.stringify({label: 'agent', done, total, at: Date.now()}) + '\\n');
      } catch (error) {}
    };
    response.on('data', chunk => {
      chunks.push(chunk);
      done += chunk.length;
      if (total > 512 * 1024 && Date.now() - last > 700) { last = Date.now(); report(); }
    });
    response.on('end', () => { if (total > 512 * 1024) { try { fs.unlinkSync(progressFile); } catch (error) {} } resolve(Buffer.concat(chunks)); });
    response.on('error', reject);
  });
  request.setTimeout(timeoutMs, () => request.destroy(new Error('The server took too long to answer.')));
  request.on('error', reject);
});
const getWithRetry = async (url, timeoutMs, tries) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await get(url, timeoutMs);
    } catch (error) {
      if (attempt >= tries || /answered 4\\d\\d/.test(error.message)) throw error;
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
};
const sha = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
(async () => {
  const meta = (await getWithRetry(api + '/device-agent/bundle/meta', 90000, 3)).toString('utf8');
  const match = meta.match(/"sha256":"([a-f0-9]{64})"/);
  if (!match) {
    console.log('Could not read the agent checksum from the server.');
    process.exit(42);
  }
  const expected = match[1];
  if (fs.existsSync(file) && sha(fs.readFileSync(file)) === expected) {
    console.log('AGENT_UP_TO_DATE');
    return;
  }
  const bundle = await getWithRetry(api + '/device-agent/bundle', 300000, 2);
  if (sha(bundle) !== expected) {
    console.log('The downloaded agent failed its integrity check.');
    process.exit(43);
  }
  fs.writeFileSync(file + '.download', bundle, {mode: 0o700});
  fs.renameSync(file + '.download', file);
  fs.chmodSync(file, 0o700);
  console.log('AGENT_INSTALLED');
})().catch(error => {
  console.log(error.message);
  process.exit(44);
});
`;

/* Download the agent from the backend. Resolves to true when a new
   file was installed. */
const installAgent = (agentToken: string): Promise<boolean> =>
  runOrThrow(
    [
      'set -eu',
      'command -v node >/dev/null 2>&1 || { echo "Node.js is not installed in the Linux environment."; exit 40; }',
      `mkdir -p ${AGENT_HOME}`,
      `chmod 700 ${AGENT_HOME}`,
      // Debian under PRoot often has no working /etc/resolv.conf, so the
      // backend name does not resolve and the download hangs. Repair it
      // the same way the agent does once it runs.
      `if ! getent hosts ${shellQuote(API_HOST)} >/dev/null 2>&1; then [ -f /etc/resolv.conf ] && cp /etc/resolv.conf /etc/resolv.conf.spareshare-backup; printf 'nameserver 8.8.8.8\\nnameserver 1.1.1.1\\n' > /etc/resolv.conf; echo DNS_REPAIRED; fi`,
      `SS_API=${shellQuote(DEBIAN_API_URL)} SS_TOKEN=${shellQuote(agentToken)} SS_FILE=${shellQuote(AGENT_FILE)} node --dns-result-order=ipv4first -e ${shellQuote(INSTALL_SCRIPT)}`,
    ].join('\n'),
    'The device agent could not be installed.',
  ).then(output => output.includes('AGENT_INSTALLED'));

const writeConfig = async (agentToken: string) => {
  const config = JSON.stringify({apiUrl: DEBIAN_API_URL, agentToken});

  await runOrThrow(
    [
      'set -eu',
      `mkdir -p ${AGENT_HOME}`,
      'umask 077',
      `printf '%s' ${shellQuote(config)} > ${CONFIG_FILE}.tmp`,
      `mv ${CONFIG_FILE}.tmp ${CONFIG_FILE}`,
      `chmod 600 ${CONFIG_FILE}`,
    ].join('\n'),
    'The device agent configuration could not be written.',
  );
};

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

/* Same environment the one-shot commands get from the native bridge. */
const SHELL_ENVIRONMENT = [
  'export HOME=/root USER=root LOGNAME=root',
  'export PATH=/opt/python/bin:/opt/node/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
  'export LD_LIBRARY_PATH=/usr/local/lib:/usr/lib:/lib',
  'export TMPDIR=/tmp LANG=C',
].join('; ');

const START_COMMAND = `cd ${AGENT_HOME} && (nohup node ${AGENT_FILE} run >> ${AGENT_HOME}/agent.out 2>&1 < /dev/null &)`;

/* A one-shot Debian command ends its whole Linux session when it
   returns, and everything started inside it ends with it. The agent
   and the applications it hosts have to outlive a single command, so
   they are started inside the long-lived Debian shell the native
   bridge keeps open for as long as the app process is alive. */
const startInPersistentShell = async (): Promise<boolean> => {
  if (!NativeBridge?.startDebianShell || !NativeBridge?.sendDebianCommand) {
    return false;
  }

  const alive = NativeBridge.isDebianShellRunning
    ? await NativeBridge.isDebianShellRunning().catch(() => false)
    : false;

  if (!alive) {
    // Clears a shell that has exited so a new one can be opened.
    await NativeBridge.stopDebianShell?.().catch(() => undefined);
    await NativeBridge.startDebianShell();
  }

  await NativeBridge.sendDebianCommand(`${SHELL_ENVIRONMENT}; ${START_COMMAND}`);

  return true;
};

/* Start the agent so it keeps running after this call returns. The
   agent holds a lock, so starting it twice is harmless: the second
   process exits. */
export const startAgent = async (): Promise<boolean> => {
  const usedShell = await startInPersistentShell();

  if (!usedShell) {
    // Older native bridge without the long-lived shell.
    await run(
      [
        `cd ${AGENT_HOME}`,
        `(setsid nohup node ${AGENT_FILE} run >> ${AGENT_HOME}/agent.out 2>&1 < /dev/null &)`,
        'sleep 3',
      ].join(' && '),
    );
    return (await getAgentStatus()).running;
  }

  // Node under PRoot is slow to start on a phone. Give it time.
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await sleep(2500);
    if ((await getAgentStatus()).running) {
      // Keep the shell's output pipe from filling up.
      await NativeBridge?.getDebianOutput?.().catch(() => '');
      return true;
    }
  }

  const shellOutput = await NativeBridge?.getDebianOutput?.().catch(() => '');
  const agentOutput = (
    await run(`tail -n 25 ${AGENT_HOME}/agent.out 2>/dev/null || true`)
  ).output;

  throw new Error(
    `The device agent did not start.\n${[agentOutput, shellOutput]
      .filter(Boolean)
      .join('\n')
      .slice(-1500)}`,
  );
};

export const stopAgent = async (): Promise<void> => {
  await run(
    `test -f ${AGENT_HOME}/agent.pid && kill "$(sed -n 's/.*"pid":\\([0-9]*\\).*/\\1/p' ${AGENT_HOME}/agent.pid)" 2>/dev/null || true`,
  );
};

export const readAgentLog = async (lines = 80): Promise<string> =>
  (await run(`tail -n ${Math.max(1, Math.min(lines, 500))} ${AGENT_HOME}/agent.log 2>/dev/null || true`))
    .output;

let ensurePromise: Promise<AgentStatus> | null = null;

/* Bring the agent to a running state on this phone:
   provision a token if the device has none, install or update the
   agent file, then start it. Safe to call on every app launch. */
export const ensureAgentRunning = (
  deviceId: string,
  options: {forceReprovision?: boolean} = {},
): Promise<AgentStatus> => {
  if (ensurePromise) {
    return ensurePromise;
  }

  ensurePromise = (async () => {
    // The agent needs Node.js, Git and curl inside Debian. This checks
    // for them and installs what is missing. It returns quickly when
    // everything is already present.
    await pollDebianProgress(ensureRuntimeBootstrap(), {label: 'runtime'});

    let status = await getAgentStatus();

    if (!status.configured || options.forceReprovision) {
      /* Provisioning rotates the token, which signs out any agent
         still using the old one. */
      if (status.running) {
        await stopAgent();
      }
      const credential = await provisionAgentToken(deviceId);
      await pollDebianProgress(installAgent(credential.agentToken), {label: 'agent'});
      await writeConfig(credential.agentToken);
    } else {
      const token = await runOrThrow(
        `sed -n 's/.*"agentToken":"\\([a-z0-9_]*\\)".*/\\1/p' ${CONFIG_FILE}`,
        'The device agent configuration could not be read.',
      );
      // Picks up a newer agent published by the backend. A running
      // agent is restarted so the new file takes effect. Hosted
      // applications keep running across an agent restart.
      const updated = await pollDebianProgress(installAgent(token.trim()), {label: 'agent'});
      if (updated && status.running) {
        await stopAgent();
        await run('sleep 2');
      }
    }

    status = await getAgentStatus();

    if (!status.running) {
      await startAgent();
      status = await getAgentStatus();
    }

    return status;
  })().finally(() => {
    ensurePromise = null;
  });

  return ensurePromise;
};
