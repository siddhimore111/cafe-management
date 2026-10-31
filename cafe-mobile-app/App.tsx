import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import './src/i18n';
import { loadStoredLanguage } from './src/i18n';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { DrawerProvider } from './src/context/DrawerContext';
import { navigationRef } from './src/navigation/navigationRef';
import { RootNavigator } from './src/navigation/RootNavigator';
import { CafeSidebarDrawer } from './src/components/CafeSidebarDrawer';
import { CafeAlertModal } from './src/components/CafeAlertModal';
import { LoginScreen } from './src/screens/LoginScreen';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from './src/theme/cafeTheme';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  useEffect(() => {
    loadStoredLanguage();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.canvas }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <DrawerProvider>
        <View style={{ flex: 1 }}>
          {user ? (
            <>
              <RootNavigator />
              <CafeSidebarDrawer />
            </>
          ) : (
            <LoginScreen />
          )}
        </View>
      </DrawerProvider>
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <AppContent />
        <CafeAlertModal />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
