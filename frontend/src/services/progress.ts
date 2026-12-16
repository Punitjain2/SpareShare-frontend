import {NativeModules} from 'react-native';

/* ============================================================
   Download progress.

   Long downloads happen in two places:

   - Inside Debian (the agent bundle, the standalone Python).
     Those scripts write a small JSON file,
     /root/ucd/state/progress.json, every second or so:
       {"label":"agent","done":12345,"total":67890,"at":1700000000}
     While a task runs, pollDebianProgress() reads that file with
     its own one-shot command and publishes it here. If the native
     bridge serialises commands the poll simply returns late and
     the bar stays still; nothing breaks.

   - In the native Linux installer, which reports no bytes. The
     install screen shows an estimate from elapsed time instead,
     labelled as such.

   Screens subscribe with useProgress().
   ============================================================ */

import {useEffect, useState} from 'react';

export type Progress = {
  label: string;
  done: number;
  total: number;
  /* 0 to 100, or null when total is unknown. */
  percent: number | null;
  updatedAt: number;
};

export const PROGRESS_FILE = '/root/ucd/state/progress.json';

type Listener = (progress: Progress | null) => void;

let current: Progress | null = null;
const listeners = new Set<Listener>();

export const publishProgress = (progress: Progress | null) => {
  current = progress;
  listeners.forEach(listener => listener(progress));
};

export const getProgress = () => current;

export const useProgress = (): Progress | null => {
  const [value, setValue] = useState<Progress | null>(current);
  useEffect(() => {
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
};

const parse = (raw: string): Progress | null => {
  const line = raw
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.startsWith('{'))
    .pop();
  if (!line) {
    return null;
  }
  try {
    const data = JSON.parse(line);
    const done = Number(data.done) || 0;
    const total = Number(data.total) || 0;
    return {
      label: String(data.label || ''),
      done,
      total,
      percent: total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : null,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
};

/* Reads the progress file until `task` settles. Always resolves to the
   task's own result or rejection. */
export const pollDebianProgress = async <T>(
  task: Promise<T>,
  options: {intervalMs?: number; label?: string} = {},
): Promise<T> => {
  const bridge = NativeModules.NativeBridge as
    | {runDebianCommand?: (command: string) => Promise<{output?: string}>}
    | undefined;
  const interval = options.intervalMs ?? 1500;
  let finished = false;

  publishProgress(
    options.label
      ? {label: options.label, done: 0, total: 0, percent: null, updatedAt: Date.now()}
      : null,
  );

  const loop = async () => {
    while (!finished && bridge?.runDebianCommand) {
      try {
        const result = await bridge.runDebianCommand(
          `cat ${PROGRESS_FILE} 2>/dev/null || true`,
        );
        if (finished) {
          break;
        }
        const next = parse(result?.output ?? '');
        if (next) {
          publishProgress(next);
        }
      } catch {
        // The poll is best effort.
      }
      await new Promise<void>(resolve => setTimeout(resolve, interval));
    }
  };

  const polling = loop();

  try {
    return await task;
  } finally {
    finished = true;
    await Promise.race([polling, new Promise<void>(resolve => setTimeout(resolve, 50))]);
    publishProgress(null);
  }
};

/* Shell snippet that writes the progress file while a background
   download runs. Usage inside a Debian script:
     ( curl -L -o FILE URL ) & PID=$!
     <snippet with FILE, URL, LABEL, PID>
   It needs curl for the size lookup; without it the total stays 0
   and the UI shows bytes only. */
export const shellProgressLoop = (label: string, file: string, url: string, pid = '$PID') =>
  [
    `mkdir -p /root/ucd/state`,
    `TOTAL="$(curl -sIL ${url} 2>/dev/null | tr -d '\\r' | grep -i '^content-length:' | tail -1 | tr -dc '0-9')"`,
    `while kill -0 ${pid} 2>/dev/null; do`,
    `  SIZE="$(stat -c %s ${file} 2>/dev/null || echo 0)"`,
    `  printf '{"label":"${label}","done":%s,"total":%s,"at":%s}\\n' "$SIZE" "\${TOTAL:-0}" "$(date +%s)" > ${PROGRESS_FILE}`,
    `  sleep 1`,
    `done`,
    `wait ${pid} || true`,
    `rm -f ${PROGRESS_FILE}`,
  ].join('\n');

export const formatBytes = (bytes: number): string => {
  if (!bytes || bytes < 0) {
    return '0 B';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
