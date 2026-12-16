import {apiRequest} from './apiClient';

/* ============================================================
   Hosting API: devices, servers, deployments, logs, environment
   variables, backups, failover and notifications.

   Every function maps to one backend endpoint and returns the
   payload already unwrapped from {success, data}.
   ============================================================ */

/* ---------- Types */

export type DeviceStatus = 'online' | 'offline' | 'pending' | 'disabled';

export type Device = {
  id: string;
  deviceId: string;
  name: string;
  deviceType: string;
  manufacturer?: string;
  model?: string;
  architecture?: string;
  agentVersion?: string;
  status: DeviceStatus;
  lastSeenAt: string | null;
  agentProvisioned?: boolean;
  serverCount?: number;
  metrics?: {
    cpuPercent?: number;
    memoryUsedMb?: number;
    memoryTotalMb?: number;
    diskUsedMb?: number;
    diskTotalMb?: number;
    batteryPercent?: number;
  };
};

export type AssignedDevice = Device & {
  role: 'primary' | 'standby';
  priority: number;
  assignmentStatus: string;
  isActiveDevice: boolean;
};

export type ServerStatus =
  | 'creating'
  | 'stopped'
  | 'starting'
  | 'running'
  | 'stopping'
  | 'failed'
  | 'deleted';

export type Server = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  status: ServerStatus;
  desiredState: 'running' | 'stopped';
  port?: number;
  monitoringEnabled: boolean;
  activeDeviceId: string | null;
  currentDeploymentId: string | null;
  repository?: {
    provider?: string;
    repositoryUrl?: string;
    fullName?: string;
    branch?: string;
    autoDeploy?: boolean;
    isPrivate?: boolean;
  };
  build?: {
    rootDirectory?: string;
    installCommand?: string;
    buildCommand?: string;
    startCommand?: string;
    healthCheckPath?: string;
  };
  runtime?: {
    language?: string;
    framework?: string;
    packageManager?: string;
    port?: number;
  };
};

export type DeploymentStatus =
  | 'queued'
  | 'cloning'
  | 'detecting'
  | 'installing_runtime'
  | 'installing_dependencies'
  | 'building'
  | 'starting'
  | 'running'
  | 'failed'
  | 'cancelled'
  | 'superseded';

export type Deployment = {
  deploymentId: string;
  status: DeploymentStatus;
  trigger: string;
  isActive: boolean;
  source: {
    type: 'git' | 'backup';
    fullName?: string;
    branch?: string;
    commitSha?: string;
    backupId?: string;
  };
  device: {id: string; name?: string};
  steps: {
    name: string;
    status: 'running' | 'completed' | 'failed';
    message?: string;
    startedAt?: string;
    finishedAt?: string;
  }[];
  detection: {
    language?: string;
    framework?: string;
    packageManager?: string;
    startCommand?: string;
    notes?: string[];
  } | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
};

export type ServerOverview = {
  server: Server;
  permanentUrl: string;
  endpoint: {isActive: boolean; routingMode: 'proxy' | 'redirect'};
  runtime: {
    applicationStatus: string;
    tunnelStatus: string;
    tunnelUrl: string | null;
    lastHeartbeatAt: string | null;
    lastFailureType: string;
    consecutiveFailures: number;
    recoveryStatus: string;
    lastError: string | null;
  };
  metrics: {
    health: string;
    cpu?: {usagePercent?: number};
    memory?: {usageMb?: number; totalMb?: number; usagePercent?: number};
    uptimeSeconds?: number;
    traffic: {
      totalRequests: number;
      successfulRequests: number;
      failedRequests: number;
      bytesIn: number;
      bytesOut: number;
      averageResponseTimeMs: number;
    };
  } | null;
  latestDeployment: Deployment | null;
  devices: AssignedDevice[];
  lastBackup: {backupId: string; sizeBytes: number; completedAt: string} | null;
};

export type LogStream = 'app' | 'build' | 'tunnel' | 'agent';

export type LogLine = {
  id: string;
  stream: LogStream;
  level: 'info' | 'warn' | 'error';
  message: string;
  ts: string;
  deploymentId: string | null;
};

export type EnvTarget = 'file' | 'process' | 'both';

export type EnvVariable = {
  key: string;
  value: string;
  target: EnvTarget;
  isConfigured?: boolean;
};

export type Backup = {
  backupId: string;
  status: 'pending' | 'uploading' | 'completed' | 'failed' | 'deleted';
  trigger: 'manual' | 'scheduled';
  sizeBytes: number;
  commitSha: string | null;
  error: string | null;
  device: {id: string; name?: string};
  createdAt: string;
  completedAt: string | null;
};

export type BackupSettings = {
  enabled: boolean;
  intervalHours: number;
  retentionCount: number;
  lastBackupAt: string | null;
};

