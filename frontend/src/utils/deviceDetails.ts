import DeviceInfo from 'react-native-device-info';

/* ============================================================
   deviceDetails

   One async call that returns every identity and capacity
   field the dashboard shows. Backed by react-native-device-info
   (native module: install and rebuild once).

   Note: free SYSTEM RAM is not exposed by the library. Total
   RAM is. If the native scan supplies free RAM, pass it in
   through the deviceInfo prop and the dashboard will show it.
   ============================================================ */

export type DeviceDetails = {
  androidId: string;
  manufacturer: string;
  model: string;
  osName: string;
  osVersion: string;
  appVersion: string;
  architecture: string;
  totalRamBytes: number;
  totalStorageBytes: number;
  freeStorageBytes: number;
};

export const formatBytes = (bytes?: number | null): string => {
  if (typeof bytes !== 'number' || !isFinite(bytes) || bytes <= 0) {
    return 'Not available';
  }
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) {
    return `${gb.toFixed(1)} GB`;
  }
  const mb = bytes / 1024 ** 2;
  return `${Math.round(mb)} MB`;
};

export const getDeviceDetails = async (): Promise<DeviceDetails> => {
  const [
    androidId,
    manufacturer,
    abis,
    totalRamBytes,
    totalStorageBytes,
    freeStorageBytes,
  ] = await Promise.all([
    DeviceInfo.getAndroidId(),
    DeviceInfo.getManufacturer(),
    DeviceInfo.supportedAbis(),
    DeviceInfo.getTotalMemory(),
    DeviceInfo.getTotalDiskCapacity(),
    // The method is getFreeDiskStorage in current releases of
    // react-native-device-info. Older code called getFreeDiskSpace.
    (
      (DeviceInfo as any).getFreeDiskStorage ??
      (DeviceInfo as any).getFreeDiskSpace
    ).call(DeviceInfo) as Promise<number>,
  ]);

  return {
    androidId,
    manufacturer,
    model: DeviceInfo.getModel(),
    osName: DeviceInfo.getSystemName(),
    osVersion: DeviceInfo.getSystemVersion(),
    appVersion: DeviceInfo.getVersion(),
    architecture: abis?.[0] ?? 'Not available',
    totalRamBytes,
    totalStorageBytes,
    freeStorageBytes,
  };
};
