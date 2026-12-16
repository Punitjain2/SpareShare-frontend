import {useEffect, useRef, useState} from 'react';
import {NativeModules} from 'react-native';
import {getFreshAccessToken} from '../services/apiClient';
import {ensureRuntimeBootstrap} from '../services/bootstrapManager';
import {verifyRuntimeBootstrap} from '../services/bootstrapManager';
import {repairDpkgDatabase} from '../services/dpkgRecoveryManager';


const {NativeBridge} = NativeModules;

/* ============================================================
   All native Linux environment logic lives here.
   Screens only render what this hook reports.
   ============================================================ */

export type CheckStatus = 'pass' | 'fail' | 'checking';

// export type DeviceInfo = {
//   androidVersion?: string;
//   sdkVersion?: number | string;
//   architecture?: string;
//   totalRam?: string;
//   availableRam?: string;
//   totalStorage?: string;
//   availableStorage?: string;
// };

export type DeviceInfo = {
  androidId?: string;
  manufacturer?: string;
  brand?: string;
  model?: string;
  device?: string;
  androidVersion?: string;
  sdkVersion?: number | string;
  architecture?: string;
  abis?: string;
  totalRam?: string;
  availableRam?: string;
  totalStorage?: string;
  availableStorage?: string;
  appVersion?: string;
};

export type CheckResult = {
  name: string;
  description: string;
  status: CheckStatus;
  value: string;
};

