import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';

// The app is registered under its own name and under the name of the
// existing Android build (UCDProject), so either native shell can load it.
[...new Set([appName, 'SpareShare', 'UCDProject'])].forEach(name =>
  AppRegistry.registerComponent(name, () => App),
);
