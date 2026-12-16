import {NativeModules} from 'react-native';
import {repairDpkgDatabase} from './dpkgRecoveryManager';

const NativeBridge = NativeModules.NativeBridge;

const BOOTSTRAP_SCRIPT_PATH = '/root/ucd/bootstrap/bootstrap.sh';
const BOOTSTRAP_MARKER = '/root/ucd/state/runtime-bootstrap-v1.ready';

const BOOTSTRAP_SCRIPT = `#!/bin/sh

set -eu

LOG="[UCD BOOTSTRAP]"

echo "$LOG Checking architecture..."

ARCH="$(dpkg --print-architecture)"

if [ "$ARCH" != "arm64" ]; then
  echo "$LOG Unsupported architecture: $ARCH"
  exit 1
fi

echo "$LOG Checking dpkg database..."

STATUS="/var/lib/dpkg/status"

if [ ! -s "$STATUS" ]; then
  echo "$LOG dpkg status database is missing or empty."
  exit 1
fi

DPKG_COUNT="$(grep -c '^Package: dpkg$' "$STATUS" || true)"

if [ "$DPKG_COUNT" != "1" ]; then
  echo "$LOG ERROR: expected exactly one dpkg record; found $DPKG_COUNT."
  echo "$LOG Package installation stopped to protect Debian."
  echo "$LOG Check /var/lib/dpkg/status-old before recovery."
  exit 20
fi

echo "$LOG Ensuring Python 3 runtime is present..."
if [ ! -f /opt/python/bin/python3.11 ]; then
  echo "$LOG Auto-provisioning standalone ARM64 Python..."
  mkdir -p /opt/python /tmp
  if command -v curl >/dev/null 2>&1; then
    PY_URL="https://github.com/indygreg/python-build-standalone/releases/download/20240224/cpython-3.11.8+20240224-aarch64-unknown-linux-gnu-install_only.tar.gz"
    ( curl -L -o /tmp/python.tar.gz "$PY_URL" ) & PID=$!
    mkdir -p /root/ucd/state
    TOTAL="$(curl -sIL "$PY_URL" 2>/dev/null | tr -d '\\r' | grep -i '^content-length:' | tail -1 | tr -dc '0-9')"
    while kill -0 $PID 2>/dev/null; do
      SIZE="$(stat -c %s /tmp/python.tar.gz 2>/dev/null || echo 0)"
      printf '{"label":"python","done":%s,"total":%s,"at":%s}\\n' "$SIZE" "\${TOTAL:-0}" "$(date +%s)" > /root/ucd/state/progress.json
      sleep 1
    done
    wait $PID || true
    rm -f /root/ucd/state/progress.json
  fi
  if [ -f /tmp/python.tar.gz ]; then
    tar -xzf /tmp/python.tar.gz -C /opt/ || true
    rm -f /tmp/python.tar.gz
  fi
  if [ -d /opt/python/lib ]; then
    cp -rf /opt/python/lib/* /usr/lib/ 2>/dev/null || true
    cp -rf /opt/python/lib/* /usr/local/lib/ 2>/dev/null || true
  fi
  if [ -f /opt/python/bin/python3.11 ]; then
    ln -sf /opt/python/bin/python3.11 /usr/bin/python3
    ln -sf /opt/python/bin/python3.11 /usr/local/bin/python3
  fi
fi

echo "$LOG Checking existing runtimes..."

if command -v python3 >/dev/null 2>&1 &&
   command -v node >/dev/null 2>&1 &&
   command -v git >/dev/null 2>&1; then
  echo "$LOG Runtimes already present in rootfs. Skipping apt-get install."
  mkdir -p /root/ucd/state
  touch "${BOOTSTRAP_MARKER}"
  exit 0
fi

if [ -f "${BOOTSTRAP_MARKER}" ] &&
   command -v python3 >/dev/null 2>&1 &&
   command -v node >/dev/null 2>&1 &&
   command -v npm >/dev/null 2>&1 &&
   command -v git >/dev/null 2>&1; then
  echo "$LOG Runtime installation already verified."
  exit 0
fi

export DEBIAN_FRONTEND=noninteractive

echo "$LOG Cleaning stale dpkg locks..."
rm -f /var/lib/dpkg/lock /var/lib/dpkg/lock-frontend /var/cache/apt/archives/lock

if ! command -v python3 >/dev/null 2>&1 || ! command -v git >/dev/null 2>&1; then
  echo "$LOG Installing required engine runtimes (Python, Git)..."
  apt-get update --option Acquire::Retries=2 --option Acquire::http::Timeout=10 || true
  apt-get install -y --no-install-recommends --option Acquire::Retries=2 --option Acquire::http::Timeout=10 python3 python3-pip python3-venv nodejs npm git curl ca-certificates xz-utils tar || true
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "$LOG ERROR: Python 3 is missing and could not be installed."
  exit 50
fi

if ! command -v git >/dev/null 2>&1; then
  echo "$LOG ERROR: Git is missing and could not be installed."
  exit 51
fi

echo "$LOG Writing completion marker..."
mkdir -p /root/ucd/state
touch "${BOOTSTRAP_MARKER}"

echo "$LOG Bootstrap completed successfully."
`;

