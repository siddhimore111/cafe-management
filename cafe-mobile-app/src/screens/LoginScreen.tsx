import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { Feather } from '@expo/vector-icons';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import {
  DEFAULT_SERVER_IP,
  APP_STORAGE_KEYS,
  STALE_SERVER_IPS,
  getDefaultHost,
  setCachedServerUrl,
  getServerUrl,
} from '../config/api';
import { toast } from '../services/cafeToastService';
import { isValidIpOrHost } from '../utils/validation';

export type IndustryCode = 'CAFE' | 'HOTEL' | 'MESS';

interface IndustryConfigItem {
  code: IndustryCode;
  shortName: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  tagline: string;
  desc: string;
  placeholder: string;
  buttonColor: string;
}

const INDUSTRY_CONFIG: Record<IndustryCode, IndustryConfigItem> = {
  CAFE: {
    code: 'CAFE',
    shortName: 'Cafe',
    label: 'Cafe & Bistro',
    icon: 'coffee',
    color: '#B45309',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    badgeBorder: '#FDE68A',
    tagline: 'Cafe Table POS & Orders',
    desc: 'Enter credentials to manage cafe POS, live tables, and quick orders',
    placeholder: 'e.g. barista, cafe@pos.com, or 9876543210',
    buttonColor: '#B45309',
  },
  HOTEL: {
    code: 'HOTEL',
    shortName: 'Hotel',
    label: 'Hotel / Restro',
    icon: 'home',
    color: '#2563EB',
    badgeBg: '#EFF6FF',
    badgeText: '#1E40AF',
    badgeBorder: '#BFDBFE',
    tagline: 'Hotel Lodging & Dining POS',
    desc: 'Enter credentials to manage hotel guest rooms and dining operations',
    placeholder: 'e.g. admin, hotel@pos.com, or 9876543210',
    buttonColor: '#2563EB',
  },
  MESS: {
    code: 'MESS',
    shortName: 'Mess',
    label: 'Mess & Dining',
    icon: 'disc',
    color: '#059669',
    badgeBg: '#ECFDF5',
    badgeText: '#065F46',
    badgeBorder: '#A7F3D0',
    tagline: 'Meal Passes & Tiffin Service',
    desc: 'Enter credentials to manage subscriber meal attendance and dining passes',
    placeholder: 'e.g. manager, mess@dining.com, or 9876543210',
    buttonColor: '#059669',
  },
};

const validateIdentifier = (value: string): string => {
  if (!value || !value.trim()) {
    return 'Username, email address, or mobile number is required';
  }
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    const emailRegex = /^[A-Za-z0-9]+([._%+-][A-Za-z0-9]+)*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
    if (!emailRegex.test(trimmed)) {
      return 'Please enter a valid email address';
    }
    return '';
  }
  const digitsOnly = trimmed.replace(/[\s-]/g, '');
  const isNumeric = /^[+0-9]+$/.test(digitsOnly);
  if (isNumeric) {
    const mobileDigits = digitsOnly.startsWith('+91')
      ? digitsOnly.slice(3)
      : digitsOnly.startsWith('91') && digitsOnly.length === 12
      ? digitsOnly.slice(2)
      : digitsOnly;
    if (mobileDigits.length !== 10) {
      return 'Mobile number must contain exactly 10 digits';
    }
    if (!/^[6-9]/.test(mobileDigits)) {
      return 'Mobile number must start with 6, 7, 8, or 9';
    }
    return '';
  }
  if (trimmed.length < 2) {
    return 'Username must be at least 2 characters';
  }
  if (trimmed.length > 50) {
    return 'Username cannot exceed 50 characters';
  }
  return '';
};

const normalizeMobileForDisplay = (digits: string): string => {
  if (!digits) return '';
  return digits.replace(/\D/g, '').slice(0, 10);
};

