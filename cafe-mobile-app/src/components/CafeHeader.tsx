import React from 'react';
import { View, Text, StyleSheet, Platform, StatusBar, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { COLORS, FONT_SIZES, SPACING, RADIUS } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useDrawer } from '../context/DrawerContext';

interface HeaderProps {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  onBack?: () => void;
  showMenu?: boolean;
  onMenuPress?: () => void;
  showPaymentBtn?: boolean;
  onPaymentPress?: () => void;
}

export const CafeHeader: React.FC<HeaderProps> = ({
  title,
  subtitle,
  rightAction,
  onBack,
  showMenu,
  onMenuPress,
  showPaymentBtn,
  onPaymentPress,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { openDrawer } = useDrawer();

  let currentRouteName = '';
  try {
    const route = useRoute();
    currentRouteName = route.name;
  } catch {
    // outside route context
  }

  // Show top header payment button strictly on Live POS and KOT (Kitchen) screens only
  const isPosOrKotScreen =
    currentRouteName === 'POS' ||
    currentRouteName === 'Kitchen' ||
    title.toLowerCase().includes('pos') ||
    title.toLowerCase().includes('kot');

  const shouldShowPayment = showPaymentBtn !== undefined
    ? showPaymentBtn
    : isPosOrKotScreen;

  const handlePaymentPress = () => {
    if (onPaymentPress) {
      onPaymentPress();
    } else {
      navigation.navigate('Payments');
    }
  };

  // On Android with translucent status bar, insets.top might be 0 or insufficient.
  // We compute the true top status bar padding using StatusBar.currentHeight.
  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : insets.top;
  const topPadding = Math.max(insets.top, statusBarHeight) + 12;

  const handleMenuPress = onMenuPress || openDrawer;

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      {/* Left Icon: Menu Drawer Hamburger or Back button */}
      {onBack && !showMenu ? (
        <TouchableOpacity
          onPress={onBack}
          style={styles.actionBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="arrow-left" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          onPress={handleMenuPress}
          style={styles.actionBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="menu" size={21} color={COLORS.primary} />
        </TouchableOpacity>
      )}

      {/* Title & Subtitle */}
      <View style={styles.textWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {/* Right Cluster: Payment redirect button + optional rightAction */}
      <View style={styles.rightCluster}>
        {shouldShowPayment ? (
          <TouchableOpacity
            onPress={handlePaymentPress}
            style={styles.paymentBtn}
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="credit-card" size={15} color={COLORS.primary} />
            <Text style={styles.paymentBtnText}>Payment</Text>
          </TouchableOpacity>
        ) : null}

        {rightAction ? <View style={styles.actionWrap}>{rightAction}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md + 2,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  actionBtn: {
    marginRight: SPACING.sm + 4,
    padding: 7,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paymentBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  actionWrap: {
    marginLeft: 0,
  },
});
