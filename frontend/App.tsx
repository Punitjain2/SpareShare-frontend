import React, {useCallback, useEffect, useState} from 'react';
import {StatusBar, StyleSheet, View} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {COLORS} from './src/theme';
import AppFlow from './src/AppFlow';
import LandingScreen from './src/screens/LandingScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import SetupFlow from './src/screens/setup/SetupFlow';
import useLinuxEnvironment from './src/hooks/useLinuxEnvironment';
import {setSessionExpiredListener} from './src/services/apiClient';
import {clearTokens, restoreTokens} from './src/services/authSession';
import {clearSession, getSession} from './src/storage/appStorage';

/* ============================================================
   App

   Landing, Login and Register are the signed-out screens.
   "Setup" is everything after login and is owned by AppFlow.

   - On launch, stored tokens decide the first screen.
   - When the backend rejects the session for good, apiClient
     calls the listener registered here and the user is sent
     back to Login.
   ============================================================ */

type RootStackParamList = {
  Landing: undefined;
  Login: undefined;
  Register: undefined;
  Setup: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

const goToLogin = () => {
  if (navigationRef.isReady()) {
    navigationRef.reset({index: 0, routes: [{name: 'Login'}]});
  }
};

const signOutLocally = async () => {
  await clearTokens().catch(() => {});
  await clearSession();
  goToLogin();
};

/* Everything after login. AppFlow must not mount until the first
   check of the Linux environment has finished, because it reads
   linuxReady once to choose between setup and the dashboard. */
const MainScreen = () => {
  const env = useLinuxEnvironment();
  const [userId, setUserId] = useState<string | undefined>();
  const [sessionRead, setSessionRead] = useState(false);

  useEffect(() => {
    let mounted = true;
    getSession().then(session => {
      if (mounted) {
        // Setup state is tracked per account on this phone.
        setUserId(session?.email?.toLowerCase());
        setSessionRead(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const renderSetup = useCallback(
    ({onComplete}: {onComplete: () => void}) => (
      <SetupFlow env={env} onComplete={onComplete} />
    ),
    [env],
  );

  if (!env.envStatusKnown || !sessionRead) {
    return <View style={styles.boot} />;
  }

  return (
    <AppFlow
      linuxReady={env.linuxReady}
      terminalRunning={env.terminalRunning}
      terminalOutput={env.terminalOutput}
      deviceInfo={env.deviceInfo}
      userId={userId}
      startTerminal={env.startTerminal}
      stopTerminal={env.stopTerminal}
      writeTerminal={env.writeTerminal}
      renderSetup={renderSetup}
      onSignedOut={signOutLocally}
    />
  );
};

const App = () => {
  const [initialRoute, setInitialRoute] = useState<
    keyof RootStackParamList | null
  >(null);

  useEffect(() => {
    let mounted = true;

    restoreTokens()
      .then(tokens => {
        if (mounted) {
          setInitialRoute(tokens?.refreshToken ? 'Setup' : 'Landing');
        }
      })
      .catch(() => {
        if (mounted) {
          setInitialRoute('Landing');
        }
      });

    setSessionExpiredListener(() => {
      clearSession().finally(goToLogin);
    });

    return () => {
      mounted = false;
      setSessionExpiredListener(null);
    };
  }, []);

  if (!initialRoute) {
    return <View style={styles.boot} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{headerShown: false, animation: 'fade'}}>
          <Stack.Screen name="Landing" component={LandingScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Setup" component={MainScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  boot: {flex: 1, backgroundColor: COLORS.tealDark},
});

export default App;