export type FailoverEvent = {
  _id: string;
  trigger: 'automatic' | 'manual';
  reason?: string;
  strategy: 'backup' | 'git';
  status: 'deploying' | 'awaiting_tunnel' | 'completed' | 'failed';
  error?: string;
  fromDeviceId: {_id: string; name: string} | null;
  toDeviceId: {_id: string; name: string} | null;
  startedAt: string;
  completedAt?: string;
};

export type AppNotification = {
  id: string;
  type: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
  title: string;
  message: string;
  serverId: string | null;
  deviceId: string | null;
  read: boolean;
  createdAt: string;
};

export type DashboardSummary = {
  servers: {
    total: number;
    running: number;
    stopped: number;
    failed: number;
    items: {
      id: string;
      name: string;
      slug: string;
      status: ServerStatus;
      desiredState: string;
      port: number | null;
      runtime: string | null;
      tunnelStatus: string;
      health: string;
      totalRequests: number;
    }[];
  };
  devices: {total: number; online: number; offline: number};
  deployments: {total: number};
  tunnels: {connected: number};
  notifications: {unread: number};
};

/* ---------- Dashboard */

export const getDashboardSummary = async (): Promise<DashboardSummary> =>
  (await apiRequest('/dashboard/summary')).data;

/* ---------- Devices */

export const listDevices = async (): Promise<Device[]> =>
  (await apiRequest('/devices')).data.devices;

export const renameDevice = async (deviceId: string, name: string) =>
  (await apiRequest(`/devices/${deviceId}`, {method: 'PATCH', body: {name}}))
    .data.device as Device;

export const removeDevice = async (deviceId: string) =>
  apiRequest(`/devices/${deviceId}`, {method: 'DELETE'});

export const provisionAgentToken = async (
  deviceId: string,
): Promise<{deviceId: string; agentToken: string}> =>
  (await apiRequest(`/devices/${deviceId}/agent-token`, {method: 'POST'}))
    .data;

/* ---------- Servers */

export type CreateServerInput = {
  name: string;
  description?: string;
  port?: number;
  deviceId?: string;
  repository?: {
    provider?: 'github' | 'other';
    fullName?: string;
    repositoryUrl?: string;
    branch?: string;
    autoDeploy?: boolean;
  };
  build?: Server['build'];
};

export const createServer = async (
  input: CreateServerInput,
): Promise<{server: Server; permanentUrl: string}> =>
  (await apiRequest('/server', {method: 'POST', body: input})).data;

export const updateServer = async (
  serverId: string,
  changes: Partial<CreateServerInput>,
): Promise<Server> =>
  (await apiRequest(`/server/${serverId}`, {method: 'PUT', body: changes}))
    .data.server;

export const deleteServer = async (serverId: string) =>
  apiRequest(`/server/${serverId}`, {method: 'DELETE'});

export const getServerOverview = async (
  serverId: string,
): Promise<ServerOverview> =>
  (await apiRequest(`/server/${serverId}/overview`)).data;

export const sendServerAction = async (
  serverId: string,
  action: 'start' | 'stop' | 'restart',
): Promise<{desiredState: string; deviceOnline: boolean}> =>
  (
    await apiRequest(`/server/${serverId}/actions`, {
      method: 'POST',
      body: {action},
    })
  ).data;

export const setMonitoring = async (serverId: string, enabled: boolean) =>
  apiRequest(`/server/${serverId}/monitoring`, {
    method: 'PATCH',
    body: {monitoringEnabled: enabled},
  });

/* ---------- Device assignment and failover */

export const assignDevice = async (
  serverId: string,
  deviceId: string,
  role?: 'primary' | 'standby',
) =>
  apiRequest(`/server/${serverId}/devices`, {
    method: 'POST',
    body: {deviceId, ...(role ? {role} : {})},
  });

export const unassignDevice = async (serverId: string, deviceId: string) =>
  apiRequest(`/server/${serverId}/devices/${deviceId}`, {method: 'DELETE'});

export const getFailover = async (
  serverId: string,
): Promise<{
  enabled: boolean;
  lastFailoverAt: string | null;
  standbyReady: {id: string; name: string}[];
  events: FailoverEvent[];
}> => (await apiRequest(`/server/${serverId}/failover`)).data;

export const triggerFailover = async (
  serverId: string,
  targetDeviceId: string,
) =>
  apiRequest(`/server/${serverId}/failover`, {
    method: 'POST',
    body: {targetDeviceId},
  });

export const setFailoverEnabled = async (serverId: string, enabled: boolean) =>
  apiRequest(`/server/${serverId}/failover/settings`, {
    method: 'PATCH',
    body: {enabled},
  });

/* ---------- Deployments */

