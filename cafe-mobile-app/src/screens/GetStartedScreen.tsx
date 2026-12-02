import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { GsapScreenWrapper, GsapAnimatedItem } from '../components/GsapScreenWrapper';
import { toast } from '../services/cafeToastService';
import { onboardingService, OnboardingPayload } from '../services/onboardingService';
import { useAuth } from '../context/AuthContext';
import { ThemedValidatedInput } from '../components/ThemedValidatedInput';
import { isValidPhone, isValidEmail, isValidGstin } from '../utils/validation';
import { useCafeLanguage } from '../utils/useCafeLanguage';

export type IndustryCode = 'HOTEL' | 'MESS' | 'CAFE';

interface BusinessOption {
  id: IndustryCode;
  name: string;
  subtitle: string;
  badge: string;
  iconName: keyof typeof Feather.glyphMap;
  themeColor: string;
  lightBg: string;
  features: string[];
}

const BUSINESS_OPTIONS: BusinessOption[] = [
  {
    id: 'CAFE',
    name: 'Cafe & Bistro',
    subtitle: 'Table POS, Fast Counter & Kitchen KOT',
    badge: 'Recommended for Cafes',
    iconName: 'coffee',
    themeColor: '#6F453C',
    lightBg: '#FAF2EC',
    features: [
      'Interactive visual table floor plan map',
      'High-speed touchscreen POS billing counter',
      'Live Kitchen Order Ticket (KOT) printing',
      'Recipe modifier & add-on customizations',
    ],
  },
  {
    id: 'HOTEL',
    name: 'Hotel & Restaurant',
    subtitle: 'Rooms, Dine-In Tables, KOT & Invoicing',
    badge: 'Hotel Management',
    iconName: 'home',
    themeColor: '#3366CC',
    lightBg: '#EEF3FD',
    features: [
      'Room reservations & guest check-in / check-out',
      'Dine-in floor maps and room service billing',
      'Universal GST tax invoicing and receipts',
    ],
  },
  {
    id: 'MESS',
    name: 'Mess & Dining',
    subtitle: 'Monthly Passes, Attendance & Tiffin',
    badge: 'Subscription Management',
    iconName: 'layers',
    themeColor: '#166534',
    lightBg: '#EFF8F2',
    features: [
      'Monthly subscriber pass tracking & QR scanner',
      'Daily meal attendance counter',
      'Tiffin route dispatcher & weekly menus',
    ],
  },
];

interface PlanTier {
  id: string;
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  monthlyNumeric: number;
  annualNumeric: number;
  description: string;
  isPopular?: boolean;
  features: string[];
}

const INDUSTRY_PLANS: Record<IndustryCode, PlanTier[]> = {
  CAFE: [
    {
      id: 'cafe_starter',
      name: 'Counter Express',
      monthlyPrice: '₹799',
      annualPrice: '₹649',
      monthlyNumeric: 799,
      annualNumeric: 649,
      description: 'Single-counter checkout for coffee shops, bakeries & kiosk juice bars.',
      features: [
        'Single Terminal Fast POS Billing',
        'Digital & Thermal Receipt Printing',
        'Menu Catalog with Modifiers & Add-ons',
        'UPI & Cash Tender Handling',
        'Daily Revenue & Sales Summary',
      ],
    },
    {
      id: 'cafe_pro',
      name: 'Bistro & Dine-In',
      monthlyPrice: '₹1,499',
      annualPrice: '₹1,199',
      monthlyNumeric: 1499,
      annualNumeric: 1199,
      description: 'Full-service dine-in cafes with table layouts and kitchen printing.',
      isPopular: true,
      features: [
        'Interactive Floor Table Grid Map',
        'Live Kitchen Order Tickets (KOT)',
        'Table Reservation & Waitlist Tracker',
        'Recipe Costing & Inventory Auto-Deduct',
        'Multi-Cashier Profiles & Permissions',
      ],
    },
    {
      id: 'cafe_enterprise',
      name: 'QSR & Multi-Outlet',
      monthlyPrice: '₹2,799',
      annualPrice: '₹2,249',
      monthlyNumeric: 2799,
      annualNumeric: 2249,
      description: 'High-volume franchises and multi-counter quick service restaurants.',
      features: [
        'Multi-Counter Synchronized POS Terminals',
        'Kitchen Display System (KDS) Screen',
        'Centralized Inventory & Warehouse Hub',
        'Advanced Hourly Sales Analytics & Graphs',
        'Dedicated Priority 24/7 Support',
      ],
    },
  ],
  HOTEL: [
    {
      id: 'hotel_starter',
      name: 'Hotel Starter',
      monthlyPrice: '₹1,499',
      annualPrice: '₹1,199',
      monthlyNumeric: 1499,
      annualNumeric: 1199,
      description: 'Ideal for small lodges, guesthouses, and homestays up to 15 rooms.',
      features: [
        'Up to 15 Rooms Management',
        'Front Desk & Guest Directory',
        'Check-In / Check-Out Workflow',
        'Universal GST Billing & Invoicing',
      ],
    },
    {
      id: 'hotel_pro',
      name: 'Hotel Professional',
      monthlyPrice: '₹2,999',
      annualPrice: '₹2,399',
      monthlyNumeric: 2999,
      annualNumeric: 2399,
      description: 'Standard hotels & multi-floor dining restaurants.',
      isPopular: true,
      features: [
        'Up to 50 Rooms & Floor Grids',
        'Integrated Room Service Billing',
        'Housekeeping & Maintenance Tracker',
        'Comprehensive Revenue Reports & KPIs',
      ],
    },
    {
      id: 'hotel_enterprise',
      name: 'Hotel Enterprise',
      monthlyPrice: '₹5,999',
      annualPrice: '₹4,799',
      monthlyNumeric: 5999,
      annualNumeric: 4799,
      description: 'Full capabilities for luxury resorts and hotel chains.',
      features: [
        'Unlimited Rooms & Banquet Halls',
        'Multi-Building Floor Layouts',
        'Supplier Purchase Ledger & Auto-Reorder',
        'Dedicated Priority Account Manager',
      ],
    },
  ],
  MESS: [
    {
      id: 'mess_starter',
      name: 'Mess Basic',
      monthlyPrice: '₹999',
      annualPrice: '₹799',
      monthlyNumeric: 999,
      annualNumeric: 799,
      description: 'Perfect for local dining messes with up to 50 subscribers.',
      features: [
        'Up to 50 Active Members',
        'Daily Meal Attendance Counter',
        'Monthly & Weekly Pass Billing',
        'Weekly Menu Display',
      ],
    },
    {
      id: 'mess_pro',
      name: 'Mess Pro & Tiffin',
      monthlyPrice: '₹1,999',
      annualPrice: '₹1,599',
      monthlyNumeric: 1999,
      annualNumeric: 1599,
      description: 'Ideal for growing messes with delivery tiffin operations.',
      isPopular: true,
      features: [
        'Up to 250 Active Subscribers',
        'Tiffin Delivery Route Dispatcher',
        'Automated Monthly Invoicing & GST',
        'Breakfast, Lunch & Dinner Planner',
      ],
    },
    {
      id: 'mess_enterprise',
      name: 'Catering Commercial',
      monthlyPrice: '₹3,499',
      annualPrice: '₹2,799',
      monthlyNumeric: 3499,
      annualNumeric: 2799,
      description: 'Cloud kitchens & institutional catering.',
      features: [
        'Unlimited Subscribers & Routes',
        'Multi-Kitchen Fleet Management',
        'Bulk Order & Event Catering Ledger',
        'Ingredient Inventory Auto-Deduct',
      ],
    },
  ],
};

