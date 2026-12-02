import React, { useState } from 'react';
import { View, Text, StyleSheet, Platform, StatusBar, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { COLORS, FONT_SIZES, SPACING, RADIUS, SHADOWS } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useDrawer } from '../context/DrawerContext';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import { useAuth } from '../context/AuthContext';
import { getTrialInfo } from '../utils/trialUtils';

interface HeaderProps {
  title: string;
  subtitle?: string | React.ReactNode;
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
  const { language, tr } = useCafeLanguage();
  const { user, isBranchUser } = useAuth();
  const trial = getTrialInfo(user?.businessId);

  let currentRouteName = '';
  try {
    const route = useRoute();
    currentRouteName = route.name;
  } catch {
    // outside route context
  }

  // Only show top payment button when explicitly requested
  const shouldShowPayment = !!showPaymentBtn;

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
        <Text
          style={styles.title}
          numberOfLines={2}
          adjustsFontSizeToFit={true}
          minimumFontScale={0.82}
        >
          {typeof title === 'string' ? tr(title) : title}
        </Text>
        {subtitle ? (
          typeof subtitle === 'string' ? (
            <Text
              style={styles.subtitle}
              numberOfLines={2}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.85}
            >
              {tr(subtitle)}
            </Text>
          ) : (
            subtitle
          )
        ) : null}
      </View>

      {/* Right Cluster: Trial reminder + Payment redirect button + optional rightAction */}
      <View style={styles.rightCluster}>
        {/* Daily Trial Expiry Notification Bell - Strictly for Primary Users (never branch users) when 10 days or fewer remain */}
        {!isBranchUser && trial.isExpiringSoon && (
          <TouchableOpacity
            onPress={() => {
              Alert.alert(
                language === 'Marathi'
                  ? '⚡ मोफत चाचणी दैनिक सूचना'
                  : language === 'Hindi'
                  ? '⚡ फ्री ट्रायल दैनिक सूचना'
                  : '⚡ Free Trial Daily Reminder',
                language === 'Marathi'
                  ? `तुमची २८ दिवसांची मोफत चाचणी संपायला फक्त ${trial.daysRemaining} दिवस बाकी आहेत. सेवा अखंड ठेवण्यासाठी आजच अपग्रेड करा.`
                  : language === 'Hindi'
                  ? `आपकी २८ दिनों की फ्री ट्रायल में केवल ${trial.daysRemaining} दिन शेष हैं। सेवा चालू रखने के लिए आज ही अपग्रेड करें।`
                  : `Your 28-day free trial will expire in ${trial.daysRemaining} days. Upgrade now to ensure uninterrupted service.`,
                [
                  { text: language === 'Marathi' ? 'नंतर' : language === 'Hindi' ? 'बाद में' : 'Later', style: 'cancel' },
                  { text: language === 'Marathi' ? 'अपग्रेड करा' : language === 'Hindi' ? 'अपग्रेड करें' : 'Upgrade Plan', onPress: () => navigation.navigate('PlanUpgrade') },
                ]
              );
            }}
            style={styles.notifBtn}
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="bell" size={17} color="#DC2626" />
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>!</Text>
            </View>
          </TouchableOpacity>
        )}

        {shouldShowPayment ? (
          <TouchableOpacity
            onPress={handlePaymentPress}
            style={styles.paymentBtn}
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="credit-card" size={15} color={COLORS.primary} />
            <Text style={styles.paymentBtnText}>{tr('Payments')}</Text>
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
    marginRight: SPACING.xs + 4,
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
    marginRight: SPACING.xs,
    justifyContent: 'center',
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
    lineHeight: 14,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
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
  notifBtn: {
    position: 'relative',
    width: 34,
    height: 34,
    borderRadius: RADIUS.md,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  paymentBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  actionWrap: {
    marginLeft: 0,
  },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
    maxWidth: 120,
  },
  branchPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8C5B3D',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  branchModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    ...SHADOWS.modal,
  },
  branchModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    marginBottom: 8,
  },
  branchModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2C1810',
  },
  branchModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  branchModalItemActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  branchModalItemDisabled: {
    opacity: 0.5,
  },
  branchModalItemName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1F2937',
  },
  branchModalItemNameActive: {
    color: '#059669',
  },
  branchModalItemSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
});
