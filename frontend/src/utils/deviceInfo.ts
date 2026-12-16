import DeviceInfo from 'react-native-device-info';

export const fetchAndroidId = async () => {
  try {
    const androidId = await DeviceInfo.getAndroidId();

    console.log('Android ID:', androidId);

    return androidId;
  } catch (error) {
    console.error('Failed to fetch Android ID:', error);
    throw error;
  }
};
