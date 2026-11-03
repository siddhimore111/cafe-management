import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { GsapScreenWrapper, GsapAnimatedItem } from '../components/GsapScreenWrapper';
import { DEFAULT_SERVER_IP, APP_STORAGE_KEYS, getServerUrl } from '../config/api';
import { toast } from '../services/cafeToastService';
import { isNonEmpty, isValidIpOrHost } from '../utils/validation';
import { useAppTranslation } from '../i18n';

interface LoginScreenProps {
  onNavigateToGetStarted?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onNavigateToGetStarted }) => {
  const { login } = useAuth();
  const { t } = useAppTranslation();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [loading, setLoading] = useState(false);
  const [serverIp, setServerIp] = useState(DEFAULT_SERVER_IP);
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [newIpInput, setNewIpInput] = useState(DEFAULT_SERVER_IP);

  useEffect(() => {
    AsyncStorage.getItem(APP_STORAGE_KEYS.SERVER_IP).then((ip) => {
      if (ip) {
        setServerIp(ip);
        setNewIpInput(ip);
      }
    });
  }, []);

  const handleSaveIp = async () => {
    const clean = newIpInput.trim().replace(/^https?:\/\//, '').replace(/:8080.*$/, '');
    if (!clean) {
      toast.warning('Please enter an IP address or hostname.');
      return;
    }
    if (!isValidIpOrHost(clean)) {
      toast.warning('Invalid format. Enter a valid IP (e.g. 192.168.1.79)');
      return;
    }

    await AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, clean);
    setServerIp(clean);
    setServerModalVisible(false);
    toast.saved(`Server IP set to ${clean}:8080`);
  };

  const handleLogin = async () => {
    if (!isNonEmpty(username, 2)) {
      toast.warning('Please enter a valid username (min 2 characters).');
      return;
    }
    if (!isNonEmpty(password, 2)) {
      toast.warning('Please enter your password.');
      return;
    }
    setLoading(true);
    const success = await login(username.trim(), password);
    setLoading(false);
    if (!success) {
      toast.warning('Could not authenticate. Offline preview mode active.');
    }
  };

  return (
    <View style={styles.container}>
      <GsapScreenWrapper duration={0.5} ease="power3.out" style={styles.wrapperCenter}>
        <GsapAnimatedItem duration={0.45} ease="back.out(1.4)" style={[styles.loginCard, SHADOWS.card]}>
          <View style={styles.logoWrap}>
            <Feather name="coffee" size={38} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>{t('Cafe Management')}</Text>
          <Text style={styles.subtitle}>{t('Sign in to continue')}</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('Username')}</Text>
            <View style={styles.inputWrap}>
              <Feather name="user" size={18} color={COLORS.textPlaceholder} />
              <TextInput
                style={styles.input}
                placeholder={t('Username')}
                placeholderTextColor={COLORS.textPlaceholder}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('Password')}</Text>
            <View style={styles.inputWrap}>
              <Feather name="lock" size={18} color={COLORS.textPlaceholder} />
              <TextInput
                style={styles.input}
                placeholder={t('Password')}
                placeholderTextColor={COLORS.textPlaceholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.loginBtn, loading && { opacity: 0.7 }]}
            disabled={loading}
            onPress={handleLogin}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.textOnPrimary} />
            ) : (
              <Text style={styles.loginBtnText}>{t('Sign In')}</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.footerHint}>
            {t('Default credentials: admin / admin')}
          </Text>

          {onNavigateToGetStarted && (
            <>
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t('OR')}</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.getStartedBtn}
                onPress={onNavigateToGetStarted}
                activeOpacity={0.85}
              >
                <Feather name="zap" size={15} color={COLORS.primary} />
                <Text style={styles.getStartedBtnText}>
                  {t('New Business? Setup with Get Started')}
                </Text>
                <Feather name="arrow-right" size={14} color={COLORS.primary} />
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}
            onPress={() => setServerModalVisible(true)}
          >
            <Feather name="server" size={13} color={COLORS.primary} />
            <Text style={{ fontSize: 12, color: COLORS.primary, fontWeight: '700' }}>
              Server IP: {serverIp}:8080 ({t('Tap to change')})
            </Text>
          </TouchableOpacity>
        </GsapAnimatedItem>
      </GsapScreenWrapper>

      {/* Change Server IP Modal */}
      <Modal
        visible={serverModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setServerModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 360, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Feather name="server" size={18} color={COLORS.primary} />
              <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.textPrimary }}>{t('Configure Backend Server IP')}</Text>
            </View>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 }}>
              {t("Enter your computer's local Wi-Fi IP address running the Spring Boot backend on port 8080.")}
            </Text>

            <TextInput
              style={{
                backgroundColor: COLORS.subtle,
                borderRadius: RADIUS.md,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                borderWidth: 1,
                borderColor: COLORS.border,
                color: COLORS.textPrimary,
                marginBottom: 16,
              }}
              value={newIpInput}
              onChangeText={setNewIpInput}
              placeholder="e.g. 192.168.1.79"
              placeholderTextColor={COLORS.textPlaceholder}
              keyboardType="numeric"
              autoCapitalize="none"
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: RADIUS.md, backgroundColor: COLORS.subtle }}
                onPress={() => setServerModalVisible(false)}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textSecondary }}>{t('Cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: RADIUS.md, backgroundColor: COLORS.primary }}
                onPress={handleSaveIp}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textOnPrimary }}>{t('Save & Apply')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  wrapperCenter: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  inputGroup: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.canvas,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  loginBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  loginBtnText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: FONT_SIZES.base,
  },
  footerHint: {
    fontSize: 11,
    color: COLORS.textPlaceholder,
    marginTop: SPACING.md,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: 14,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPlaceholder,
  },
  getStartedBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.subtle,
    borderWidth: 1.5,
    borderColor: '#E8CFB8',
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
  },
  getStartedBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
