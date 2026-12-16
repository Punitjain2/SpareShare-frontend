import {NativeModules} from 'react-native';

type DebianCommandResult = {
  output: string;
  exitCode: number;
};

type NativeBridgeType = {
  runDebianCommand: (
    command: string,
  ) => Promise<DebianCommandResult>;
  runDebianRecoveryCommand?: (
    command: string,
  ) => Promise<DebianCommandResult>;
};

const NativeBridge =
  NativeModules.NativeBridge as NativeBridgeType;

async function runScript(script: string): Promise<string> {
  const bridgeFn =
    NativeBridge?.runDebianRecoveryCommand ||
    NativeBridge?.runDebianCommand;

  if (!bridgeFn) {
    throw new Error('NativeBridge Debian command/recovery method is unavailable.');
  }

  const wrappedCommand = [
    'mkdir -p /root/ucd/state /tmp',
    "cat << 'UCD_RECOVERY_EOF' > /tmp/ucd-recovery.sh",
    script,
    'UCD_RECOVERY_EOF',
    'chmod 700 /tmp/ucd-recovery.sh',
    'sh /tmp/ucd-recovery.sh',
    'rm -f /tmp/ucd-recovery.sh',
  ].join('\n');

  const result = await bridgeFn(wrappedCommand);
  const rawOutput = result?.output ?? '';
  const cleanOut = rawOutput
    .split(/\r?\n/)
    .filter(line => !line.startsWith('proot warning:'))
    .join('\n')
    .trim();

  if (result?.exitCode !== 0) {
    throw new Error(
      cleanOut || `Debian command failed with exit code ${result?.exitCode}`,
    );
  }

  return rawOutput;
}

/**
 * Checks status-old without modifying the active dpkg database.
 * The candidate is tested using a temporary dpkg admin directory.
 */
export async function diagnoseDpkgRecovery(): Promise<string> {
  const script = String.raw`
set -eu

STATUS_OLD="/var/lib/dpkg/status-old"
CHECK_DIR="/tmp/ucd-dpkg-recovery-check-$$"

cleanup() {
  rm -rf "$CHECK_DIR"
}
trap cleanup EXIT

echo "[UCD RECOVERY] Checking Debian dpkg database..."
echo "[UCD RECOVERY] Checking status-old..."

if [ ! -s "$STATUS_OLD" ]; then
  echo "[UCD RECOVERY] ERROR: status-old is missing or empty."
  exit 20
fi

mkdir -p "$CHECK_DIR"

# Sanitize and deduplicate status-old into the check directory status file
awk '
BEGIN {
  RS = ""
  FS = "\n"
}
{
  pkg = ""
  has_dpkg = 0
  is_installed = 0
  for (i = 1; i <= NF; i++) {
    if ($i ~ /^Package: /) {
      pkg = substr($i, 10)
    }
    if ($i == "Package: dpkg") {
      has_dpkg = 1
    }
    if ($i == "Status: install ok installed") {
      is_installed = 1
    }
  }

  if (has_dpkg) {
    if (is_installed || !dpkg_stanza) {
      dpkg_stanza = $0
    }
  } else if (pkg != "") {
    packages[pkg] = $0
  }
}
END {
  for (p in packages) {
    print packages[p]
    print ""
  }
  if (dpkg_stanza != "") {
    print dpkg_stanza
    print ""
  }
}
' "$STATUS_OLD" > "$CHECK_DIR/status"

# Extract the dpkg package record for validation
awk '
BEGIN {
  RS = ""
  FS = "\n"
}
{
  found = 0
  for (i = 1; i <= NF; i++) {
    if ($i == "Package: dpkg") {
      found = 1
    }
  }
  if (found) {
    count++
    print $0
  }
}
END {
  if (count != 1) {
    print "[UCD RECOVERY] ERROR: expected exactly one dpkg record; found " count "." > "/dev/stderr"
    exit 21
  }
}
' "$CHECK_DIR/status" > "$CHECK_DIR/dpkg-record"

if ! grep -q '^Architecture: ' "$CHECK_DIR/dpkg-record"; then
  echo "[UCD RECOVERY] ERROR: dpkg record has no Architecture field."
  exit 22
fi

if ! grep -q '^Version: ' "$CHECK_DIR/dpkg-record"; then
  echo "[UCD RECOVERY] ERROR: dpkg record has no Version field."
  exit 23
fi

if ! grep -q '^Status: install ok installed$' "$CHECK_DIR/dpkg-record"; then
  echo "[UCD RECOVERY] ERROR: dpkg record is not marked as installed."
  exit 24
fi

echo "[UCD RECOVERY] Parsing the sanitized backup..."

if ! dpkg-query --admindir="$CHECK_DIR" -W >/dev/null 2>&1; then
  echo "[UCD RECOVERY] ERROR: dpkg-query cannot parse sanitized status-old."
  exit 25
fi

echo "[UCD RECOVERY] status-old sanitization and validation passed."
echo "[UCD RECOVERY] Exactly one dpkg record confirmed."
echo "UCD_RECOVERY_VALID=YES"
`;

  return runScript(script);
}