const STEPS = [
  { step: 1, title: 'Business', icon: 'grid' as const },
  { step: 2, title: 'Profile', icon: 'file-text' as const },
  { step: 3, title: 'Plan', icon: 'credit-card' as const },
  { step: 4, title: 'Launch', icon: 'check-circle' as const },
];

/* ========================================================================
 * VALIDATION UTILITIES & LUHN MOD 36 GSTIN CHECKSUM
 * ====================================================================== */
const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const computeGstinChecksum = (gstin14: string): string => {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const code = GSTIN_CHARS.indexOf(gstin14[i]);
    if (code < 0) return '';
    const factor = i % 2 === 0 ? 1 : 2;
    const product = code * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GSTIN_CHARS[(36 - (sum % 36)) % 36];
};

const validateGstinCode = (raw: string): string => {
  const v = raw.trim().toUpperCase();
  if (!v) return ''; // Optional
  if (v.length !== 15) return `GSTIN must be 15 characters (${v.length}/15)`;
  if (!/^[0-9A-Z]{15}$/.test(v)) return 'GSTIN can only contain uppercase letters and numbers';

  const stateCode = v.slice(0, 2);
  if (!/^(0[1-9]|[1-2][0-9]|3[0-7]|97|99)$/.test(stateCode)) {
    return `"${stateCode}" is not a valid 2-digit Indian State code`;
  }
  const pan = v.slice(2, 12);
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    return 'Positions 3–12 must be a valid 10-char PAN format';
  }
  if (v[13] !== 'Z') {
    return "Position 14 must be 'Z'";
  }
  const expectedCheck = computeGstinChecksum(v);
  if (expectedCheck && v[14] !== expectedCheck) {
    return `Invalid GSTIN check digit. Expected "${expectedCheck}"`;
  }
  return '';
};

const getPasswordStrength = (pwd: string) => {
  if (!pwd) return { score: 0, label: 'None', color: COLORS.border };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: '#DC2626' };
  if (score === 2) return { score: 2, label: 'Fair', color: '#D97706' };
  if (score === 3 || score === 4) return { score: 3, label: 'Good', color: '#2563EB' };
  return { score: 4, label: 'Strong', color: '#16A34A' };
};

interface GetStartedScreenProps {
  onNavigateToLogin: () => void;
}