export const useLinuxEnvironment = () => {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [compatible, setCompatible] = useState<boolean | null>(null);

  const [linuxReady, setLinuxReady] = useState(false);
  // True once the first native readiness check has completed,
  // so callers can tell "not ready" apart from "not checked yet".
  const [envStatusKnown, setEnvStatusKnown] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [setupStatus, setSetupStatus] = useState('Not installed');
  const [setupMessage, setSetupMessage] = useState(
    'Debian will be downloaded and configured on this device.',
  );

  const [terminalRunning, setTerminalRunning] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState('');

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    checkExistingEnvironment();
    loadDeviceInfo();

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }

      try {
        NativeBridge?.stopRealTerminal?.();
      } catch (error) {
        console.log('Terminal cleanup error:', error);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


/* Reads RAM, storage and model for the dashboard. The scan also
   fills these in, but the scan only runs during first-time setup,
   so without this the dashboard has nothing to show after a restart. */
const loadDeviceInfo = async () => {
  try {
    if (!NativeBridge?.getDeviceInfo) {
      return;
    }
    const info: DeviceInfo = await NativeBridge.getDeviceInfo();
    setDeviceInfo(current => current ?? info);
  } catch (error) {
    console.log('Device info could not be read:', error);
  }
};

const checkExistingEnvironment = async () => {
  try {
    const ready = !!(
      await NativeBridge?.isLinuxEnvironmentReady?.()
    );

    if (!ready) {
      setLinuxReady(false);
      setSetupStatus('Not installed');
      setSetupMessage('Debian is not installed yet.');
      return;
    }

    setSetupStatus('Verifying development environment');
    setSetupMessage(
      'Checking Python, Node.js, npm and Git...',
    );

    try {
      await verifyRuntimeBootstrap();

      setLinuxReady(true);
      setSetupStatus('Environment ready');
      setSetupMessage(
        'Debian and development runtimes are installed and verified.',
      );
    } catch (error: any) {
      const errStr = String(error);

      // If dpkg is explicitly inconsistent / corrupted, try auto-repair first
      if (errStr.includes('inconsistent') || errStr.includes('dpkg record') || errStr.includes('exit code 20')) {
        try {
          console.log('[UCD ENVIRONMENT] Dpkg inconsistency detected. Auto-repairing...');
          await repairDpkgDatabase();
          await ensureRuntimeBootstrap();
          setLinuxReady(true);
          setSetupStatus('Environment ready');
          setSetupMessage('Debian and development runtimes are installed and verified.');
          return;
        } catch (repairError) {
          console.log('[UCD ENVIRONMENT] Auto-repair failed:', repairError);
        }
      }

      // Otherwise, the environment is installed but needs initial runtime bootstrap (first run)
      try {
        console.log('[UCD ENVIRONMENT] Running initial runtime bootstrap...');
        setSetupStatus('Preparing development runtime');
        setSetupMessage('Installing Python, Node.js, npm, and Git. This may take several minutes...');
        await ensureRuntimeBootstrap();
        setLinuxReady(true);
        setSetupStatus('Environment ready');
        setSetupMessage('Debian and development runtimes are installed and verified.');
        return;
      } catch (bootstrapError: any) {
        console.log('[UCD ENVIRONMENT] Auto-bootstrap failed:', bootstrapError);

        // If bootstrap failed due to dpkg inconsistency, try repair + bootstrap once more
        if (String(bootstrapError).includes('dpkg') || String(bootstrapError).includes('exit code 20')) {
          try {
            await repairDpkgDatabase();
            await ensureRuntimeBootstrap();
            setLinuxReady(true);
            setSetupStatus('Environment ready');
            setSetupMessage('Debian and development runtimes are installed and verified.');
            return;
          } catch (e) {
            // fall through
          }
        }

        setLinuxReady(false);
        setSetupStatus('Installation failed');
        setSetupMessage(String(bootstrapError));
        return;
      }

      setLinuxReady(false);
      setSetupStatus('Debian database recovery required');
      setSetupMessage(
        `Runtime verification failed. Diagnose the existing Debian installation before continuing. ${errStr}`,
      );

      console.error('[UCD RECOVERY REQUIRED]', error);
    }
  } catch (error) {
    console.error('[UCD ENVIRONMENT CHECK]', error);
    setLinuxReady(false);
    setSetupStatus('Environment needs repair');
    setSetupMessage(String(error));
  } finally {
    setEnvStatusKnown(true);
  }
};


  const runDeviceScan = async (): Promise<DeviceInfo | null> => {
    if (checking) {
      return null;
    }

    setChecking(true);
    setChecked(false);
    setCompatible(null);
    setDeviceInfo(null);
    setChecks([]);

    try {
      if (!NativeBridge?.getDeviceInfo) {
        throw new Error('Native device information module is unavailable.');
      }

      const info: DeviceInfo = await NativeBridge.getDeviceInfo();
      console.log('Complete native device info:', JSON.stringify(info));
      console.log('Native Android ID:', JSON.stringify(info.androidId));

      setDeviceInfo(info);

      const nextChecks: CheckResult[] = [];

      const architecture = info.architecture || 'Unknown';
      const architectureOK =
        architecture.includes('arm64') || architecture.includes('aarch64');

      nextChecks.push({
        name: 'Processor architecture',
        description: 'Checks whether this build supports the device.',
        status: architectureOK ? 'pass' : 'fail',
        value: architecture,
      });

      nextChecks.push({
        name: 'Android version',
        description: 'Android version and SDK information.',
        status: info.androidVersion && info.sdkVersion ? 'pass' : 'fail',
        value: info.androidVersion
          ? `Android ${info.androidVersion} · SDK ${info.sdkVersion ?? 'Unknown'}`
          : 'Unable to read Android version',
      });

      const availableRam = parseFloat(info.availableRam || '');
      const ramOK = Number.isFinite(availableRam) && availableRam >= 0.5;

      nextChecks.push({
        name: 'Available RAM',
        description: 'Checks currently available memory.',
        status: ramOK ? 'pass' : 'fail',
        value: info.availableRam
          ? `${info.availableRam} available · ${info.totalRam || 'Total unknown'} total`
          : 'Unable to read available RAM',
      });

      const availableStorage = parseFloat(info.availableStorage || '');
      const storageOK =
        Number.isFinite(availableStorage) && availableStorage >= 5;

      nextChecks.push({
        name: 'Available storage',
        description: 'At least 5 GB free is recommended for setup.',
        status: storageOK ? 'pass' : 'fail',
        value: info.availableStorage
          ? `${info.availableStorage} available · ${info.totalStorage || 'Total unknown'} total`
          : 'Unable to read available storage',
      });

      let prootOK = false;

      try {
        prootOK = !!(await NativeBridge?.checkProotFiles?.());
      } catch (error) {
        console.log('PRoot check failed:', error);
      }

      nextChecks.push({
        name: 'PRoot components',
        description: 'Checks the native Linux compatibility files.',
        status: prootOK ? 'pass' : 'fail',
        value: prootOK ? 'Required files found' : 'Required files missing',
      });

      let ptyOK = false;

      try {
        if (NativeBridge?.checkPtyBridge) {
          ptyOK = !!(await NativeBridge.checkPtyBridge());
        } else {
          ptyOK = false;
        }
      } catch (error) {
        console.log('PTY check failed:', error);
      }

      nextChecks.push({
        name: 'Terminal support',
        description: 'Checks the native PTY terminal bridge.',
        status: ptyOK ? 'pass' : 'fail',
        value: ptyOK
          ? 'Terminal bridge available'
          : 'Terminal bridge not verified',
      });

      // Debian is a setup state, not a device compatibility requirement.
      let debianOK = false;

      try {
        debianOK = !!(await NativeBridge?.isLinuxEnvironmentReady?.());
      } catch (error) {
        console.log('Debian readiness check failed:', error);
      }

      setLinuxReady(debianOK);
      setSetupStatus(debianOK ? 'Environment ready' : 'Not installed');

      nextChecks.push({
        name: 'Debian environment',
        description: 'Checks whether Debian is already installed.',
        status: debianOK ? 'pass' : 'fail',
        value: debianOK ? 'Installed' : 'Not installed yet',
      });

      const deviceCompatible =
        architectureOK && ramOK && storageOK && prootOK && ptyOK;

      setChecks(nextChecks);
      setCompatible(deviceCompatible);
      setChecked(true);

      return info;
    } catch (error) {
      console.log('Device configuration error:', error);

      setChecks([
        {
          name: 'Device configuration',
          description: 'Reads device information from Android.',
          status: 'fail',
          value: String(error),
        },
      ]);

      setCompatible(false);
      setChecked(true);

      return null;
    } finally {
      setChecking(false);
    }
  };

  const installLinux = async () => {
    if (installing) {
      return;
    }

    setInstalling(true);
    setSetupStatus('Preparing installation');
    setSetupMessage('Preparing private storage for Debian...');

    try {
      if (!NativeBridge?.createLinuxEnvironment) {
        throw new Error('Linux installer is unavailable.');
      }

      setSetupStatus('Installing Debian');
      setSetupMessage(
        'Downloading, verifying and extracting the Debian environment. Keep the app open.',
      );

      const token = await getFreshAccessToken();

      if (!token) {
        throw new Error('Access token missing. Please log in again.');
      }

      const result = await NativeBridge.createLinuxEnvironment(token);

      if (!result?.success) {
        throw new Error(result?.message || 'Installation failed.');
      }

      // Recheck the native readiness result instead of trusting
      // the installer response alone.
      // Verify that Debian installation completed successfully.
      const ready = !!(await NativeBridge?.isLinuxEnvironmentReady?.());

      if (!ready) {
        throw new Error(
          'Installation finished, but the environment did not pass its readiness check.',
        );
      }

      // Bootstrap the development runtime.
      setSetupStatus('Preparing development runtime');

      setSetupMessage(
        'Installing Python, Node.js, npm, Git and required system tools. This may take several minutes. Keep the app open.',
      );

      const bootstrapOutput = await ensureRuntimeBootstrap();

      console.log('[UCD BOOTSTRAP OUTPUT]', bootstrapOutput);

      // Only mark the environment ready after runtime bootstrap succeeds.
      setLinuxReady(true);
      setSetupStatus('Environment ready');

      setSetupMessage(
        'Debian and development runtimes are installed and verified. You can now open your Linux terminal.',
      );
    } catch (error) {
      console.log('Linux installation error:', error);
      setLinuxReady(false);
      setSetupStatus('Installation failed');
      setSetupMessage(String(error));
    } finally {
      setInstalling(false);
    }
  };

  const startTerminal = async () => {
    try {
      if (!linuxReady) {
        setTerminalOutput(
          'Linux environment is not ready. Complete setup first.\n',
        );
        return;
      }

      if (!NativeBridge?.startRealTerminal) {
        throw new Error('Native terminal bridge is unavailable.');
      }

      setTerminalOutput('Starting Debian terminal...\n');

      const result = await NativeBridge.startRealTerminal();

      if (result?.success === false) {
        throw new Error(result.message || 'Terminal could not start.');
      }

      setTerminalRunning(true);
      setTerminalOutput(
        'Debian terminal started.\nType a Linux command and press Enter.\n\n',
      );

      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }

      pollingRef.current = setInterval(async () => {
        try {
          const output = await NativeBridge?.readTerminalOutput?.();

          if (output) {
            setTerminalOutput(previous => previous + output);
          }
        } catch (error) {
          console.log('Terminal read error:', error);
        }
      }, 100);
    } catch (error) {
      setTerminalRunning(false);
      setTerminalOutput(`Terminal error:\n${String(error)}\n`);
    }
  };

  const stopTerminal = async () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }

    try {
      await NativeBridge?.stopRealTerminal?.();
    } catch (error) {
      console.log('Terminal stop error:', error);
    }

    setTerminalRunning(false);
  };

  // Raw write to the pty. Used for commands and control characters.
  const writeTerminal = async (input: string) => {
    try {
      if (terminalRunning) {
        await NativeBridge?.writeTerminalInput?.(input);
      }
    } catch (error) {
      setTerminalOutput(previous => previous + `\n${String(error)}\n`);
    }
  };

  return {
    deviceInfo,
    checks,
    checking,
    checked,
    compatible,
    linuxReady,
    envStatusKnown,
    installing,
    setupStatus,
    setupMessage,
    terminalRunning,
    terminalOutput,
    checkExistingEnvironment,
    runDeviceScan,
    installLinux,
    startTerminal,
    stopTerminal,
    writeTerminal,
  };
};

export default useLinuxEnvironment;