/**
 * Restores status-old only after validating it again.
 * Makes timestamped backups before replacing the active status file.
 */
export async function repairDpkgDatabase(): Promise<string> {
  const script = String.raw`
set -eu

DPKG_DIR="/var/lib/dpkg"
STATUS="$DPKG_DIR/status"
STATUS_OLD="$DPKG_DIR/status-old"
CHECK_DIR="/tmp/ucd-dpkg-recovery-check-$$"

cleanup() {
  rm -rf "$CHECK_DIR"
}
trap cleanup EXIT

echo "[UCD RECOVERY] Starting safe dpkg repair with sanitization..."

if [ ! -s "$STATUS" ]; then
  echo "[UCD RECOVERY] ERROR: active status file is missing or empty."
  exit 30
fi

if [ ! -s "$STATUS_OLD" ]; then
  echo "[UCD RECOVERY] ERROR: status-old is missing or empty."
  exit 31
fi

mkdir -p "$CHECK_DIR"

# Sanitize and deduplicate status-old into check directory
awk '
BEGIN {
  RS = ""
  FS = "\n"
}
{
  pkg = ""
  has_dpkg = 0
  is_installed = 0
  for (i = 1; i <= NF; i++) {
    if ($i ~ /^Package: /) {
      pkg = substr($i, 10)
    }
    if ($i == "Package: dpkg") {
      has_dpkg = 1
    }
    if ($i == "Status: install ok installed") {
      is_installed = 1
    }
  }

  if (has_dpkg) {
    if (is_installed || !dpkg_stanza) {
      dpkg_stanza = $0
    }
  } else if (pkg != "") {
    packages[pkg] = $0
  }
}
END {
  for (p in packages) {
    print packages[p]
    print ""
  }
  if (dpkg_stanza != "") {
    print dpkg_stanza
    print ""
  }
}
' "$STATUS_OLD" > "$CHECK_DIR/status"

awk '
BEGIN {
  RS = ""
  FS = "\n"
}
{
  found = 0
  for (i = 1; i <= NF; i++) {
    if ($i == "Package: dpkg") {
      found = 1
    }
  }
  if (found) {
    count++
    print $0
  }
}
END {
  if (count != 1) {
    print "[UCD RECOVERY] ERROR: expected exactly one dpkg record; found " count "." > "/dev/stderr"
    exit 32
  }
}
' "$CHECK_DIR/status" > "$CHECK_DIR/dpkg-record"

grep -q '^Architecture: ' "$CHECK_DIR/dpkg-record" || {
  echo "[UCD RECOVERY] ERROR: missing Architecture field."
  exit 33
}

grep -q '^Version: ' "$CHECK_DIR/dpkg-record" || {
  echo "[UCD RECOVERY] ERROR: missing Version field."
  exit 34
}

grep -q '^Status: install ok installed$' "$CHECK_DIR/dpkg-record" || {
  echo "[UCD RECOVERY] ERROR: dpkg is not marked as installed."
  exit 35
}

if ! dpkg-query --admindir="$CHECK_DIR" -W >/dev/null 2>&1; then
  echo "[UCD RECOVERY] ERROR: sanitized candidate failed full database validation."
  exit 36
fi

echo "[UCD RECOVERY] Candidate sanitization validation passed."

STAMP="$(date +%s)-$$"
ACTIVE_BACKUP="$DPKG_DIR/status.ucd-backup-$STAMP"
OLD_BACKUP="$DPKG_DIR/status-old.ucd-backup-$STAMP"

cp -p "$STATUS" "$ACTIVE_BACKUP"
cp -p "$STATUS_OLD" "$OLD_BACKUP"

echo "[UCD RECOVERY] Active database backed up."

CANDIDATE="$DPKG_DIR/status.ucd-candidate-$STAMP"
cp -p "$CHECK_DIR/status" "$CANDIDATE"

if ! mv -f "$CANDIDATE" "$STATUS"; then
  rm -f "$CANDIDATE"
  echo "[UCD RECOVERY] ERROR: could not replace active status file."
  exit 37
fi

if ! dpkg-query --admindir="$DPKG_DIR" -W >/dev/null 2>&1; then
  echo "[UCD RECOVERY] ERROR: restored database failed validation."
  echo "[UCD RECOVERY] Restoring previous active database..."
  cp -p "$ACTIVE_BACKUP" "$DPKG_DIR/status"
  exit 38
fi

echo "[UCD RECOVERY] Active dpkg database successfully repaired and sanitized."
echo "[UCD RECOVERY] Backup: $ACTIVE_BACKUP"

echo "[UCD RECOVERY] Cleaning stale dpkg locks..."
rm -f /var/lib/dpkg/lock /var/lib/dpkg/lock-frontend /var/cache/apt/archives/lock

dpkg --audit || true

echo "UCD_RECOVERY_REPAIRED=YES"
`;

  return runScript(script);
}
