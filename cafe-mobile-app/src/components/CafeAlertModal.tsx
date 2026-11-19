import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  cafeAlertService,
  CafeAlertPayload,
  CafeAlertButton,
  AlertType,
} from '../services/cafeAlertService';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { useCafeLanguage } from '../utils/useCafeLanguage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface AlertThemeConfig {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  badgeBg: string;
  badgeBorder: string;
  accentColor: string;
}

const THEMES: Record<AlertType, AlertThemeConfig> = {
  success: {
    icon: 'check',
    iconColor: '#218653',
    badgeBg: '#EDF5EE',
    badgeBorder: '#CCE6D1',
    accentColor: '#218653',
  },
  error: {
    icon: 'alert-circle',
    iconColor: '#C74646',
    badgeBg: '#FDF0EE',
    badgeBorder: '#F5C6C2',
    accentColor: '#C74646',
  },
  warning: {
    icon: 'alert-triangle',
    iconColor: '#C18553',
    badgeBg: '#FAF0E4',
    badgeBorder: '#EEDFCF',
    accentColor: '#C18553',
  },
  info: {
    icon: 'info',
    iconColor: '#8C5B3D',
    badgeBg: '#F6EDE2',
    badgeBorder: '#E8CFB8',
    accentColor: '#8C5B3D',
  },
};

export const CafeAlertModal: React.FC = () => {
  const { tr } = useCafeLanguage();
  const [alert, setAlert] = useState<CafeAlertPayload | null>(null);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    cafeAlertService.registerListener((payload) => {
      if (payload) {
        setAlert(payload);
        scaleAnim.setValue(0.92);
        opacityAnim.setValue(0);
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 7,
            tension: 65,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }).start(() => {
          setAlert(null);
        });
      }
    });

    return () => {
      cafeAlertService.unregisterListener();
    };
  }, []);

  if (!alert) return null;

  const currentTheme = THEMES[alert.type || 'info'];
  const buttons: CafeAlertButton[] =
    alert.buttons && alert.buttons.length > 0
      ? alert.buttons
      : [{ text: 'OK', style: 'default' }];

  const handlePressButton = (btn: CafeAlertButton) => {
    cafeAlertService.hide();
    if (btn.onPress) {
      setTimeout(() => {
        btn.onPress?.();
      }, 50);
    }
  };

  const handleBackdropPress = () => {
    if (alert.cancelable) {
      cafeAlertService.hide();
    }
  };

  const isMultiButton = buttons.length > 1;

  return (
    <Modal visible={!!alert} transparent animationType="none" onRequestClose={handleBackdropPress}>
      <View style={styles.overlay}>
        {/* Scrim backdrop */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          {/* Top Badge Icon */}
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: currentTheme.badgeBg,
                borderColor: currentTheme.badgeBorder,
              },
            ]}
          >
            <Feather name={currentTheme.icon} size={26} color={currentTheme.iconColor} />
          </View>

          {/* Title & Message */}
          <View style={styles.textWrap}>
            <Text style={styles.title}>{tr(alert.title)}</Text>
            {Boolean(alert.message) && (
              <Text style={styles.message}>{tr(alert.message)}</Text>
            )}
          </View>

          {/* Buttons Row / Stack */}
          <View style={[styles.btnContainer, isMultiButton ? styles.btnContainerRow : null]}>
            {buttons.map((btn, index) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';

              let btnStyle = styles.primaryBtn;
              let btnTextStyle = styles.primaryBtnText;

              if (isCancel) {
                btnStyle = styles.cancelBtn;
                btnTextStyle = styles.cancelBtnText;
              } else if (isDestructive) {
                btnStyle = styles.destructiveBtn;
                btnTextStyle = styles.destructiveBtnText;
              } else if (alert.type === 'success' && !isMultiButton) {
                btnStyle = styles.successBtn;
                btnTextStyle = styles.primaryBtnText;
              }

              return (
                <TouchableOpacity
                  key={`alert_btn_${index}`}
                  style={[
                    styles.baseBtn,
                    btnStyle,
                    isMultiButton ? styles.flexBtn : null,
                  ]}
                  onPress={() => handlePressButton(btn)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.baseBtnText, btnTextStyle]}>
                    {btn.text || (isCancel ? 'Cancel' : 'OK')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 17, 12, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: Math.min(SCREEN_WIDTH - 48, 360),
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#EEDFCF',
    ...Platform.select({
      ios: {
        shadowColor: '#241811',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.22,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  textWrap: {
    alignItems: 'center',
    marginBottom: 22,
    width: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#332218',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 14,
    fontWeight: '500',
    color: '#7B6252',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    paddingHorizontal: 4,
  },
  btnContainer: {
    width: '100%',
    gap: 10,
  },
  btnContainerRow: {
    flexDirection: 'row',
  },
  flexBtn: {
    flex: 1,
  },
  baseBtn: {
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseBtnText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  primaryBtn: {
    backgroundColor: '#332218',
  },
  primaryBtnText: {
    color: '#FFFFFF',
  },
  successBtn: {
    backgroundColor: '#218653',
  },
  cancelBtn: {
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#EEDFCF',
  },
  cancelBtnText: {
    color: '#7B6252',
  },
  destructiveBtn: {
    backgroundColor: '#C74646',
  },
  destructiveBtnText: {
    color: '#FFFFFF',
  },
});
