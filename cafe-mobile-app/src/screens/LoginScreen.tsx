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

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();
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
    if (!newIpInput.trim()) return;
    const clean = newIpInput.trim().replace(/^https?:\/\//, '').replace(/:8080.*$/, '');
    await AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, clean);
    setServerIp(clean);
    setServerModalVisible(false);
    Alert.alert('Server IP Updated', `Now targeting ${clean}:8080. You can now Sign In.`);
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Required', 'Please enter username and password');
      return;
    }
    setLoading(true);
    const success = await login(username, password);
    setLoading(false);
    if (!success) {
      Alert.alert(
        'Login Note',
        'Could not authenticate with remote server. Offline preview mode activated.'
      );
    }
  };

  return (
    <View style={styles.container}>
      <GsapScreenWrapper duration={0.5} ease="power3.out" style={styles.wrapperCenter}>
        <GsapAnimatedItem duration={0.45} ease="back.out(1.4)" style={[styles.loginCard, SHADOWS.card]}>
          <View style={styles.logoWrap}>
            <Feather name="coffee" size={38} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>Cafe Management</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Username</Text>
            <View style={styles.inputWrap}>
              <Feather name="user" size={18} color={COLORS.textPlaceholder} />
              <TextInput
                style={styles.input}
                placeholder="Username"
                placeholderTextColor={COLORS.textPlaceholder}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Feather name="lock" size={18} color={COLORS.textPlaceholder} />
              <TextInput
                style={styles.input}
                placeholder="Password"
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
              <Text style={styles.loginBtnText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.footerHint}>
            Default credentials: admin / admin
          </Text>

          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}
            onPress={() => setServerModalVisible(true)}
          >
            <Feather name="server" size={13} color={COLORS.primary} />
            <Text style={{ fontSize: 12, color: COLORS.primary, fontWeight: '700' }}>
              Server IP: {serverIp}:8080 (Tap to change)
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
              <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.textPrimary }}>Configure Backend Server IP</Text>
            </View>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 }}>
              Enter your computer's local Wi-Fi IP address running the Spring Boot backend on port 8080.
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
              placeholder="e.g. 192.168.1.59"
              placeholderTextColor={COLORS.textPlaceholder}
              keyboardType="numeric"
              autoCapitalize="none"
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: RADIUS.md, backgroundColor: COLORS.subtle }}
                onPress={() => setServerModalVisible(false)}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textSecondary }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: RADIUS.md, backgroundColor: COLORS.primary }}
                onPress={handleSaveIp}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textOnPrimary }}>Save & Apply</Text>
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
});
