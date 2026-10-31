import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Animated } from 'react-native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { DashboardScreen } from '../screens/DashboardScreen';
import { TablesScreen } from '../screens/TablesScreen';
import { POSScreen } from '../screens/POSScreen';
import { KitchenScreen } from '../screens/KitchenScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { PaymentsScreen } from '../screens/PaymentsScreen';
import { MenuManagementScreen } from '../screens/MenuManagementScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { PurchaseScreen } from '../screens/PurchaseScreen';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { BottomBlurMask } from '../components/BottomBlurMask';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

interface TabMeta {
  name: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  isCenter?: boolean;
}

const TAB_CONFIG: Record<string, TabMeta> = {
  Dashboard: {
    name: 'Dashboard',
    label: 'Dashboard',
    icon: 'activity',
  },
  Tables: {
    name: 'Tables',
    label: 'Tables',
    icon: 'grid',
  },
  POS: {
    name: 'POS',
    label: 'Live POS',
    icon: 'plus',
    isCenter: true,
  },
  Payments: {
    name: 'Payments',
    label: 'Payments',
    icon: 'credit-card',
  },
  Settings: {
    name: 'Settings',
    label: 'Settings',
    icon: 'settings',
  },
};

/**
 * Animated Tab Item driven by GSAP engine
 * - When active (focused): Animates capsule expansion with icon + label
 * - When inactive: Animates into compact icon-only view
 * - Press feedback: GSAP spring micro-bounce
 */
const AnimatedTabItem: React.FC<{
  route: any;
  isFocused: boolean;
  onPress: () => void;
  meta: TabMeta;
}> = ({ isFocused, onPress, meta }) => {
  // Animated value driven smoothly by GSAP tween
  const focusAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const proxy = { val: isFocused ? 0 : 1 };
    const tween = gsap.to(proxy, {
      val: isFocused ? 1 : 0,
      duration: 0.35,
      ease: 'back.out(1.6)',
      onUpdate: () => {
        focusAnim.setValue(proxy.val);
      },
    });

    return () => {
      tween.kill();
    };
  }, [isFocused]);

  const handlePressIn = () => {
    const proxy = { s: 1 };
    gsap.to(proxy, {
      s: 0.92,
      duration: 0.12,
      ease: 'power1.out',
      onUpdate: () => pressScale.setValue(proxy.s),
    });
  };

  const handlePressOut = () => {
    const proxy = { s: 0.92 };
    gsap.to(proxy, {
      s: 1,
      duration: 0.28,
      ease: 'back.out(2)',
      onUpdate: () => pressScale.setValue(proxy.s),
    });
  };

  // Center Prominent FAB (POS)
  if (meta.isCenter) {
    return (
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <Animated.View style={{ transform: [{ scale: pressScale }] }}>
          {isFocused ? (
            <Animated.View
              style={[
                styles.centerActivePill,
                {
                  transform: [
                    {
                      scale: focusAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.85, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.centerIconCircleSmall}>
                <Feather name={meta.icon} size={15} color={COLORS.textOnPrimary} />
              </View>
              <Text style={styles.centerActiveLabel}>{meta.label}</Text>
            </Animated.View>
          ) : (
            <View style={styles.centerFab}>
              <Feather name={meta.icon} size={22} color={COLORS.textOnPrimary} />
            </View>
          )}
        </Animated.View>
      </TouchableOpacity>
    );
  }

  // Regular Tab Items
  const labelOpacity = focusAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, 0, 1],
  });

  const capsuleScale = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.8}
    >
      <Animated.View style={{ transform: [{ scale: pressScale }] }}>
        {isFocused ? (
          <Animated.View
            style={[
              styles.activePill,
              {
                transform: [{ scale: capsuleScale }],
              },
            ]}
          >
            <Feather name={meta.icon} size={18} color="#FFFFFF" />
            <Animated.Text
              style={[
                styles.activeLabel,
                {
                  opacity: labelOpacity,
                },
              ]}
              numberOfLines={1}
            >
              {meta.label}
            </Animated.Text>
          </Animated.View>
        ) : (
          <View style={styles.inactiveIconWrap}>
            <Feather name={meta.icon} size={20} color="#DEC3AA" />
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};

const CustomFloatingTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const bottomOffset = Math.max(insets.bottom, SPACING.md);

  const getTabLabel = (name: string, fallback: string) => {
    switch (name) {
      case 'Dashboard':
        return t('tabs.dashboard');
      case 'Tables':
        return t('tabs.tables');
      case 'POS':
        return t('tabs.pos');
      case 'Payments':
        return t('tabs.payments');
      case 'Settings':
        return t('tabs.settings');
      default:
        return fallback;
    }
  };

  // Render the primary navigation tabs in the floating bar
  const visibleRoutes = state.routes.filter((route) => TAB_CONFIG[route.name]);

  return (
    <View style={[styles.floatingWrapper, { bottom: bottomOffset }]}>
      <View style={styles.pillContainer}>
        <BlurView
          intensity={Platform.OS === 'ios' ? 40 : 20}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
        {visibleRoutes.map((route) => {
          const isFocused = state.routes[state.index]?.name === route.name;
          const baseMeta = TAB_CONFIG[route.name];
          const meta = baseMeta
            ? { ...baseMeta, label: getTabLabel(route.name, baseMeta.label) }
            : baseMeta;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <AnimatedTabItem
              key={route.key}
              route={route}
              isFocused={isFocused}
              onPress={onPress}
              meta={meta}
            />
          );
        })}
      </View>
    </View>
  );
};

const MainTabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomFloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Tables" component={TablesScreen} />
      <Tab.Screen name="POS" component={POSScreen} />
      <Tab.Screen name="Payments" component={PaymentsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
      <Tab.Screen name="Purchases" component={PurchaseScreen} />
      <Tab.Screen name="MenuManagement" component={MenuManagementScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Kitchen" component={KitchenScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="Payments" component={PaymentsScreen} />
      <Stack.Screen name="Kitchen" component={KitchenScreen} />
      <Stack.Screen name="MenuManagement" component={MenuManagementScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Purchases" component={PurchaseScreen} />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    alignItems: 'center',
    zIndex: 10,
  },
  pillContainer: {
    width: '100%',
    height: 64,
    backgroundColor: '#332218', // Espresso Dark matching user palette
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: '#4A3427',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 14,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  /* Regular Active Pill (Icon + Label) */
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    gap: SPACING.xs + 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  activeLabel: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  /* Inactive Icon Only */
  inactiveIconWrap: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  /* Center Action Button (POS) - Inactive Circular FAB */
  centerFab: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  /* Center Action Button (POS) - Active Expanded Pill */
  centerActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    gap: SPACING.xs + 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  centerIconCircleSmall: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerActiveLabel: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
});