export const GetStartedScreen: React.FC<GetStartedScreenProps> = ({ onNavigateToLogin }) => {
  const { setSession } = useAuth();
  const { language, setLanguage, tr } = useCafeLanguage();
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1: Industry
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryCode>('CAFE');

  // Step 2: Form fields
  const [businessName, setBusinessName] = useState('Boutique Cafe');
  const [ownerName, setOwnerName] = useState('');
  const [businessType, setBusinessType] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [userRole, setUserRole] = useState<'ADMIN_OWNER' | 'SINGLE_USER'>('ADMIN_OWNER');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Pune');
  const [state, setState] = useState('Maharashtra');
  const [gstin, setGstin] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Step 3: Plan selection
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('cafe_pro');

  // Submitting & Form validation
  const [submitting, setSubmitting] = useState(false);
  const [step2Submitted, setStep2Submitted] = useState(false);

  const pwdStrength = getPasswordStrength(adminPassword);

  /* -------------------------------------------------------------------------
   * Step 1 Validation
   * ----------------------------------------------------------------------- */
  const handleNextFromStep1 = () => {
    setCurrentStep(2);
  };

  /* -------------------------------------------------------------------------
   * Step 2 Validation
   * ----------------------------------------------------------------------- */
  const handleNextFromStep2 = () => {
    setStep2Submitted(true);
    const trimmedBiz = businessName.trim();
    if (trimmedBiz.length < 2) {
      toast.warning('Business / Cafe name must be at least 2 characters.');
      return;
    }
    const trimmedOwner = ownerName.trim();
    if (trimmedOwner.length < 2) {
      toast.warning('Username must be at least 2 characters.');
      return;
    }
    const cleanMobile = mobile.trim().replace(/\D/g, '');
    if (cleanMobile.length !== 10 || !/^[6-9]/.test(cleanMobile)) {
      toast.warning('Please enter a valid 10-digit contact phone number starting with 6, 7, 8 or 9.');
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      toast.warning('Please enter a valid email address.');
      return;
    }
    if (address.trim().length < 4) {
      toast.warning('Please enter your business address (min 4 characters).');
      return;
    }
    if (city.trim().length < 2) {
      toast.warning('Please enter your city.');
      return;
    }
    if (state.trim().length < 2) {
      toast.warning('Please enter your state.');
      return;
    }

    if (gstin.trim()) {
      const gstinErr = validateGstinCode(gstin);
      if (gstinErr) {
        toast.warning(gstinErr);
        return;
      }
    }

    if (adminPassword.length < 6) {
      toast.warning('Password must be at least 6 characters.');
      return;
    }
    if (adminPassword !== confirmPassword) {
      toast.warning('Passwords do not match. Please verify confirmation.');
      return;
    }

    // Adapt selected plan for the chosen industry
    if (selectedIndustry === 'CAFE' && !selectedPlanId.startsWith('cafe_')) {
      setSelectedPlanId('cafe_pro');
    } else if (selectedIndustry === 'HOTEL' && !selectedPlanId.startsWith('hotel_')) {
      setSelectedPlanId('hotel_pro');
    } else if (selectedIndustry === 'MESS' && !selectedPlanId.startsWith('mess_')) {
      setSelectedPlanId('mess_pro');
    }

    setCurrentStep(3);
  };

  /* -------------------------------------------------------------------------
   * Step 3 Next
   * ----------------------------------------------------------------------- */
  const handleNextFromStep3 = () => {
    setCurrentStep(4);
  };

  /* -------------------------------------------------------------------------
   * Step 4: Submit & Launch
   * ----------------------------------------------------------------------- */
  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      const payload: OnboardingPayload = {
        industryType: selectedIndustry,
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        businessType,
        userRole,
        mobile: mobile.trim(),
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        gstin: gstin.trim() ? gstin.trim().toUpperCase() : undefined,
        planId: selectedPlanId,
        billingCycle,
        adminPassword,
      };

      const res = await onboardingService.completeOnboarding(payload);
      toast.saved(`Welcome to ${businessName.trim()}! User ID: ${res.user?.username || ownerName.trim()}`);
      await setSession(res.user, res.token);
    } catch (e: any) {
      toast.error(e?.message || 'Could not complete setup. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentPlans = INDUSTRY_PLANS[selectedIndustry] || INDUSTRY_PLANS.CAFE;
  const currentPlan = currentPlans.find((p) => p.id === selectedPlanId) || currentPlans[1];

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (currentStep > 1) {
                setCurrentStep((prev) => prev - 1);
              } else {
                onNavigateToLogin();
              }
            }}
          >
            <Feather name="arrow-left" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>{tr('Get Started')}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 2, borderWidth: 1, borderColor: '#E2E8F0' }}>
            {(['English', 'Hindi', 'Marathi'] as const).map((l) => (
              <TouchableOpacity
                key={l}
                onPress={() => setLanguage(l)}
                style={{
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderRadius: 6,
                  backgroundColor: language === l ? '#FFFFFF' : 'transparent',
                }}
              >
                <Text style={{
                  fontSize: 11,
                  fontWeight: language === l ? '700' : '500',
                  color: language === l ? '#0F172A' : '#64748B',
                }}>
                  {l === 'English' ? 'EN' : l === 'Hindi' ? 'हिन्दी' : 'मराठी'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity onPress={onNavigateToLogin} style={styles.signInBtn}>
            <Text style={styles.signInText}>{tr('Sign In')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stepper Progress Bar */}
      <View style={styles.stepperContainer}>
        {STEPS.map((s, idx) => {
          const isActive = s.step === currentStep;
          const isDone = s.step < currentStep;
          return (
            <React.Fragment key={s.step}>
              <TouchableOpacity
                onPress={() => {
                  if (s.step < currentStep) setCurrentStep(s.step);
                }}
                disabled={s.step > currentStep}
                style={styles.stepItem}
              >
                <View
                  style={[
                    styles.stepBadge,
                    isActive && styles.stepBadgeActive,
                    isDone && styles.stepBadgeDone,
                  ]}
                >
                  {isDone ? (
                    <Feather name="check" size={13} color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[
                        styles.stepBadgeText,
                        isActive && styles.stepBadgeTextActive,
                      ]}
                    >
                      {s.step}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepTitle,
                    isActive && styles.stepTitleActive,
                    isDone && styles.stepTitleDone,
                  ]}
                >
                  {tr(s.title)}
                </Text>
              </TouchableOpacity>
              {idx < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepConnector,
                    isDone && styles.stepConnectorDone,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      {/* Main Content Area */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GsapScreenWrapper duration={0.35} ease="power2.out">
          {/* =================================================================
           * STEP 1: CHOOSE BUSINESS
           * =============================================================== */}
          {currentStep === 1 && (
            <GsapAnimatedItem style={styles.stepCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.iconCircle}>
                  <Feather name="grid" size={22} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepHeading}>{tr("Choose your business type")}</Text>
                  <Text style={styles.stepSubheading}>
                    {tr("Select the operational model that matches your venue")}
                  </Text>
                </View>
              </View>

              <View style={styles.optionsList}>
                {BUSINESS_OPTIONS.map((opt) => {
                  const isSelected = selectedIndustry === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.businessOptionCard,
                        isSelected && {
                          borderColor: opt.themeColor,
                          backgroundColor: opt.lightBg,
                        },
                      ]}
                      onPress={() => setSelectedIndustry(opt.id)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.optTopRow}>
                        <View
                          style={[
                            styles.optIconBox,
                            { backgroundColor: opt.themeColor },
                          ]}
                        >
                          <Feather name={opt.iconName} size={20} color="#FFFFFF" />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <View style={styles.badgeRow}>
                            <Text style={styles.optTitle}>{tr(opt.name)}</Text>
                            {opt.badge ? (
                              <View
                                style={[
                                  styles.optBadge,
                                  { backgroundColor: isSelected ? opt.themeColor : COLORS.subtle },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.optBadgeText,
                                    { color: isSelected ? '#FFFFFF' : COLORS.textSecondary },
                                  ]}
                                >
                                  {tr(opt.badge)}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.optSubtitle}>{tr(opt.subtitle)}</Text>
                        </View>
                        <View
                          style={[
                            styles.radioCircle,
                            isSelected && {
                              borderColor: opt.themeColor,
                              backgroundColor: opt.themeColor,
                            },
                          ]}
                        >
                          {isSelected && <Feather name="check" size={14} color="#FFFFFF" />}
                        </View>
                      </View>

                      {/* Feature Bullet Points */}
                      <View style={styles.featuresList}>
                        {opt.features.map((feat, fIdx) => (
                          <View key={fIdx} style={styles.featureItem}>
                            <Feather
                              name="check-circle"
                              size={13}
                              color={isSelected ? opt.themeColor : COLORS.textPlaceholder}
                            />
                            <Text style={styles.featureText}>{tr(feat)}</Text>
                          </View>
                        ))}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={styles.primaryActionButton}
                onPress={handleNextFromStep1}
              >
                <Text style={styles.primaryActionText}>{tr("Next Step")}</Text>
                <Feather name="arrow-right" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </GsapAnimatedItem>
          )}

          {/* =================================================================
           * STEP 2: BUSINESS PROFILE SETUP
           * =============================================================== */}
          {currentStep === 2 && (
            <GsapAnimatedItem style={styles.stepCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.iconCircle}>
                  <Feather name="file-text" size={22} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepHeading}>{tr("Business Profile")}</Text>
                  <Text style={styles.stepSubheading}>
                    {tr("Enter credentials to access terminal")}
                  </Text>
                </View>
              </View>

              {/* Form Inputs */}
              <ThemedValidatedInput
                label={tr("Business / Cafe Name") + " *"}
                value={businessName}
                onChangeText={setBusinessName}
                placeholder="e.g. AJALKAR Cafe & Bistro"
                error={!businessName.trim() ? "Business / Cafe Name is required" : businessName.trim().length < 2 ? "Minimum 2 characters required" : null}
                isValid={Boolean(businessName.trim().length >= 2)}
                required
                forceValidate={step2Submitted}
                leftIcon="coffee"
              />

              <ThemedValidatedInput
                label={tr("Username") + " *"}
                value={ownerName}
                onChangeText={setOwnerName}
                placeholder="e.g. Om More"
                error={!ownerName.trim() ? "Username is required" : ownerName.trim().length < 2 ? "Minimum 2 characters required" : null}
                isValid={Boolean(ownerName.trim().length >= 2)}
                required
                forceValidate={step2Submitted}
                leftIcon="user"
              />

              {/* Business Type Selection */}
              <View style={styles.selectorSection}>
                <Text style={styles.selectorFieldLabel}>
                  {tr("Business Type")} <Text style={{ color: '#EF4444' }}>*</Text>
                </Text>
                <View style={styles.selectorGrid}>
                  <TouchableOpacity
                    style={[
                      styles.selectorCard,
                      businessType === 'SINGLE' && styles.selectorCardActive,
                    ]}
                    onPress={() => setBusinessType('SINGLE')}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.selectorIconBox, businessType === 'SINGLE' && styles.selectorIconBoxActive]}>
                      <Feather name="home" size={18} color={businessType === 'SINGLE' ? '#FFFFFF' : COLORS.textSecondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.selectorTitleRow}>
                        <Text style={[styles.selectorTitle, businessType === 'SINGLE' && styles.selectorTitleActive]}>
                          {tr("Single Outlet")}
                        </Text>
                        <View style={[styles.selectorRadioCircle, businessType === 'SINGLE' && styles.selectorRadioCircleActive]}>
                          {businessType === 'SINGLE' && <View style={styles.selectorRadioInner} />}
                        </View>
                      </View>
                      <Text style={styles.selectorDesc}>
                        {tr("Single branch / standalone location")}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.selectorCard,
                      businessType === 'MULTIPLE' && styles.selectorCardActive,
                    ]}
                    onPress={() => {
                      setBusinessType('MULTIPLE');
                      setUserRole('ADMIN_OWNER');
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.selectorIconBox, businessType === 'MULTIPLE' && styles.selectorIconBoxActive]}>
                      <Feather name="layers" size={18} color={businessType === 'MULTIPLE' ? '#FFFFFF' : COLORS.textSecondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.selectorTitleRow}>
                        <Text style={[styles.selectorTitle, businessType === 'MULTIPLE' && styles.selectorTitleActive]}>
                          {tr("Multi-Outlet")}
                        </Text>
                        <View style={[styles.selectorRadioCircle, businessType === 'MULTIPLE' && styles.selectorRadioCircleActive]}>
                          {businessType === 'MULTIPLE' && <View style={styles.selectorRadioInner} />}
                        </View>
                      </View>
                      <Text style={styles.selectorDesc}>
                        {tr("Multiple branches & centralized control")}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Account Role Selection */}
              <View style={styles.selectorSection}>
                <Text style={styles.selectorFieldLabel}>
                  {tr("Account Role")} <Text style={{ color: '#EF4444' }}>*</Text>
                </Text>
                <View style={styles.selectorGrid}>
                  <TouchableOpacity
                    style={[
                      styles.selectorCard,
                      userRole === 'ADMIN_OWNER' && styles.selectorCardActive,
                    ]}
                    onPress={() => setUserRole('ADMIN_OWNER')}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.selectorIconBox, userRole === 'ADMIN_OWNER' && styles.selectorIconBoxActive]}>
                      <Feather name="shield" size={18} color={userRole === 'ADMIN_OWNER' ? '#FFFFFF' : COLORS.textSecondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.selectorTitleRow}>
                        <Text style={[styles.selectorTitle, userRole === 'ADMIN_OWNER' && styles.selectorTitleActive]}>
                          {tr("Admin / Owner")}
                        </Text>
                        <View style={[styles.selectorRadioCircle, userRole === 'ADMIN_OWNER' && styles.selectorRadioCircleActive]}>
                          {userRole === 'ADMIN_OWNER' && <View style={styles.selectorRadioInner} />}
                        </View>
                      </View>
                      <Text style={styles.selectorDesc}>
                        {tr("Full owner and branch management access")}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.selectorCard,
                      userRole === 'SINGLE_USER' && styles.selectorCardActive,
                      businessType === 'MULTIPLE' && { opacity: 0.5 },
                    ]}
                    onPress={() => {
                      if (businessType === 'MULTIPLE') {
                        toast.warning('Multi-branch accounts require Admin / Owner role.');
                        return;
                      }
                      setUserRole('SINGLE_USER');
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.selectorIconBox, userRole === 'SINGLE_USER' && styles.selectorIconBoxActive]}>
                      <Feather name="user" size={18} color={userRole === 'SINGLE_USER' ? '#FFFFFF' : COLORS.textSecondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.selectorTitleRow}>
                        <Text style={[styles.selectorTitle, userRole === 'SINGLE_USER' && styles.selectorTitleActive]}>
                          {tr("Single User")}
                        </Text>
                        <View style={[styles.selectorRadioCircle, userRole === 'SINGLE_USER' && styles.selectorRadioCircleActive]}>
                          {userRole === 'SINGLE_USER' && <View style={styles.selectorRadioInner} />}
                        </View>
                      </View>
                      <Text style={styles.selectorDesc}>
                        {tr("Counter & POS billing operator")}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formRow}>
                <ThemedValidatedInput
                  label={tr("Contact Phone Number") + " *"}
                  value={mobile}
                  onChangeText={(t) => setMobile(t.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  keyboardType="numeric"
                  maxLength={10}
                  error={mobile.length > 0 && !isValidPhone(mobile) ? "Enter a valid 10-digit mobile number" : (!mobile ? "Mobile number is required" : null)}
                  isValid={Boolean(mobile && isValidPhone(mobile))}
                  required
                  forceValidate={step2Submitted}
                  leftIcon="phone"
                  containerStyle={{ flex: 1, marginRight: 8 }}
                />

                <ThemedValidatedInput
                  label={tr("Email Address") + " *"}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="cafe@ajalkar.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={email.length > 0 && !isValidEmail(email) ? "Enter a valid email address" : (!email ? "Email address is required" : null)}
                  isValid={Boolean(email && isValidEmail(email))}
                  required
                  forceValidate={step2Submitted}
                  leftIcon="mail"
                  containerStyle={{ flex: 1, marginLeft: 8 }}
                />
              </View>

              <ThemedValidatedInput
                label={tr("Business Address") + " *"}
                value={address}
                onChangeText={setAddress}
                placeholder="Shop 12, Main Street, Near City Center"
                error={!address.trim() ? "Address is required" : address.trim().length < 4 ? "Minimum 4 characters required" : null}
                isValid={Boolean(address.trim().length >= 4)}
                required
                forceValidate={step2Submitted}
                leftIcon="map-pin"
              />

              <View style={styles.formRow}>
                <ThemedValidatedInput
                  label={tr("City") + " *"}
                  value={city}
                  onChangeText={setCity}
                  placeholder="Pune"
                  error={!city.trim() ? "City is required" : null}
                  isValid={Boolean(city.trim().length >= 2)}
                  required
                  forceValidate={step2Submitted}
                  leftIcon="map"
                  containerStyle={{ flex: 1, marginRight: 8 }}
                />

                <ThemedValidatedInput
                  label={tr("State") + " *"}
                  value={state}
                  onChangeText={setState}
                  placeholder="Maharashtra"
                  error={!state.trim() ? "State is required" : null}
                  isValid={Boolean(state.trim().length >= 2)}
                  required
                  forceValidate={step2Submitted}
                  leftIcon="compass"
                  containerStyle={{ flex: 1, marginLeft: 8 }}
                />
              </View>

              <ThemedValidatedInput
                label={tr("GSTIN") + " (" + tr("Optional") + ")"}
                value={gstin}
                onChangeText={(t) => setGstin(t.toUpperCase())}
                placeholder="27AAAAA0000A1Z5"
                autoCapitalize="characters"
                maxLength={15}
                error={gstin ? validateGstinCode(gstin) : null}
                isValid={Boolean(gstin && !validateGstinCode(gstin))}
                helperText="15-char Tax ID"
                leftIcon="shield"
              />

              {/* Password Setup */}
              <ThemedValidatedInput
                label={tr("Password") + " *"}
                value={adminPassword}
                onChangeText={setAdminPassword}
                placeholder="Create secure admin password"
                secureTextEntry={!showPassword}
                error={adminPassword.length > 0 && adminPassword.length < 6 ? "Password must be at least 6 characters" : (!adminPassword ? "Password is required" : null)}
                isValid={Boolean(adminPassword.length >= 6)}
                required
                forceValidate={step2Submitted}
                leftIcon="lock"
                rightAction={
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={16}
                      color={COLORS.textSecondary}
                    />
                  </TouchableOpacity>
                }
              />

              {/* Password Strength Meter */}
              {adminPassword.length > 0 && (
                <View style={[styles.strengthWrap, { marginTop: -8, marginBottom: 12 }]}>
                  <View style={styles.strengthBarBg}>
                    <View
                      style={[
                        styles.strengthBarFill,
                        {
                          width: `${(pwdStrength.score / 4) * 100}%`,
                          backgroundColor: pwdStrength.color,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.strengthLabel, { color: pwdStrength.color }]}>
                    Security: {pwdStrength.label}
                  </Text>
                </View>
              )}

              <ThemedValidatedInput
                label={tr("Confirm Password") + " *"}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter admin password"
                secureTextEntry={!showConfirmPassword}
                error={confirmPassword.length > 0 && adminPassword !== confirmPassword ? "Passwords do not match" : (!confirmPassword ? "Confirm password is required" : null)}
                isValid={Boolean(confirmPassword && adminPassword === confirmPassword && adminPassword.length >= 6)}
                required
                forceValidate={step2Submitted}
                leftIcon="check-circle"
                rightAction={
                  <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                    <Feather
                      name={showConfirmPassword ? 'eye-off' : 'eye'}
                      size={16}
                      color={COLORS.textSecondary}
                    />
                  </TouchableOpacity>
                }
              />

              {/* Action Buttons */}
              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => setCurrentStep(1)}
                >
                  <Feather name="arrow-left" size={16} color={COLORS.primary} />
                  <Text style={styles.secondaryButtonText}>{tr("Back")}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryActionButton, { flex: 1, marginLeft: 12 }]}
                  onPress={handleNextFromStep2}
                >
                  <Text style={styles.primaryActionText}>{tr("Next Step")}</Text>
                  <Feather name="arrow-right" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </GsapAnimatedItem>
          )}

          {/* =================================================================
           * STEP 3: PLAN SELECTION
           * =============================================================== */}
          {currentStep === 3 && (
            <GsapAnimatedItem style={styles.stepCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.iconCircle}>
                  <Feather name="credit-card" size={22} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepHeading}>{tr("Select Plan")}</Text>
                  <Text style={styles.stepSubheading}>
                    Flexible plans designed to grow with your business
                  </Text>
                </View>
              </View>

              {/* Monthly vs Annual Toggle */}
              <View style={styles.billingToggleWrap}>
                <TouchableOpacity
                  style={[
                    styles.toggleBtn,
                    billingCycle === 'MONTHLY' && styles.toggleBtnActive,
                  ]}
                  onPress={() => setBillingCycle('MONTHLY')}
                >
                  <Text
                    style={[
                      styles.toggleBtnText,
                      billingCycle === 'MONTHLY' && styles.toggleBtnTextActive,
                    ]}
                  >
                    {tr("Monthly")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.toggleBtn,
                    billingCycle === 'ANNUAL' && styles.toggleBtnActive,
                  ]}
                  onPress={() => setBillingCycle('ANNUAL')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text
                      style={[
                        styles.toggleBtnText,
                        billingCycle === 'ANNUAL' && styles.toggleBtnTextActive,
                      ]}
                    >
                      {tr("Annual")}
                    </Text>
                    <View style={styles.discountBadge}>
                      <Text style={styles.discountBadgeText}>{tr("Save 20%")}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Plan Cards */}
              <View style={{ gap: 14, marginVertical: 14 }}>
                {currentPlans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  const price =
                    billingCycle === 'ANNUAL' ? plan.annualPrice : plan.monthlyPrice;

                  return (
                    <TouchableOpacity
                      key={plan.id}
                      style={[
                        styles.planCard,
                        isSelected && styles.planCardSelected,
                        plan.isPopular && !isSelected && { borderColor: '#E8CFB8' },
                      ]}
                      onPress={() => setSelectedPlanId(plan.id)}
                      activeOpacity={0.85}
                    >
                      {plan.isPopular && (
                        <View style={styles.popularRibbon}>
                          <Text style={styles.popularRibbonText}>{tr("Popular")}</Text>
                        </View>
                      )}

                      <View style={styles.planCardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.planName}>{tr(plan.name)}</Text>
                          <Text style={styles.planDesc}>{tr(plan.description)}</Text>
                        </View>

                        <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                            <Text style={styles.planPrice}>{price}</Text>
                            <Text style={styles.planCycle}>
                              /{billingCycle === 'ANNUAL' ? 'yr' : 'mo'}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Feature Checklist */}
                      <View style={styles.planFeatures}>
                        {plan.features.map((feat, fIdx) => (
                          <View key={fIdx} style={styles.planFeatureRow}>
                            <Feather
                              name="check"
                              size={14}
                              color={isSelected ? COLORS.primary : '#16A34A'}
                            />
                            <Text style={styles.planFeatureText}>{tr(feat)}</Text>
                          </View>
                        ))}
                      </View>

                      <View style={styles.planSelectFooter}>
                        <View
                          style={[
                            styles.radioCircle,
                            isSelected && {
                              borderColor: COLORS.primary,
                              backgroundColor: COLORS.primary,
                            },
                          ]}
                        >
                          {isSelected && <Feather name="check" size={14} color="#FFFFFF" />}
                        </View>
                        <Text
                          style={[
                            styles.planSelectLabel,
                            isSelected && { color: COLORS.primary, fontWeight: '800' },
                          ]}
                        >
                          {isSelected ? tr("Selected Plan") : tr("Tap to Choose")}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Action Buttons */}
              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => setCurrentStep(2)}
                >
                  <Feather name="arrow-left" size={16} color={COLORS.primary} />
                  <Text style={styles.secondaryButtonText}>{tr("Back")}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryActionButton, { flex: 1, marginLeft: 12 }]}
                  onPress={handleNextFromStep3}
                >
                  <Text style={styles.primaryActionText}>{tr("Next Step")}</Text>
                  <Feather name="arrow-right" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </GsapAnimatedItem>
          )}

          {/* =================================================================
           * STEP 4: CONFIRMATION & LAUNCH
           * =============================================================== */}
          {currentStep === 4 && (
            <GsapAnimatedItem style={styles.stepCard}>
              <View style={styles.sectionHeader}>
                <View style={[styles.iconCircle, { backgroundColor: '#EBF7EE' }]}>
                  <Feather name="check-circle" size={24} color="#166534" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepHeading}>{tr("Review & Activate Terminal")}</Text>
                  <Text style={styles.stepSubheading}>
                    Verify setup configuration before deploying your cafe
                  </Text>
                </View>
              </View>

              {/* Summary Overview Card */}
              <View style={styles.summaryBox}>
                <View style={styles.summaryHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.summaryTitle}>{businessName}</Text>
                    <Text style={styles.summarySubtitle}>
                      {selectedIndustry === 'CAFE'
                        ? 'Boutique Cafe & Bistro'
                        : selectedIndustry === 'HOTEL'
                        ? 'Hotel & Restaurant'
                        : 'Mess & Dining'}{' '}
                      • {city}, {state}
                    </Text>
                  </View>
                  <View style={styles.verifiedBadge}>
                    <Feather name="shield" size={12} color="#16A34A" />
                    <Text style={styles.verifiedText}>{tr("Ready to Launch")}</Text>
                  </View>
                </View>

                <View style={styles.summaryDivider} />

                {/* Key-Value Details */}
                <View style={styles.summaryGrid}>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>{tr("Owner Name (User ID)")}</Text>
                    <Text style={[styles.summaryColVal, { color: COLORS.primary, fontWeight: '700' }]}>{ownerName.trim() || 'Admin'}</Text>
                  </View>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>{tr("Contact Phone Number")}</Text>
                    <Text style={styles.summaryColVal}>+91 {mobile}</Text>
                  </View>
                </View>

                <View style={[styles.summaryGrid, { marginTop: 10 }]}>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>{tr("Business Type")}</Text>
                    <Text style={styles.summaryColVal}>
                      {businessType === 'MULTIPLE' ? tr("Multi-Outlet Network") : tr("Single Outlet / Branch")}
                    </Text>
                  </View>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>{tr("Account Role")}</Text>
                    <Text style={styles.summaryColVal}>
                      {userRole === 'ADMIN_OWNER' ? tr("Admin / Owner (Full Access)") : tr("Single User Operator")}
                    </Text>
                  </View>
                </View>

                <View style={[styles.summaryGrid, { marginTop: 10 }]}>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>{tr("Email Address")}</Text>
                    <Text style={styles.summaryColVal}>{email}</Text>
                  </View>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>{tr("GSTIN")}</Text>
                    <Text style={styles.summaryColVal}>
                      {gstin ? gstin : 'Unregistered (Regular Composition)'}
                    </Text>
                  </View>
                </View>

                <View style={styles.summaryDivider} />

                {/* Plan Summary */}
                <View style={styles.planSummaryRow}>
                  <View>
                    <Text style={styles.planSummaryLabel}>{tr("Subscribed Tier")}</Text>
                    <Text style={styles.planSummaryName}>{tr(currentPlan.name)}</Text>
                    <Text style={styles.planSummaryCycle}>
                      Billing: {billingCycle === 'ANNUAL' ? 'Annual (20% Off)' : 'Monthly Standard'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.planSummaryPrice}>
                      {billingCycle === 'ANNUAL'
                        ? currentPlan.annualPrice
                        : currentPlan.monthlyPrice}
                    </Text>
                    <Text style={styles.planSummaryTax}>+ Applicable Taxes</Text>
                  </View>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => setCurrentStep(3)}
                  disabled={submitting}
                >
                  <Feather name="arrow-left" size={16} color={COLORS.primary} />
                  <Text style={styles.secondaryButtonText}>{tr("Back")}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.primaryActionButton,
                    { flex: 1, marginLeft: 12 },
                    submitting && { opacity: 0.75 },
                  ]}
                  onPress={handleFinalSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryActionText}>{tr("Complete Registration")}</Text>
                      <Feather name="zap" size={18} color="#FFFFFF" />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </GsapAnimatedItem>
          )}
        </GsapScreenWrapper>
      </ScrollView>
    </View>
  );
};