let bootstrapPromise: Promise<string> | null = null;

async function run(command: string): Promise<string> {
  if (!NativeBridge?.runDebianCommand) {
    throw new Error('NativeBridge.runDebianCommand is unavailable.');
  }

  if (typeof command !== 'string' || !command.trim()) {
    throw new Error('[UCD] Refusing to execute an empty Debian command.');
  }

  const result = await NativeBridge.runDebianCommand(command);
  const rawOutput = result?.output ?? '';
  const cleanOut = rawOutput
    .split(/\r?\n/)
    .filter((line: string) => !line.startsWith('proot warning:'))
    .join('\n')
    .trim();

  if (result?.exitCode !== 0) {
    throw new Error(
      cleanOut ||
        `Debian command failed with exit code ${result?.exitCode}`,
    );
  }

  return rawOutput;
}

/**
 * Checks that the Debian environment has the required runtimes.
 * Does not install or modify packages.
 */
export async function verifyRuntimeBootstrap(): Promise<string> {
  const verificationCommand = `
    set -eu

    STATUS="/var/lib/dpkg/status"

    if [ ! -s "$STATUS" ]; then
      echo "[UCD VERIFY] dpkg status database is missing or empty."
      exit 1
    fi

    DPKG_COUNT="$(grep -c '^Package: dpkg$' "$STATUS" || true)"

    if [ "$DPKG_COUNT" != "1" ]; then
      echo "[UCD VERIFY] dpkg status database is inconsistent."
      exit 1
    fi

    test -f "${BOOTSTRAP_MARKER}"

    command -v python3 >/dev/null 2>&1
    command -v node >/dev/null 2>&1
    command -v npm >/dev/null 2>&1
    command -v git >/dev/null 2>&1
    command -v curl >/dev/null 2>&1

    python3 --version
    python3 -m pip --version
    node --version
    npm --version
    git --version
    curl --version

    echo "[UCD VERIFY] Runtime environment is ready."
  `;

  try {
    return await run(verificationCommand);
  } catch (error: any) {
    if (String(error).includes('inconsistent') || String(error).includes('dpkg')) {
      console.log('[UCD VERIFY] Dpkg inconsistency detected. Attempting automatic safe repair using status-old...');
      await repairDpkgDatabase();
      console.log('[UCD VERIFY] Dpkg repair completed. Re-running verification...');
      return run(verificationCommand);
    }
    throw error;
  }
}

/**
 * Creates and executes the bootstrap script inside Debian.
 * Safe to call more than once during the same app session.
 */
export async function ensureRuntimeBootstrap(): Promise<string> {
  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    // Fast path: if marker exists AND python3 and git are present, skip bootstrap!
    try {
      const checkResult = await run(`test -f ${BOOTSTRAP_MARKER} && command -v python3 && command -v git && echo "VALID" || echo "INVALID"`);
      if (checkResult.includes('VALID')) {
        return 'Bootstrap marker and runtimes verified.';
      } else {
        await run(`rm -f ${BOOTSTRAP_MARKER}`);
      }
    } catch (e) {
      await run(`rm -f ${BOOTSTRAP_MARKER}`);
    }

    const createScript = [
      'mkdir -p /root/ucd/bootstrap /root/ucd/state',
      `cat > ${BOOTSTRAP_SCRIPT_PATH} <<'UCD_BOOTSTRAP_EOF'`,
      BOOTSTRAP_SCRIPT,
      'UCD_BOOTSTRAP_EOF',
      `chmod 700 ${BOOTSTRAP_SCRIPT_PATH}`,
    ].join('\n');

    const creationOutput = await run(createScript);

    let executionOutput = '';
    try {
      executionOutput = await run(`sh ${BOOTSTRAP_SCRIPT_PATH}`);
    } catch (execError: any) {
      const errStr = String(execError);
      if (errStr.includes('exit code 50') || errStr.includes('Python 3 is missing')) {
        throw new Error('Python 3 is required for UCDProject engine analysis, but could not be automatically installed because no active internet connection was detected or package mirrors timed out. Please check your internet connection and try again.');
      }
      if (errStr.includes('exit code 51') || errStr.includes('Git is missing')) {
        throw new Error('Git is required for repository cloning, but could not be automatically installed because no active internet connection was detected. Please check your internet connection and try again.');
      }
      if (errStr.includes('exit code 20') || errStr.includes('dpkg record')) {
        console.log('[UCD BOOTSTRAP] Dpkg database corruption detected (exit 20). Automatically repairing via status-old...');
        await repairDpkgDatabase();
        console.log('[UCD BOOTSTRAP] Repair successful. Re-creating and re-running bootstrap script...');
        await run(createScript);
        executionOutput = await run(`sh ${BOOTSTRAP_SCRIPT_PATH}`);
      } else {
        throw execError;
      }
    }

    // Confirm that the installation actually passes verification.
    const verificationOutput = await verifyRuntimeBootstrap();

    return [creationOutput, executionOutput, verificationOutput]
      .filter(Boolean)
      .join('\n');
  })().catch(error => {
    bootstrapPromise = null;
    throw error;
  });

  return bootstrapPromise;
}

export function resetRuntimeBootstrap(): void {
  bootstrapPromise = null;
}
