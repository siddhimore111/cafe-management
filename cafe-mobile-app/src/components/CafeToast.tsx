import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  cafeToastService,
  CafeToastItem,
  ToastType,
  ToastAction,
} from '../services/cafeToastService';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { useCafeLanguage } from '../utils/useCafeLanguage';

interface ToastThemeConfig {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  badgeBg: string;
}

const TYPE_CONFIGS: Record<ToastType, ToastThemeConfig> = {
  saved: {
    icon: 'check',
    iconColor: '#FFFFFF',
    badgeBg: '#218653',
  },
  success: {
    icon: 'check',
    iconColor: '#FFFFFF',
    badgeBg: '#218653',
  },
  edited: {
    icon: 'edit-2',
    iconColor: '#FFFFFF',
    badgeBg: '#8C5B3D',
  },
  deleted: {
    icon: 'trash-2',
    iconColor: '#FFFFFF',
    badgeBg: '#C74646',
  },
  error: {
    icon: 'alert-circle',
    iconColor: '#FFFFFF',
    badgeBg: '#C74646',
  },
  warning: {
    icon: 'alert-triangle',
    iconColor: '#FFFFFF',
    badgeBg: '#D97706',
  },
  info: {
    icon: 'info',
    iconColor: '#FFFFFF',
    badgeBg: '#2563EB',
  },
  loading: {
    icon: 'loader',
    iconColor: '#C18553',
    badgeBg: '#FAF0E4',
  },
};

interface ToastItemProps {
  toast: CafeToastItem;
  onDismiss: (id: string) => void;
  index: number;
  total: number;
}

const ToastPillItem: React.FC<ToastItemProps> = ({ toast, onDismiss, index, total }) => {
  const { tr } = useCafeLanguage();
  const isTop = index === total - 1;
  const config = TYPE_CONFIGS[toast.type] || TYPE_CONFIGS.info;

  // Animations
  const translateY = useRef(new Animated.Value(-60)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  // Mount animation
  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const dismissWithAnimation = (direction: 'up' | 'left' | 'right' = 'up') => {
    let toX = 0;
    let toY = 0;
    if (direction === 'left') toX = -260;
    else if (direction === 'right') toX = 260;
    else toY = -60;

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: toX,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: toY,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.9,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss(toast.id);
    });
  };

  // PanResponder for smooth swipe gestures (up, left, or right)
  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => {
        return Math.abs(gesture.dy) > 8 || Math.abs(gesture.dx) > 8;
      },
      onPanResponderMove: (_, gesture) => {
        // Drag in X direction and upward Y direction
        translateX.setValue(gesture.dx);
        if (gesture.dy < 0) {
          translateY.setValue(gesture.dy);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy < -20) {
          dismissWithAnimation('up');
        } else if (gesture.dx > 45) {
          dismissWithAnimation('right');
        } else if (gesture.dx < -45) {
          dismissWithAnimation('left');
        } else {
          // Reset back to center
          Animated.parallel([
            Animated.spring(translateX, {
              toValue: 0,
              friction: 6,
              useNativeDriver: true,
            }),
            Animated.spring(translateY, {
              toValue: 0,
              friction: 6,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
    });
  }, [toast.id]);

  const handleActionPress = () => {
    if (toast.action?.onPress) {
      toast.action.onPress();
    } else if (toast.action?.run) {
      toast.action.run();
    }
    dismissWithAnimation('up');
  };

  // Stack calculation for multiple toasts
  // Older toasts stack behind with slight scale down and vertical peek
  const depth = total - 1 - index;
  const stackTranslateY = depth * 7;
  const stackScale = Math.max(0.88, 1 - depth * 0.05);
  const stackOpacity = Math.max(0.6, 1 - depth * 0.2);

  return (
    <Animated.View
      {...(isTop ? panResponder.panHandlers : {})}
      style={[
        styles.toastWrapper,
        {
          transform: [
            { translateY: Animated.add(translateY, new Animated.Value(stackTranslateY)) },
            { translateX },
            { scale: Animated.multiply(scale, new Animated.Value(stackScale)) },
          ],
          opacity: Animated.multiply(opacity, new Animated.Value(stackOpacity)),
          zIndex: 1000 + index,
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => isTop && dismissWithAnimation('up')}
        style={[styles.toastCard, SHADOWS.card]}
      >
        {/* Glyph / Status Icon */}
        <View style={styles.glyphWrap}>
          {toast.type === 'loading' ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: toast.customColor || config.badgeBg },
              ]}
            >
              <Feather
                name={toast.icon || config.icon}
                size={12}
                color={config.iconColor}
              />
            </View>
          )}
        </View>

        {/* Message Text */}
        <Text style={styles.messageText} numberOfLines={1} ellipsizeMode="tail">
          {tr(toast.message)}
        </Text>

        {/* Duplicate Count Badge */}
        {Boolean(toast.count && toast.count > 1) && (
          <View style={styles.countPill}>
            <Text style={styles.countText}>×{toast.count}</Text>
          </View>
        )}

        {/* Action Button (e.g. "Undo") */}
        {Boolean(toast.action) && (
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.75}
            onPress={handleActionPress}
          >
            <Text style={styles.actionBtnText}>{toast.action?.label || 'Action'}</Text>
          </TouchableOpacity>
        )}

        {/* Close Button */}
        <TouchableOpacity
          style={styles.closeBtn}
          activeOpacity={0.7}
          onPress={() => dismissWithAnimation('up')}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
        >
          <Feather name="x" size={13} color={COLORS.textPlaceholder} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const CafeToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<CafeToastItem[]>([]);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const unsubscribe = cafeToastService.subscribe((list) => {
      setToasts(list);
    });
    return unsubscribe;
  }, []);

  if (toasts.length === 0) return null;

  const statusBarHeight =
    Platform.OS === 'android' ? StatusBar.currentHeight || 24 : insets.top;
  const topOffset = Math.max(insets.top, statusBarHeight) + 8;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: topOffset }]}
    >
      {toasts.map((item, index) => (
        <ToastPillItem
          key={item.id}
          toast={item}
          index={index}
          total={toasts.length}
          onDismiss={(id) => cafeToastService.dismiss(id)}
        />
      ))}
    </View>
  );
};

export default CafeToastContainer;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999999,
  },
  toastWrapper: {
    position: 'absolute',
    alignItems: 'center',
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingLeft: 10,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: '#EEDFCF',
    maxWidth: '92%',
    minWidth: 160,
    ...Platform.select({
      ios: {
        shadowColor: '#241811',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  glyphWrap: {
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#332218',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  countPill: {
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#EEDFCF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 6,
  },
  countText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8C5B3D',
  },
  actionBtn: {
    backgroundColor: '#332218',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  closeBtn: {
    marginLeft: 6,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
});