/* ========================================================================
 * STYLES
 * ====================================================================== */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 48 : 36,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  signInBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  signInText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },

  /* Stepper */
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeActive: {
    backgroundColor: COLORS.primary,
  },
  stepBadgeDone: {
    backgroundColor: '#16A34A',
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stepBadgeTextActive: {
    color: '#FFFFFF',
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  stepTitleActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  stepTitleDone: {
    color: '#16A34A',
  },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  stepConnectorDone: {
    backgroundColor: '#16A34A',
  },

  /* Main Body */
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 40,
  },
  stepCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: SPACING.lg,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  stepSubheading: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  /* Step 1 Options */
  optionsList: {
    gap: 12,
    marginBottom: SPACING.lg,
  },
  businessOptionCard: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  optTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optIconBox: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  optBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  optBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  optSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  featuresList: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    gap: 6,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureText: {
    fontSize: 11,
    color: COLORS.textPrimary,
  },

  /* Step 2 Form */
  formGroup: {
    marginBottom: SPACING.md,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  phonePrefix: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  strengthWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  strengthBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthBarFill: {
    height: '100%',
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '700',
  },

  /* Step 3 Plans */
  billingToggleWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.lg,
    padding: 3,
    marginBottom: SPACING.sm,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.card,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  toggleBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  discountBadge: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  discountBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  planCard: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    position: 'relative',
    overflow: 'hidden',
  },
  planCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FAF5EE',
  },
  popularRibbon: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderBottomLeftRadius: RADIUS.md,
  },
  popularRibbonText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  planName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  planDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  planCycle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 2,
  },
  planFeatures: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingTop: 8,
    gap: 5,
  },
  planFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planFeatureText: {
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  planSelectFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  planSelectLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  /* Step 4 Confirmation */
  summaryBox: {
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  summarySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EBF7EE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#16A34A',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCol: {
    flex: 1,
  },
  summaryColLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  summaryColVal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  planSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planSummaryLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  planSummaryName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  planSummaryCycle: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  planSummaryPrice: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  planSummaryTax: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF5EE',
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E8CFB8',
    marginBottom: SPACING.md,
  },
  securityNoteText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
  },

  /* Buttons */
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  primaryActionButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButton: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },

  /* Business Type & Role Selectors */
  selectorSection: {
    marginBottom: 16,
  },
  selectorFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  selectorGrid: {
    gap: 10,
  },
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  selectorCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFFBEB',
  },
  selectorIconBox: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorIconBoxActive: {
    backgroundColor: COLORS.primary,
  },
  selectorTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  selectorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  selectorTitleActive: {
    color: COLORS.primary,
  },
  selectorDesc: {
    fontSize: 11,
    color: '#64748B',
  },
  selectorRadioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorRadioCircleActive: {
    borderColor: COLORS.primary,
  },
  selectorRadioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: COLORS.primary,
  },
});