interface LoginScreenProps {
  onNavigateToGetStarted?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onNavigateToGetStarted }) => {
  const { login } = useAuth();
  const { language, setLanguage, tr } = useCafeLanguage();
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryCode>('CAFE');
  const [identifier, setIdentifier] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [identifierTouched, setIdentifierTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Server IP Modal
  const [serverIp, setServerIp] = useState(DEFAULT_SERVER_IP);
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [newIpInput, setNewIpInput] = useState(DEFAULT_SERVER_IP);

  // Forgot Password Modal
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const identifierInputRef = useRef<any>(null);
  const passwordInputRef = useRef<any>(null);

  useEffect(() => {
    AsyncStorage.getItem(APP_STORAGE_KEYS.SERVER_IP).then((ip) => {
      if (ip && !STALE_SERVER_IPS.has(ip)) {
        setServerIp(ip);
        setNewIpInput(ip);
      } else {
        const defaultHost = getDefaultHost();
        setServerIp(defaultHost);
        setNewIpInput(defaultHost);
        AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, defaultHost);
      }
    });

    AsyncStorage.getItem('ajalkar_industry').then((ind) => {
      if (ind && (ind === 'HOTEL' || ind === 'MESS' || ind === 'CAFE')) {
        setSelectedIndustry(ind as IndustryCode);
      }
    });

    AsyncStorage.getItem('ajalkar_remember_identifier').then((saved) => {
      if (saved) {
        setIdentifier(saved);
      }
    });
  }, []);

  const handleSelectIndustry = (code: IndustryCode) => {
    setSelectedIndustry(code);
    AsyncStorage.setItem('ajalkar_industry', code);
  };

  const handleSaveIp = async () => {
    const clean = newIpInput.trim().replace(/^https?:\/\//, '').replace(/:8080.*$/, '');
    if (!clean) {
      toast.warning('Please enter an IP address or hostname.');
      return;
    }
    if (!isValidIpOrHost(clean)) {
      toast.warning('Invalid format. Enter a valid IP (e.g. 192.168.1.55)');
      return;
    }

    await AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, clean);
    setCachedServerUrl(null);
    await getServerUrl(true);
    setServerIp(clean);
    setServerModalVisible(false);
    toast.saved(`Server IP set to ${clean}:8080`);
  };

  const validateLoginFields = () => {
    const nextIdentifierError = validateIdentifier(identifier);
    const nextPasswordError = !password
      ? 'Password is required.'
      : password.trim() === ''
      ? 'Password cannot contain only spaces.'
      : password.length > 64
      ? 'Password cannot exceed 64 characters.'
      : '';
    setFieldError(nextIdentifierError);
    setPasswordError(nextPasswordError);
    return !nextIdentifierError && !nextPasswordError;
  };

  const handleLogin = async () => {
    setIdentifierTouched(true);
    setPasswordTouched(true);
    if (!validateLoginFields()) {
      toast.warning('Please correct the highlighted fields');
      return;
    }

    setLoading(true);
    try {
      const success = await login(identifier.trim(), password);
      if (success) {
        if (rememberMe) {
          await AsyncStorage.setItem('ajalkar_remember_identifier', identifier.trim());
        } else {
          await AsyncStorage.removeItem('ajalkar_remember_identifier');
        }
        await AsyncStorage.setItem('ajalkar_industry', selectedIndustry);
        toast.saved('Logged in successfully!');
      } else {
        setPasswordError('Invalid credentials');
        toast.warning('Invalid credentials or server unavailable.');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Could not authenticate. Check network connection.';
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    const raw = forgotEmail.trim();
    if (!raw) {
      toast.warning('Please enter your registered email address');
      return;
    }
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(raw)) {
      toast.warning('Please enter a valid registered email address. Mobile numbers and usernames are not accepted.');
      return;
    }
    setForgotSent(true);
    toast.saved('Password reset instructions sent to your registered email!');
  };

  const activeCfg = INDUSTRY_CONFIG[selectedIndustry];
  const isIdentifierInvalid = identifierTouched && Boolean(fieldError);
  const isPasswordInvalid = passwordTouched && Boolean(passwordError);

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1, width: '100%' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Main Notion/Clean Card */}
          <View style={styles.card}>
            {/* Top Language Switcher Bar */}
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 3, borderWidth: 1, borderColor: '#E2E8F0' }}>
                {(['English', 'Hindi', 'Marathi'] as const).map((l) => (
                  <TouchableOpacity
                    key={l}
                    onPress={() => setLanguage(l)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 6,
                      backgroundColor: language === l ? '#FFFFFF' : 'transparent',
                      shadowColor: language === l ? '#000' : 'transparent',
                      shadowOpacity: language === l ? 0.08 : 0,
                      shadowRadius: 2,
                      elevation: language === l ? 1 : 0,
                    }}
                  >
                    <Text style={{
                      fontSize: 12,
                      fontWeight: language === l ? '700' : '500',
                      color: language === l ? '#0F172A' : '#64748B',
                    }}>
                      {l === 'English' ? 'English' : l === 'Hindi' ? 'हिन्दी' : 'मराठी'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Segmented Auth Navigation Tabs */}
            <View style={styles.tabContainer}>
              <View style={styles.activeTab}>
                <Text style={styles.activeTabText}>{tr('Login', language)}</Text>
              </View>
              {onNavigateToGetStarted && (
                <TouchableOpacity
                  style={styles.inactiveTab}
                  onPress={() => {
                    setFieldError('');
                    setPasswordError('');
                    onNavigateToGetStarted();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.inactiveTabText}>{tr('New User Setup', language)}</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Choose Workspace Industry */}
            <View style={styles.industrySection}>
              <Text style={styles.sectionTitle}>{tr('Choose Workspace Industry:', language)}</Text>
              <View style={styles.industryGrid}>
                {(['CAFE', 'HOTEL', 'MESS'] as const).map((code) => {
                  const cfg = INDUSTRY_CONFIG[code];
                  const isActive = selectedIndustry === code;
                  return (
                    <TouchableOpacity
                      key={code}
                      onPress={() => handleSelectIndustry(code)}
                      activeOpacity={0.8}
                      style={[
                        styles.industryBtn,
                        isActive && {
                          backgroundColor: '#FFFFFF',
                          borderColor: cfg.color,
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.08,
                          shadowRadius: 4,
                          elevation: 2,
                        },
                      ]}
                    >
                      <Feather
                        name={cfg.icon}
                        size={15}
                        color={isActive ? cfg.color : '#94A3B8'}
                      />
                      <Text
                        style={[
                          styles.industryBtnText,
                          { color: isActive ? cfg.color : '#64748B' },
                          isActive && { fontWeight: '800' },
                        ]}
                      >
                        {tr(cfg.shortName, language)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Header Branding */}
            <View style={styles.headerBranding}>
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: activeCfg.badgeBg,
                    borderColor: activeCfg.badgeBorder,
                  },
                ]}
              >
                <Feather name="zap" size={12} color={activeCfg.color} />
                <Text style={[styles.badgeText, { color: activeCfg.badgeText }]}>
                  {tr(activeCfg.tagline, language)}
                </Text>
              </View>

              <Text style={styles.brandTitle}>
                {`${tr('Login to', language)} ${tr(activeCfg.shortName, language)} ${tr('Workspace', language)}`}
              </Text>
              <Text style={styles.brandDesc}>{tr(activeCfg.desc, language)}</Text>
            </View>

            {/* Form Fields */}
            <View style={styles.formContainer}>
              {/* Identifier Input */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  {tr('Username, Email Address, or Mobile Number', language)}
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    isIdentifierInvalid && styles.inputWrapperError,
                  ]}
                >
                  <View style={styles.inputLeftIcon}>
                    <Feather
                      name="mail"
                      size={18}
                      color={isIdentifierInvalid ? '#EF4444' : '#787774'}
                    />
                  </View>
                  <TextInput
                    ref={identifierInputRef}
                    style={styles.textInput}
                    placeholder={activeCfg.placeholder}
                    placeholderTextColor="#94A3B8"
                    value={identifier}
                    autoCapitalize="none"
                    maxLength={100}
                    onBlur={() => {
                      setIdentifierTouched(true);
                      setFieldError(validateIdentifier(identifier));
                    }}
                    onChangeText={(text) => {
                      let next = text.slice(0, 100);
                      if (next.includes('@')) {
                        next = next.replace(/\s/g, '').toLowerCase().replace(/@(?=.*@)/g, '');
                      } else if (/^[+0-9\s-]*$/.test(next)) {
                        const compact = next.replace(/[\s-]/g, '');
                        const digits = compact.startsWith('+91')
                          ? compact.slice(3)
                          : compact.startsWith('91') && compact.length > 10
                          ? compact.slice(2)
                          : compact;
                        next = normalizeMobileForDisplay(digits);
                      } else {
                        next = next.replace(/\s/g, '');
                      }
                      setIdentifier(next);
                      if (fieldError) setFieldError('');
                    }}
                  />
                </View>
                {isIdentifierInvalid ? (
                  <View style={styles.errorRow}>
                    <Feather name="alert-circle" size={12} color="#EF4444" />
                    <Text style={styles.errorText}>{fieldError}</Text>
                  </View>
                ) : null}
              </View>

              {/* Password Input */}
              <View style={styles.fieldGroup}>
                <View style={styles.passwordLabelRow}>
                  <Text style={styles.fieldLabel}>{tr('Password', language)}</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setFieldError('');
                      setPasswordError('');
                      // Clear fields completely - do not prefill from login
                      setForgotEmail('');
                      setForgotSent(false);
                      setShowForgotModal(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.forgotBtnText}>{tr('Forgot Password?', language)}</Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={[
                    styles.inputWrapper,
                    { backgroundColor: '#F8FAFC' },
                    isPasswordInvalid && styles.inputWrapperError,
                  ]}
                >
                  <View style={styles.inputLeftIcon}>
                    <Feather
                      name="lock"
                      size={18}
                      color={isPasswordInvalid ? '#EF4444' : '#787774'}
                    />
                  </View>
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.textInput}
                    placeholder={tr('Enter your account password', language)}
                    placeholderTextColor="#94A3B8"
                    value={password}
                    secureTextEntry={!showPassword}
                    maxLength={64}
                    onBlur={() => {
                      setPasswordTouched(true);
                      setPasswordError(
                        !password
                          ? 'Password is required.'
                          : password.trim() === ''
                          ? 'Password cannot contain only spaces.'
                          : password.length > 64
                          ? 'Password cannot exceed 64 characters.'
                          : ''
                      );
                    }}
                    onChangeText={(text) => {
                      setPassword(text.slice(0, 64));
                      if (passwordError) setPasswordError('');
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={18}
                      color="#787774"
                    />
                  </TouchableOpacity>
                </View>
                {isPasswordInvalid ? (
                  <View style={styles.errorRow}>
                    <Feather name="alert-circle" size={12} color="#EF4444" />
                    <Text style={styles.errorText}>{tr(passwordError, language)}</Text>
                  </View>
                ) : null}
              </View>

              {/* Remember Me Checkbox */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    rememberMe && { backgroundColor: activeCfg.color, borderColor: activeCfg.color },
                  ]}
                >
                  {rememberMe && <Feather name="check" size={13} color="#FFFFFF" />}
                </View>
                <Text style={styles.checkboxText}>{tr('Remember login on this computer', language)}</Text>
              </TouchableOpacity>

              {/* Submit Button */}
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  { backgroundColor: activeCfg.buttonColor },
                  (loading || !!validateIdentifier(identifier) || !password) && {
                    opacity: 0.65,
                  },
                ]}
                disabled={loading || !!validateIdentifier(identifier) || !password}
                onPress={handleLogin}
                activeOpacity={0.85}
              >
                {loading ? (
                  <View style={styles.btnInner}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>{tr('Authenticating Session...', language)}</Text>
                  </View>
                ) : (
                  <View style={styles.btnInner}>
                    <Text style={styles.submitBtnText}>{tr('Login to Dashboard', language)}</Text>
                    <Feather name="arrow-right" size={17} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.credentialsHint}>
                {tr('Default credentials: admin / admin', language)}
              </Text>
            </View>

            {/* Link to New Business Registration */}
            {onNavigateToGetStarted && (
              <View style={styles.footerSection}>
                <View style={styles.regRow}>
                  <Text style={styles.regMutedText}>{tr('New to Ajalkar POS-Billing? ', language)}</Text>
                  <TouchableOpacity onPress={onNavigateToGetStarted} activeOpacity={0.7}>
                    <Text style={styles.regBoldText}>
                      {tr('Start Business Registration (4 Steps) →', language)}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={{ marginTop: 12, alignItems: 'center' }}
                  onPress={onNavigateToGetStarted}
                  activeOpacity={0.7}
                >
                  <Text style={styles.backSelectionText}>
                    ← {tr('Back to Business Selection', language)}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Server IP Configuration Row */}
            <TouchableOpacity
              style={styles.serverRow}
              onPress={() => setServerModalVisible(true)}
              activeOpacity={0.7}
            >
              <Feather name="server" size={13} color={activeCfg.color} />
              <Text style={[styles.serverText, { color: activeCfg.color }]}>
                {tr('Server IP', language)}: {serverIp}:8080 ({tr('Tap to change', language)})
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal
        visible={showForgotModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForgotModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="help-circle" size={20} color="#2563EB" />
                <Text style={styles.modalTitle}>{tr('Reset Password', language)}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowForgotModal(false)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={20} color="#787774" />
              </TouchableOpacity>
            </View>

            {forgotSent ? (
              <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                <Feather
                  name="check-circle"
                  size={42}
                  color="#10B981"
                  style={{ marginBottom: 12 }}
                />
                <Text style={styles.sentTitle}>{tr('Instructions Sent!', language)}</Text>
                <Text style={styles.sentDesc}>
                  We have sent password reset instructions to{' '}
                  <Text style={{ fontWeight: '700' }}>{forgotEmail}</Text>. Please
                  check your inbox.
                </Text>
                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, { marginTop: 20, width: '100%' }]}
                  onPress={() => setShowForgotModal(false)}
                >
                  <Text style={styles.modalPrimaryBtnText}>{tr('Return to Login', language)}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                <Text style={styles.modalSubDesc}>
                  Enter your registered email address to receive account recovery instructions.
                </Text>

                <View>
                  <Text style={[styles.fieldLabel, { marginBottom: 6 }]}>
                    Registered Email Address
                  </Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g. admin@ajalkar.com"
                    placeholderTextColor="#94A3B8"
                    value={forgotEmail}
                    onChangeText={setForgotEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={() => setShowForgotModal(false)}
                  >
                    <Text style={styles.modalCancelBtnText}>{tr('Cancel', language)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalPrimaryBtn, { flex: 1 }]}
                    onPress={handleForgotPassword}
                  >
                    <Text style={styles.modalPrimaryBtnText}>{tr('Send Recovery', language)}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Change Server IP Modal */}
      <Modal
        visible={serverModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setServerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Feather name="server" size={18} color={activeCfg.color} />
              <Text style={styles.modalTitle}>{tr('Configure Backend Server IP', language)}</Text>
            </View>
            <Text style={styles.modalSubDesc}>
              Enter your computer's local Wi-Fi IP address running the Spring Boot backend on port 8080.
            </Text>

            <View style={{ marginVertical: 12 }}>
              <Text style={[styles.fieldLabel, { marginBottom: 6 }]}>Backend Server IP</Text>
              <TextInput
                style={styles.modalInput}
                value={newIpInput}
                onChangeText={setNewIpInput}
                placeholder="e.g. 192.168.1.55"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                autoCapitalize="none"
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setServerModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{tr('Cancel', language)}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, { backgroundColor: activeCfg.buttonColor, flex: 1 }]}
                onPress={handleSaveIp}
              >
                <Text style={styles.modalPrimaryBtnText}>{tr('Save & Apply', language)}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAFAF9',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    paddingVertical: 28,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E9E7',
    borderRadius: 8,
    padding: 24,
    shadowColor: '#0F0F0F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F1EF',
    padding: 4,
    borderRadius: 6,
    marginBottom: 20,
  },
  activeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  activeTabText: {
    color: '#37352F',
    fontWeight: '800',
    fontSize: 14,
  },
  inactiveTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  inactiveTabText: {
    color: '#787774',
    fontWeight: '600',
    fontSize: 14,
  },
  industrySection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  industryGrid: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#F1F5F9',
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  industryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  industryBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  headerBranding: {
    marginBottom: 20,
  },
  badgePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 9999,
    borderWidth: 1,
    marginBottom: 10,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#37352F',
    letterSpacing: -0.4,
    lineHeight: 28,
  },
  brandDesc: {
    fontSize: 13,
    color: '#787774',
    marginTop: 6,
    lineHeight: 18,
  },
  formContainer: {
    gap: 16,
  },
  fieldGroup: {
    width: '100%',
  },
  fieldLabel: {
    fontWeight: '700',
    fontSize: 12.5,
    color: '#37352F',
    marginBottom: 6,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  forgotBtnText: {
    color: '#37352F',
    fontSize: 12,
    fontWeight: '700',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
  },
  inputWrapperError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  inputLeftIcon: {
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#37352F',
  },
  eyeBtn: {
    padding: 6,
    marginLeft: 4,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 11.5,
    fontWeight: '600',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxText: {
    fontSize: 13,
    color: '#787774',
  },
  submitBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#0F0F0F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  credentialsHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
  },
  footerSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  regRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  regMutedText: {
    fontSize: 13,
    color: '#787774',
  },
  regBoldText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#37352F',
  },
  backSelectionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#787774',
  },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  serverText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    maxWidth: 420,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#37352F',
  },
  modalSubDesc: {
    fontSize: 12.5,
    color: '#787774',
    lineHeight: 18,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13.5,
    color: '#37352F',
    backgroundColor: '#FFFFFF',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  modalPrimaryBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#2563EB',
  },
  modalPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sentTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#37352F',
  },
  sentDesc: {
    fontSize: 13,
    color: '#787774',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});