const newIdempotencyKey = () =>
  `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/* The idempotency key makes a retried tap or a retried request return
   the deployment that was already created instead of a second one. */
export const startDeployment = async (
  serverId: string,
  options: {branch?: string; commitSha?: string; deviceId?: string} = {},
  idempotencyKey: string = newIdempotencyKey(),
): Promise<Deployment> =>
  (
    await apiRequest(`/server/${serverId}/deployments`, {
      method: 'POST',
      body: options,
      headers: {'Idempotency-Key': idempotencyKey},
    })
  ).data.deployment;

export const listDeployments = async (
  serverId: string,
  limit = 20,
): Promise<Deployment[]> =>
  (await apiRequest(`/server/${serverId}/deployments?limit=${limit}`)).data
    .deployments;

export const getDeployment = async (
  serverId: string,
  deploymentId: string,
): Promise<Deployment> =>
  (await apiRequest(`/server/${serverId}/deployments/${deploymentId}`)).data
    .deployment;

export const cancelDeployment = async (
  serverId: string,
  deploymentId: string,
) =>
  apiRequest(`/server/${serverId}/deployments/${deploymentId}/cancel`, {
    method: 'POST',
  });

export const rollbackDeployment = async (
  serverId: string,
  deploymentId: string,
): Promise<Deployment> =>
  (
    await apiRequest(
      `/server/${serverId}/deployments/${deploymentId}/rollback`,
      {method: 'POST'},
    )
  ).data.deployment;

/* ---------- Logs */

export const getLogs = async (
  serverId: string,
  options: {
    stream?: LogStream;
    after?: string;
    before?: string;
    limit?: number;
    deploymentId?: string;
  } = {},
): Promise<{
  logs: LogLine[];
  nextCursor: string | null;
  previousCursor: string | null;
}> => {
  const query = Object.entries(options)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');

  return (await apiRequest(`/server/${serverId}/logs${query ? `?${query}` : ''}`))
    .data;
};

/* ---------- Environment variables */

export const getEnvironment = async (
  serverId: string,
): Promise<{revision: number; variables: EnvVariable[]}> =>
  (await apiRequest(`/server-env/${serverId}`)).data;

/* Saving also queues a sync to the hosting devices. */
export const saveEnvironment = async (
  serverId: string,
  variables: {key: string; value: string; target: EnvTarget}[],
): Promise<{revision: number; syncQueuedDevices: number}> =>
  (
    await apiRequest(`/server-env/${serverId}`, {
      method: 'PUT',
      body: {variables},
    })
  ).data;

export const deleteEnvironmentVariable = async (
  serverId: string,
  key: string,
) =>
  apiRequest(`/server-env/${serverId}/${encodeURIComponent(key)}`, {
    method: 'DELETE',
  });

export const syncEnvironment = async (serverId: string) =>
  apiRequest(`/server-env/${serverId}/sync`, {method: 'POST'});

/* ---------- Backups */

export const listBackups = async (
  serverId: string,
): Promise<{settings: BackupSettings; backups: Backup[]}> =>
  (await apiRequest(`/server/${serverId}/backups`)).data;

export const createBackup = async (serverId: string): Promise<Backup> =>
  (await apiRequest(`/server/${serverId}/backups`, {method: 'POST'})).data
    .backup;

export const updateBackupSettings = async (
  serverId: string,
  settings: Partial<Omit<BackupSettings, 'lastBackupAt'>>,
) =>
  apiRequest(`/server/${serverId}/backups/settings`, {
    method: 'PATCH',
    body: settings,
  });

export const deleteBackup = async (serverId: string, backupId: string) =>
  apiRequest(`/server/${serverId}/backups/${backupId}`, {method: 'DELETE'});

export const restoreBackup = async (
  serverId: string,
  backupId: string,
  deviceId?: string,
): Promise<Deployment> =>
  (
    await apiRequest(`/server/${serverId}/backups/${backupId}/restore`, {
      method: 'POST',
      body: deviceId ? {deviceId} : {},
    })
  ).data.deployment;

/* ---------- Notifications */

export const listNotifications = async (
  options: {unread?: boolean; before?: string} = {},
): Promise<{
  unread: number;
  notifications: AppNotification[];
  nextCursor: string | null;
}> => {
  const query = [
    options.unread ? 'unread=true' : '',
    options.before ? `before=${options.before}` : '',
  ]
    .filter(Boolean)
    .join('&');

  return (await apiRequest(`/notifications${query ? `?${query}` : ''}`)).data;
};

export const markNotificationRead = async (id: string) =>
  apiRequest(`/notifications/${id}/read`, {method: 'POST'});

export const markAllNotificationsRead = async () =>
  apiRequest('/notifications/read-all', {method: 'POST'});

export const deleteNotification = async (id: string) =>
  apiRequest(`/notifications/${id}`, {method: 'DELETE'});
