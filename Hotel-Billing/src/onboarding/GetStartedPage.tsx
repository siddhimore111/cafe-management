import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useIndustry } from '../context/IndustryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { onboardingService, OnboardingPayload } from '../services/onboardingService';
import { cafeService } from '../services/cafeService';
import { isOwnerUser } from '../routes/OwnerGuard';
import { sanitizeMobileInput, isValidMobile } from '../utils/phoneUtils';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { CafeLanguageSelector } from '../cafe/components/CafeLanguageSelector';
import {
  Building2,
  UtensilsCrossed,
  Coffee,
  Check,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  Lock,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  BadgeIndianRupee,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  HelpCircle,
  X,
  GitBranch,
  Store,
  Users,
} from 'lucide-react';

export type IndustryCode = 'HOTEL' | 'MESS' | 'CAFE';

interface BusinessOption {
  id: IndustryCode;
  name: string;
  subtitle: string;
  description: string;
  icon: React.ReactNode;
  badge: string;
  themeColor: string;
  secondaryColor: string;
  highlightColor: string;
  lightBg: string;
  features: string[];
}

const BUSINESS_OPTIONS: BusinessOption[] = [
  {
    id: 'HOTEL',
    name: 'Hotel / Restaurant',
    subtitle: 'Rooms, Dine-In Tables, KOT & POS',
    description: 'Comprehensive management for Hotels & Restaurants with room check-in/out, dining table maps, kitchen KOT, food menus, and combined billing.',
    icon: <Building2 size={32} />,
    badge: 'Hotel & Restaurant Management',
    themeColor: '#3366CC',
    secondaryColor: '#B45309',
    highlightColor: '#F59E0B',
    lightBg: '#FFF7ED',
    features: [
      'Hotel Rooms & Guest Check-In/Out',
      'Restaurant Dine-In Tables & Live KOT',
      'Food & Beverage Billing & Invoices',
    ],
  },
  {
    id: 'MESS',
    name: 'Mess & Dining',
    subtitle: 'Subscription & Tiffin Service',
    description: 'Manage monthly passes, daily meal attendance counters, tiffin route dispatch & menus.',
    icon: <UtensilsCrossed size={32} />,
    badge: 'Subscriptions & Tiffin',
    themeColor: '#3366CC',
    secondaryColor: '#166534',
    highlightColor: '#22C55E',
    lightBg: '#EBF7EE',
    features: ['Monthly Subscriber Passes', 'Daily Attendance Counter', 'Tiffin Route Dispatcher'],
  },
  {
    id: 'CAFE',
    name: 'Cafe & Bistro',
    subtitle: 'Table POS & Fast Counter',
    description: 'Visual table layout maps, high-speed touchscreen order counter, live KOT & thermal receipts.',
    icon: <Coffee size={32} />,
    badge: 'Table POS & Kitchen',
    themeColor: '#A56F63',
    secondaryColor: '#6F453C',
    highlightColor: '#C68B5C',
    lightBg: '#FCF8F6',
    features: ['Interactive Table Floor Layout', 'Fast Touchscreen POS Orders', 'Instant Kitchen KOT Dispatch'],
  },
];

interface PlanTier {
  id: string;
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  description: string;
  isPopular?: boolean;
  features: string[];
}

const INDUSTRY_PLANS: Record<IndustryCode, PlanTier[]> = {
  HOTEL: [
    {
      id: 'hotel_starter',
      name: 'Hotel Starter',
      monthlyPrice: '₹1,499',
      annualPrice: '₹1,199',
      description: 'Ideal for small lodges, guesthouses, and homestays with up to 15 rooms.',
      features: [
        'Up to 15 Rooms Management',
        'Front Desk & Guest Directory',
        'Check-in / Check-out Workflow',
        'Universal GST Billing & Invoicing',
        'Daily Occupancy Statistics',
      ],
    },
    {
      id: 'hotel_pro',
      name: 'Hotel Professional',
      monthlyPrice: '₹2,999',
      annualPrice: '₹2,399',
      description: 'Best for standard hotels & multi-floor dining restaurants.',
      isPopular: true,
      features: [
        'Up to 50 Rooms & Floor Grids',
        'Integrated Room Service Billing',
        'Housekeeping & Maintenance Tracker',
        'Inventory & Linen Stock Deductions',
        'Comprehensive Revenue Reports & KPIs',
      ],
    },
    {
      id: 'hotel_enterprise',
      name: 'Hotel Enterprise',
      monthlyPrice: '₹5,999',
      annualPrice: '₹4,799',
      description: 'Full capabilities for luxury resorts, hotel chains, and multi-property groups.',
      features: [
        'Unlimited Rooms & Banquet Halls',
        'Multi-Building Floor Layouts',
        'Multi-Tender Advanced Invoicing',
        'Supplier Purchase Ledger & Auto-Reorder',
        'Dedicated Priority 24/7 Support',
      ],
    },
  ],
  MESS: [
    {
      id: 'mess_starter',
      name: 'Mess Basic',
      monthlyPrice: '₹999',
      annualPrice: '₹799',
      description: 'Perfect for local dining messes with up to 50 active subscribers.',
      features: [
        'Up to 50 Active Members',
        'Daily Meal Attendance Counter',
        'Monthly & Weekly Pass Billing',
        'Basic Weekly Menu Display',
        'Payment Status Ledger',
      ],
    },
    {
      id: 'mess_pro',
      name: 'Mess Pro & Tiffin',
      monthlyPrice: '₹1,999',
      annualPrice: '₹1,599',
      description: 'Ideal for growing messes with delivery tiffin operations.',
      isPopular: true,
      features: [
        'Up to 250 Active Subscribers',
        'Tiffin Delivery Route Dispatcher',
        'Automated Attendance Tracker',
        'Weekly Breakfast/Lunch/Dinner Planner',
        'Automated Monthly Invoicing & GST',
      ],
    },
    {
      id: 'mess_enterprise',
      name: 'Catering Commercial',
      monthlyPrice: '₹3,499',
      annualPrice: '₹2,799',
      description: 'Full-scale solution for commercial cloud kitchens & university catering.',
      features: [
        'Unlimited Subscribers & Routes',
        'Multi-Kitchen Fleet Management',
        'Bulk Order & Event Catering Ledger',
        'Real-time WhatsApp Delivery Alerts',
        'Ingredient Inventory Tracker',
      ],
    },
  ],
  CAFE: [
    {
      id: 'cafe_starter',
      name: 'Counter Express',
      monthlyPrice: '₹799',
      annualPrice: '₹649',
      description: 'Fast single-counter checkout for coffee shops, juice bars, and bakeries.',
      features: [
        'Single Terminal Fast POS',
        'Digital & Thermal Receipt Billing',
        'Menu Item Catalog with Modifiers',
        'UPI & Cash Tender Handling',
        'Daily Sales & Revenue Summary',
      ],
    },
    {
      id: 'cafe_pro',
      name: 'Bistro & Dine-In',
      monthlyPrice: '₹1,499',
      annualPrice: '₹1,199',
      description: 'Full-service dine-in cafes with table layouts and kitchen printing.',
      isPopular: true,
      features: [
        'Interactive Floor Table Grid Map',
        'Live Kitchen Order Tickets (KOT)',
        'Table Reservation & Waitlist Tracker',
        'Recipe Costing & Inventory Auto-Deduct',
        'Multi-Cashier Login Profiles',
      ],
    },
    {
      id: 'cafe_enterprise',
      name: 'QSR & Multi-Outlet',
      monthlyPrice: '₹2,799',
      annualPrice: '₹2,249',
      description: 'High-volume franchises and multi-counter quick service restaurants.',
      features: [
        'Multi-Counter POS Terminals',
        'Kitchen Display System (KDS) Screen',
        'Centralized Inventory & Warehouse Hub',
        'Advanced Hourly Sales Analytics',
        'Dedicated Account Manager',
      ],
    },
  ],
};

const STEPS = [
  { step: 1, label: 'Choose Business' },
  { step: 2, label: 'Business Registration Setup' },
  { step: 3, label: 'Select Plan' },
  { step: 4, label: 'Confirmation' },
];

/* ========================================================================
 * ADVANCED VALIDATION HELPERS
 * ====================================================================== */

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Computes the 15th GSTIN check digit (Position 15) using the official
 * Luhn mod 36 algorithm, based on the first 14 characters.
 *
 * GSTIN structure reference:
 *  1-2   : State / UT code (2 digits, Indian Census codes)
 *  3-12  : PAN of the taxpayer (10 chars, AAAAA9999A)
 *  13    : Entity number (1 char, count of registrations on same PAN in state)
 *  14    : Constant 'Z' (reserved for future use)
 *  15    : Check digit (computed by algorithm to detect typos)
 */
const gstinChecksum = (gstin14: string): string => {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const code = GSTIN_CHARS.indexOf(gstin14[i]);
    if (code < 0) return '';
    // Alternating weights of 1 and 2 starting with 1 at position 1
    const factor = i % 2 === 0 ? 1 : 2;
    const product = code * factor;
    // Sum quotient and remainder of the division by 36
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GSTIN_CHARS[(36 - (sum % 36)) % 36];
};

const trimFieldValue = (value: string) => value.replace(/\s+/g, ' ').trim();

const normalizeSingleSpaceText = (value: string, allowNumbersAndPunctuation = false) => {
  const cleaned = allowNumbersAndPunctuation
    ? value.replace(/\s+/g, ' ')
    : value.replace(/[^A-Za-z\s]/g, '').replace(/\s+/g, ' ');
  return cleaned.replace(/^\s+/, '');
};

const maskGSTIN = (value: string) => {
  const gst = value.toUpperCase();
  if (gst.length !== 15) return gst;
  return `${gst.slice(0, 2)}XXXXXXXXXX${gst.slice(12)}`;
};

const validateBusinessName = (raw: string): string => {
  const v = trimFieldValue(raw);
  if (!v) return 'Business / Enterprise name is required';
  if (v.length < 2) return `Name is too short (${v.length}/2 min characters)`;
  if (v.length > 100) return 'Name cannot exceed 100 characters';
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(v)) return 'Only letters allowed with a single space between words';
  if (/(.)\1{2,}/i.test(v.replace(/\s/g, ''))) return 'Avoid repeating the same letter more than twice in a row';
  if (/\b(\w+)\s+\1\b/i.test(v)) return 'Avoid repeating the same word back-to-back';
  return '';
};

const validateOwnerName = (raw: string): string => {
  const v = trimFieldValue(raw);
  if (!v) return 'Owner / Proprietor name is required';
  if (v.length < 2) return `Name is too short (${v.length}/2 min characters)`;
  if (v.length > 80) return 'Name cannot exceed 80 characters';
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(v)) return 'Only letters allowed with a single space between words';
  if (v.split(' ').some((w) => w.length < 2)) return 'Each name part must be at least 2 letters';
  if (/(.)\1{2,}/i.test(v.replace(/\s/g, ''))) return 'Avoid repeating the same letter more than twice in a row';
  if (/\b(\w+)\s+\1\b/i.test(v)) return 'Avoid repeating the same word back-to-back';
  return '';
};

const validateBusinessType = (raw: string): string => {
  const v = raw.trim();
  if (!v) return 'Business type is compulsory. Please select Single or Multiple.';
  if (v !== 'SINGLE' && v !== 'MULTIPLE') return 'Invalid business type selected';
  return '';
};

const validateUserRole = (raw: string): string => {
  const v = raw.trim();
  if (!v) return 'Role is compulsory. Please select Admin / Owner or Single User.';
  if (v !== 'ADMIN_OWNER' && v !== 'SINGLE_USER') return 'Invalid role selected';
  return '';
};

const validateMobile = (raw: string): string => {
  const v = raw.trim();
  if (!v) return 'Mobile number is required';
  if (!/^\d+$/.test(v)) return 'Only digits are allowed';
  if (v.length !== 10) return `Mobile number must be exactly 10 digits (${v.length}/10)`;
  if (!/^[6-9]/.test(v)) return 'Mobile number must start with 6, 7, 8 or 9';
  if (/^(\d)\1{9}$/.test(v)) return 'Mobile number cannot be all the same digit';
  if (['0123456789', '9876543210', '1234567890', '0987654321'].includes(v)) return 'Enter a valid mobile number';
  return '';
};

const validateEmail = (raw: string): string => {
  const v = raw.trim();
  if (!v) return 'Business email is required';
  if (v.length > 150) return 'Email cannot exceed 150 characters';
  const atCount = (v.match(/@/g) || []).length;
  if (atCount === 0) return 'Email must contain an @ symbol';
  if (atCount > 1) return 'Email cannot contain more than one @';
  const [local, domain] = v.split('@');
  if (!local) return 'Email must have a username before @';
  if (local.length > 64) return 'Email username cannot exceed 64 characters';
  if (/^\./.test(local) || /\.$/.test(local)) return 'Email username cannot start or end with a dot';
  if (/\.\./.test(local)) return 'Email cannot contain consecutive dots';
  if (!/^[A-Za-z][A-Za-z0-9._]*$/.test(local)) return 'Email username must start with a letter and use letters, numbers, dot or underscore';
  if (!domain) return 'Email must have a domain after @';
  if (!/\./.test(domain)) return 'Email domain must contain a dot (e.g. .com)';
  if (/^[-.]/.test(domain) || /[-.]$/.test(domain)) return 'Email domain cannot start or end with a dot or hyphen';
  if (!/^[A-Za-z][A-Za-z0-9.-]*\.[A-Za-z]{2,}$/.test(domain)) return 'Enter a valid email domain (e.g. company.com)';
  return '';
};

const validateAddress = (raw: string): string => {
  const v = trimFieldValue(raw);
  if (!v) return 'Operating address is required';
  if (v.length < 5) return `Address is too short (${v.length}/5 min characters)`;
  if (v.length > 255) return 'Address cannot exceed 255 characters';
  if (!/[A-Za-z]/.test(v)) return 'Address must contain letters';
  const hasNumber = /\d/.test(v);
  const hasLandmark = /(road|street|st\.?|nagar|colony|lane|sector|block|plot|shop|floor|building|apartment|near|opposite|chowk|marg|galli|ward|survey)/i.test(v);
  if (!hasNumber && !hasLandmark) return 'Include a house/plot number or a landmark (e.g. Road, Street, Nagar)';
  if (/^[^A-Za-z0-9]+/.test(v)) return 'Address cannot start with a special character';
  return '';
};

const validateCity = (raw: string): string => {
  const v = trimFieldValue(raw);
  if (!v) return 'City is required';
  if (v.length < 2) return `City is too short (${v.length}/2 min characters)`;
  if (v.length > 60) return 'City cannot exceed 60 characters';
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(v)) return 'Only letters allowed with a single space between words';
  return '';
};

const validateState = (raw: string): string => {
  const v = trimFieldValue(raw);
  if (!v) return 'State is required';
  if (v.length < 2) return `State is too short (${v.length}/2 min characters)`;
  if (v.length > 60) return 'State cannot exceed 60 characters';
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(v)) return 'Only letters allowed with a single space between words';
  return '';
};

/**
 * Validates a GSTIN (Goods and Services Tax Identification Number) strictly
 * against the official 15-character structure described below:
 *
 * ┌──────────┬────────────┬──────────────────────────────────────────────┐
 * │ POSITION │ CHARACTERS │ MEANING                                      │
 * ├──────────┼────────────┼──────────────────────────────────────────────┤
 * │ 1–2      │ 2 digits   │ State / UT code (per Indian Census codes)    │
 * │ 3–12     │ 10 chars   │ PAN of the taxpayer                          │
 * │ 13       │ 1 char     │ Entity number (count of registrations)       │
 * │ 14       │ 1 char     │ Currently always 'Z'                         │
 * │ 15       │ 1 char     │ Check digit (typo-detection algorithm)       │
 * └──────────┴────────────┴──────────────────────────────────────────────┘
 */
const validateGstin = (raw: string): string => {
  const v = raw.trim().toUpperCase();
  if (!v) return ''; // Optional field

  // Overall length check — must be exactly 15 characters
  if (v.length !== 15) return `GSTIN must be exactly 15 characters (${v.length}/15)`;

  // Must only contain digits and uppercase letters
  if (!/^[0-9A-Z]{15}$/.test(v)) return 'GSTIN can only contain uppercase letters and numbers';

  // ── 1. STATE / UT CODE (Positions 1–2) ────────────────────────────────
  const stateCode = v.slice(0, 2);
  if (!/^[0-9]{2}$/.test(stateCode)) {
    return 'Positions 1–2 must be a 2-digit State / UT code (e.g. 07 = Delhi)';
  }
  // Valid Indian Census / GST state codes
  if (!/^(0[1-9]|[1-2][0-9]|3[0-7]|97|99)$/.test(stateCode)) {
    return `"${stateCode}" is not a valid GST State / UT code`;
  }

  // ── 2. PAN OF THE TAXPAYER (Positions 3–12) ──────────────────────────
  const pan = v.slice(2, 12);
  // Standard PAN format: 5 letters + 4 digits + 1 letter
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    return 'Positions 3–12 must be a valid PAN (5 letters, 4 digits, 1 letter)';
  }

  // ── 3. ENTITY NUMBER (Position 13) ───────────────────────────────────
  const entityCode = v[12];
  // Count of registrations on the same PAN in that state — 1-9 or A-Z
  if (!/^[1-9A-Z]$/.test(entityCode)) {
    return 'Position 13 must be a valid Entity Number (1–9 or A–Z)';
  }

  // ── 4. CONSTANT 'Z' (Position 14) ────────────────────────────────────
  const constantZ = v[13];
  if (constantZ !== 'Z') {
    return `Position 14 must always be 'Z' (found '${constantZ}')`;
  }

  // ── 5. CHECK DIGIT (Position 15) ─────────────────────────────────────
  const providedCheckDigit = v[14];
  const expectedCheckDigit = gstinChecksum(v);

  if (!expectedCheckDigit) {
    return 'Invalid characters detected in GSTIN';
  }
  if (providedCheckDigit !== expectedCheckDigit) {
    return `Invalid GSTIN checksum. The 15th character should be "${expectedCheckDigit}"`;
  }

  return ''; // All checks passed
};

const validatePassword = (raw: string): string => {
  if (!raw) return 'Password is required';
  if (raw.length < 8) return `Password must be at least 8 characters (${raw.length}/8)`;
  if (raw.length > 72) return 'Password cannot exceed 72 characters';
  if (/\s/.test(raw)) return 'Password cannot contain spaces';
  if (!/[A-Z]/.test(raw)) return 'Password must include at least one uppercase letter';
  if (!/[a-z]/.test(raw)) return 'Password must include at least one lowercase letter';
  if (!/[0-9]/.test(raw)) return 'Password must include at least one number';
  if (!/[^A-Za-z0-9]/.test(raw)) return 'Add a special character for stronger security';
  if (/^(password|12345678|qwerty|admin|welcome)/i.test(raw)) return 'This password is too common. Choose something unique';
  return '';
};

const passwordStrength = (raw: string): { score: number; label: string; color: string } => {
  let score = 0;
  if (raw.length >= 8) score++;
  if (raw.length >= 12) score++;
  if (/[A-Z]/.test(raw)) score++;
  if (/[a-z]/.test(raw)) score++;
  if (/[0-9]/.test(raw)) score++;
  if (/[^A-Za-z0-9]/.test(raw)) score++;
  if (score <= 2) return { score: 1, label: 'Weak', color: '#DC2626' };
  if (score <= 4) return { score: 2, label: 'Fair', color: '#F59E0B' };
  if (score === 5) return { score: 3, label: 'Good', color: '#10B981' };
  return { score: 4, label: 'Strong', color: '#059669' };
};

/* ========================================================================
 * COMPONENT
 * ====================================================================== */

export const GetStartedPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const queryIndustry = (searchParams.get('industry') || (location.state as any)?.industry)?.toUpperCase() as IndustryCode | undefined;
  const queryStep = parseInt(searchParams.get('step') || (location.state as any)?.step || '1', 10);

  const { setIndustryContext, selectedIndustry, isConfigured, setIndustryCode } = useIndustry();
  const { user, business, isAuthenticated, logout, setSession, login } = useAuth();
  const { showToast } = useToast();
  const { tr } = useCafeLanguage();
  const navigate = useNavigate();

  // Wizard Step State
  const [currentStep, setCurrentStep] = useState<number>(() => {
    if (queryStep >= 1 && queryStep <= 4) return queryStep;
    if (isAuthenticated) return 2;
    return 1;
  });

  // Step 1: Industry Selection
  const [selectedIndustryType, setSelectedIndustryType] = useState<IndustryCode>(() => {
    if (queryIndustry && ['HOTEL', 'MESS', 'CAFE'].includes(queryIndustry)) {
      return queryIndustry;
    }
    const saved = localStorage.getItem('ajalkar_industry') as IndustryCode;
    if (saved && ['HOTEL', 'MESS', 'CAFE'].includes(saved)) {
      return saved;
    }
    if (business?.industryType && ['HOTEL', 'MESS', 'CAFE'].includes(business.industryType.toUpperCase())) {
      return business.industryType.toUpperCase() as IndustryCode;
    }
    return 'HOTEL';
  });

  // Step 2: Business Setup Form
  const [businessName, setBusinessName] = useState<string>('');
  const [ownerName, setOwnerName] = useState<string>('');
  const [businessType, setBusinessType] = useState<'SINGLE' | 'MULTIPLE' | ''>('');
  const [userRole, setUserRole] = useState<'ADMIN_OWNER' | 'SINGLE_USER' | ''>('');
  const [mobile, setMobile] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('Pune');
  const [state, setState] = useState<string>('Maharashtra');
  const [gstin, setGstin] = useState<string>('');
  const [gstinFocused, setGstinFocused] = useState<boolean>(false);
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showAdminPassword, setShowAdminPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // Step 3: Plan Selection
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => {
    const ind = (queryIndustry && ['HOTEL', 'MESS', 'CAFE'].includes(queryIndustry)) ? queryIndustry : 'HOTEL';
    return ind === 'HOTEL' ? 'hotel_pro' : ind === 'MESS' ? 'mess_pro' : 'cafe_pro';
  });

  // Quick Login Modal State
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [loginRemember, setLoginRemember] = useState<boolean>(true);
  const [loginLoading, setLoginLoading] = useState<boolean>(false);

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);
  const [forgotEmail, setForgotEmail] = useState<string>('');
  const [forgotSent, setForgotSent] = useState<boolean>(false);

  // Status & Validation
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  /** Tracks which fields the user has interacted with. Warnings only appear for touched fields. */
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const markTouched = (name: string) =>
    setTouched((prev) => (prev[name] ? prev : { ...prev, [name]: true }));

  const setFieldError = (name: string, error: string) =>
    setFormErrors((prev) => (prev[name] === error ? prev : { ...prev, [name]: error }));

  /** Single source of truth: validate one field by name. */
  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'businessName': return validateBusinessName(value);
      case 'ownerName': return validateOwnerName(value);
      case 'businessType': return validateBusinessType(value);
      case 'userRole': return validateUserRole(value);
      case 'mobile': return validateMobile(value);
      case 'email': return validateEmail(value);
      case 'address': return validateAddress(value);
      case 'city': return validateCity(value);
      case 'state': return validateState(value);
      case 'gstin': return validateGstin(value);
      case 'adminPassword':
        return isAuthenticated ? '' : validatePassword(value);
      case 'confirmPassword': {
        if (isAuthenticated) return '';
        if (!value) return 'Please confirm your password';
        if (value !== adminPassword) return 'Passwords do not match';
        return '';
      }
      default:
        return '';
    }
  };

  /** Validate + set error for a single field; also flips it to "touched". */
  const validateAndSet = (name: string, value: string) => {
    const err = validateField(name, value);
    setFieldError(name, err);
    return err;
  };

  /** Show the error only after the user has interacted with the field. */
  const shouldShow = (name: string) => !!touched[name] && !!formErrors[name];
  /** Show a green "valid" look only after interaction and no error, and only when non-empty. */
  const isValidField = (name: string, value: string) =>
    !!touched[name] && !formErrors[name] && value.trim().length > 0;

  // Auto-populate from authenticated user
  React.useEffect(() => {
    if (user) {
      if (user.fullName && !ownerName) setOwnerName(user.fullName);
      if (user.email && !email) setEmail(user.email);
      if (user.phone && !mobile) setMobile(user.phone);
    }
    if (business && business.name && !businessName) {
      setBusinessName(business.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, business]);

  // Sync if URL query parameters change
  React.useEffect(() => {
    if (queryIndustry && ['HOTEL', 'MESS', 'CAFE'].includes(queryIndustry)) {
      setSelectedIndustryType(queryIndustry);
      localStorage.setItem('ajalkar_industry', queryIndustry);
      setIndustryCode(queryIndustry);
    }
    if (queryStep >= 1 && queryStep <= 4) {
      setCurrentStep(queryStep);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleModalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim()) {
      showToast('error', 'Please enter your username, email, or mobile');
      return;
    }
    if (!loginPassword) {
      showToast('error', 'Please enter your password');
      return;
    }

    setLoginLoading(true);
    try {
      const res = await login(loginIdentifier.trim(), loginPassword, loginRemember);
      showToast('success', 'Logged in successfully!');
      setShowLoginModal(false);
      const targetIndustry = (res?.business?.industryType || selectedIndustryType || 'CAFE').toUpperCase();
      if (['HOTEL', 'MESS', 'CAFE'].includes(targetIndustry)) {
        localStorage.setItem('ajalkar_industry', targetIndustry);
        const isOwner = isOwnerUser(res?.user);
        if (isOwner) {
          navigate('/owner/dashboard', { replace: true });
        } else {
          navigate(`/${targetIndustry.toLowerCase()}/dashboard`, { replace: true });
        }
      } else {
        showToast('info', 'Authenticated! You can now configure your business.');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Invalid credentials. Please check your username and password.';
      showToast('error', msg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      showToast('error', 'Please enter your registered email or mobile number');
      return;
    }
    setForgotSent(true);
    showToast('success', 'Password reset instructions sent to your email/mobile!');
  };

  // Industry-specific Form Context
  const getIndustryFormContext = (type: IndustryCode) => {
    switch (type) {
      case 'MESS':
        return {
          title: 'Mess Profile Information',
          subtitle: 'Configure your dining hall, tiffin service, or student mess operational profile.',
          badge: 'Mess & Meal Management',
          icon: <UtensilsCrossed size={22} color="#3366CC" />,
          businessNamePlaceholder: 'e.g. Annapurna Dining Mess & Tiffin Service',
          ownerNamePlaceholder: 'e.g. Suresh Joshi',
          emailPlaceholder: 'e.g. contact@annapurnamess.com',
          addressPlaceholder: 'e.g. 14 Fergusson College Road, Near Boys Hostel',
        };
      case 'CAFE':
        return {
          title: 'Cafe & Bistro Profile Information',
          subtitle: 'Set up your coffee shop, quick-service counter, or bistro profile.',
          badge: 'Cafe & Table POS',
          icon: <Coffee size={22} color="#A56F63" />,
          businessNamePlaceholder: 'e.g. Brew & Roast Espresso Bistro',
          ownerNamePlaceholder: 'e.g. Priya Sharma',
          emailPlaceholder: 'e.g. hello@brewandroast.com',
          addressPlaceholder: 'e.g. Shop 5, Green Glen Promenade, Koregaon Park',
        };
      case 'HOTEL':
      default:
        return {
          title: 'Hotel & Restaurant Business Profile',
          subtitle: 'Configure your hotel lodging, dining tables, KOT kitchen, and restaurant operations profile.',
          badge: 'Hotel & Restaurant Management',
          icon: <Building2 size={22} color="#3366CC" />,
          businessNamePlaceholder: 'e.g. Grand Heritage Hotel & Restaurant',
          ownerNamePlaceholder: 'e.g. Rajesh Patil',
          emailPlaceholder: 'e.g. contact@grandheritage.com',
          addressPlaceholder: 'e.g. 42 MG Road, Heritage Boulevard',
        };
    }
  };

  const currentFormContext = getIndustryFormContext(selectedIndustryType);

  const handleSelectIndustry = (type: IndustryCode) => {
    setSelectedIndustryType(type);
    localStorage.setItem('ajalkar_industry', type);
    setIndustryCode(type);
    const defaultPlan = type === 'HOTEL' ? 'hotel_pro' : type === 'MESS' ? 'mess_pro' : 'cafe_pro';
    setSelectedPlanId(defaultPlan);
  };

  const handleStep1Continue = () => {
    localStorage.setItem('ajalkar_industry', selectedIndustryType);
    setIndustryCode(selectedIndustryType);
    setCurrentStep(2);
  };

  /** Full re-validation for Step 2. Marks all fields touched so errors render. */
  const validateStep2 = () => {
    const fields = ['businessName', 'ownerName', 'businessType', 'userRole', 'mobile', 'email', 'address', 'city', 'state', 'gstin'];
    if (!isAuthenticated) fields.push('adminPassword', 'confirmPassword');

    const values: Record<string, string> = {
      businessName, ownerName, businessType, userRole, mobile, email, address, city, state, gstin, adminPassword, confirmPassword,
    };

    const errors: Record<string, string> = {};
    fields.forEach((f) => {
      const err = validateField(f, values[f] ?? '');
      if (err) errors[f] = err;
    });

    setFormErrors((prev) => ({ ...prev, ...errors, submit: '' }));
    setTouched((prev) => {
      const next = { ...prev };
      fields.forEach((f) => { next[f] = true; });
      return next;
    });
    return Object.keys(errors).length === 0;
  };

  const handleStep2Continue = () => {
    if (!validateStep2()) {
      showToast('error', 'Please fix the highlighted fields before continuing.');
      return;
    }
    setCurrentStep(3);
  };

  const handleStep3Continue = () => {
    if (!selectedPlanId) {
      showToast('error', 'Please select a subscription plan.');
      return;
    }
    setCurrentStep(4);
  };

  const handleFinalSubmit = async () => {
    if (!validateStep2()) {
      showToast('error', 'Some details are still invalid. Please review and try again.');
      setCurrentStep(2);
      return;
    }

    setSubmitting(true);
    setFormErrors({});

    const payload: OnboardingPayload = {
      industryType: selectedIndustryType,
      businessName: businessName.trim() || 'My Business',
      ownerName: ownerName.trim() || 'Owner',
      mobile: mobile.trim() || '9876543210',
      email: email.trim() || 'admin@ajalkar.com',
      address: address.trim() || 'Main Road',
      city: city.trim() || 'Pune',
      state: state.trim() || 'Maharashtra',
      gstin: gstin.trim() || undefined,
      planId: selectedPlanId,
      billingCycle: billingCycle,
      adminPassword: adminPassword || undefined,
      businessType: businessType || 'SINGLE',
      userRole: userRole || 'ADMIN_OWNER',
    };

    localStorage.setItem('ajalkar_industry', selectedIndustryType);
    if (businessType) localStorage.setItem('ajalkar_business_type', businessType);
    if (userRole) localStorage.setItem('ajalkar_user_role', userRole);
    setIndustryCode(selectedIndustryType);

    try {
      const result = await onboardingService.completeOnboarding(payload);
      setSession(result.user, result.business, result.token);
      setIndustryContext(result.selectedIndustry);
      localStorage.setItem('ajalkar_industry', selectedIndustryType);
      setIndustryCode(selectedIndustryType);

      // Initialize clean workspace for the new user (no existing dummy data)
      cafeService.initializeNewUserWorkspace({
        businessName: payload.businessName,
        ownerName: payload.ownerName,
        mobile: payload.mobile,
        email: payload.email,
        address: payload.address,
        city: payload.city,
        state: payload.state,
        gstin: payload.gstin,
        businessType: payload.businessType,
      });

      showToast('success', `🎉 Business "${result.business.name}" registered and activated successfully!`);

      // If user chose Admin / Owner or Multiple branches, open the Admin Panel!
      // If user chose Single User, open the single-user operational application!
      const isOwner = userRole === 'ADMIN_OWNER' || businessType === 'MULTIPLE';
      const targetRoute = isOwner
        ? '/owner/dashboard'
        : `/${selectedIndustryType.toLowerCase()}/dashboard`;
      navigate(targetRoute, { replace: true });
    } catch (err: any) {
      console.error('Onboarding registration failed:', err);
      showToast('error', err?.message || 'Unable to save business registration to the database. Please start the backend and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBusinessOption = BUSINESS_OPTIONS.find((b) => b.id === selectedIndustryType);
  const currentIndustryPlans = INDUSTRY_PLANS[selectedIndustryType] || [];
  const chosenPlanDetails = currentIndustryPlans.find((p) => p.id === selectedPlanId) || currentIndustryPlans[1] || currentIndustryPlans[0];

  const pwdStrength = passwordStrength(adminPassword);

  // Live checklist for password requirements
  const pwdChecks = [
    { label: 'At least 8 characters', ok: adminPassword.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(adminPassword) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(adminPassword) },
    { label: 'One number', ok: /[0-9]/.test(adminPassword) },
    { label: 'One special character', ok: /[^A-Za-z0-9]/.test(adminPassword) },
    { label: 'No spaces', ok: adminPassword.length > 0 && !/\s/.test(adminPassword) },
  ];

  /* Small inline component to render field feedback consistently. */
  const FieldFeedback: React.FC<{ name: string; value: string; successText?: string }> = ({ name, value, successText }) => {
    const err = formErrors[name];
    if (touched[name] && err) {
      return (
        <div className="form-error-msg">
          <AlertCircle size={14} />
          <span>{err}</span>
        </div>
      );
    }
    if (touched[name] && !err && value.trim() && successText) {
      return (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: '#059669',
            fontSize: '0.78rem',
            fontWeight: 600,
            marginTop: '6px',
          }}
        >
          <CheckCircle2 size={14} />
          <span>{successText}</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-secondary, #F7F7F5)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '36px 20px 60px 20px',
        color: 'var(--text-primary, #37352F)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '980px', margin: '0 auto' }}>
        {/* Top Action Bar with Full Executive Glassmorphism Styling */}
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '32px',
            padding: '16px 24px',
            backgroundColor: '#FFFFFF',
            borderRadius: '20px',
            border: '1px solid var(--border-default, #E9E9E7)',
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.05), 0 0 1px 1px rgba(15, 23, 42, 0.02)',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          {/* Left Brand Identity */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <img
              src="/logo.jpg"
              alt="Ajalkar POS-Billing"
              style={{
                width: '82px',
                height: '82px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid #CBD5E1',
                boxShadow: '0 8px 24px rgba(9, 0, 64, 0.18)',
                display: 'block',
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, color: 'var(--text-primary, #37352F)', fontSize: '1.22rem', letterSpacing: '-0.02em' }}>
                  Ajalkar POS-Billing
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--primary-subtle, #EBF1FA)',
                    border: '1px solid var(--primary-border, #CCE0F5)',
                    color: 'var(--text-primary, #37352F)',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                  }}
                >
                  <Sparkles size={11} color="#F59E0B" />
                  AJALKAR PLATFORM
                </span>
              </div>
              <span style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 600, display: 'block', marginTop: '3px' }}>
                Unified Multi-Industry Platform • Hotel | Mess | Cafe
              </span>
            </div>
          </div>

          {/* Right Action Panel */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <CafeLanguageSelector />
            {isAuthenticated && user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>
                    {user.fullName || user.username}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                    {user.email || 'Authenticated Operator'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const ind = (selectedIndustryType || localStorage.getItem('ajalkar_industry') || 'CAFE').toLowerCase();
                    logout();
                    navigate(`/login?industry=${ind}`, { replace: true });
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--border-default, #E9E9E7)',
                    color: '#475569',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '0.88rem', color: '#475569', fontWeight: 500 }}>
                  {tr('Already have an account?')}
                </span>
                <button
                  type="button"
                  id="getstarted-login-btn"
                  onClick={() => setShowLoginModal(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '9px 20px',
                    borderRadius: '12px',
                    background: 'var(--primary, #3366CC)',
                    color: '#FFFFFF',
                    fontSize: '0.9rem',
                    fontWeight: 800,
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 6px 14px rgba(9, 0, 64, 0.3)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Lock size={15} />
                  <span>{tr('Login')}</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Brand Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '28px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 16px',
              borderRadius: '9999px',
              backgroundColor: 'var(--primary-subtle, #EBF1FA)',
              border: '1px solid var(--primary-border, #CCE0F5)',
              color: 'var(--text-primary, #37352F)',
              fontSize: '0.78rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              marginBottom: '12px',
            }}
          >
            <Sparkles size={13} color="#F59E0B" />
            <span>UNIFIED RESTAURANT & LODGING PLATFORM</span>
          </div>

          <h1
            style={{
              fontSize: '2.3rem',
              fontWeight: 800,
              color: 'var(--text-primary, #37352F)',
              letterSpacing: '-0.025em',
              textAlign: 'center',
              marginBottom: '6px',
            }}
          >
            {currentStep === 1 && tr('Choose Your Business')}
            {currentStep === 2 && currentFormContext.title}
            {currentStep === 3 && `Select Your ${selectedBusinessOption?.name} Plan`}
            {currentStep === 4 && tr('Confirm & Launch Workspace')}
          </h1>
          <p style={{ fontSize: '0.96rem', color: '#475569', textAlign: 'center', maxWidth: '620px' }}>
            {currentStep === 1 && 'Select your industry type to launch your dedicated, isolated operational workspace'}
            {currentStep === 2 && currentFormContext.subtitle}
            {currentStep === 3 && `Pick an industry-tailored subscription plan for ${selectedBusinessOption?.name}`}
            {currentStep === 4 && 'Review your business profile and subscription before launching your workspace'}
          </p>
        </div>

        {/* Wizard Stepper Progress Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '36px',
            backgroundColor: '#FFFFFF',
            padding: '16px 28px',
            borderRadius: '18px',
            border: '1px solid var(--border-default, #E9E9E7)',
            boxShadow: '0 4px 15px -3px rgba(9, 0, 64, 0.04)',
          }}
        >
          {STEPS.map((s, idx) => {
            const isCompleted = currentStep > s.step;
            const isCurrent = currentStep === s.step;

            return (
              <div
                key={s.step}
                onClick={() => {
                  if (s.step < currentStep) {
                    setCurrentStep(s.step);
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  opacity: isCurrent || isCompleted ? 1 : 0.45,
                  cursor: s.step < currentStep ? 'pointer' : 'default',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: isCompleted ? '#10B981' : isCurrent ? 'var(--primary, #3366CC)' : 'var(--border-default, #E9E9E7)',
                    color: isCompleted || isCurrent ? '#FFFFFF' : '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.86rem',
                    fontWeight: 800,
                    boxShadow: isCurrent ? '0 0 0 4px rgba(9, 0, 64, 0.18)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isCompleted ? <Check size={16} strokeWidth={3} /> : s.step}
                </div>
                <span
                  style={{
                    fontSize: '0.88rem',
                    fontWeight: isCurrent ? 800 : 600,
                    color: isCurrent ? 'var(--primary, #3366CC)' : 'var(--text-secondary, #787774)',
                  }}
                >
                  {tr(s.label)}
                </span>
                {idx < STEPS.length - 1 && (
                  <div
                    style={{
                      width: '28px',
                      height: '2px',
                      backgroundColor: isCompleted ? '#10B981' : '#E2E8F0',
                      marginLeft: '8px',
                      borderRadius: '2px',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Global Error Banner */}
        {formErrors.submit && (
          <div
            style={{
              padding: '12px 18px',
              marginBottom: '24px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #DC2626',
              borderRadius: '12px',
              color: '#DC2626',
              fontSize: '0.9rem',
              fontWeight: 600,
            }}
          >
            {formErrors.submit}
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 1: CHOOSE BUSINESS                                                   */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
            <div
              role="radiogroup"
              aria-label="Choose Your Business Type"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: '24px',
                width: '100%',
              }}
            >
              {BUSINESS_OPTIONS.map((option) => {
                const isSelected = selectedIndustryType === option.id;

                return (
                  <div
                    key={option.id}
                    role="radio"
                    tabIndex={0}
                    aria-checked={isSelected}
                    onClick={() => handleSelectIndustry(option.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectIndustry(option.id);
                      }
                    }}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '20px',
                      border: isSelected ? `2.5px solid ${option.themeColor}` : '1.5px solid #E2E8F0',
                      padding: '30px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                      boxShadow: isSelected
                        ? `0 16px 32px -6px ${option.themeColor}28, 0 4px 12px -2px rgba(15, 23, 42, 0.06)`
                        : '0 2px 6px 0 rgba(15, 23, 42, 0.03)',
                      transform: isSelected ? 'translateY(-4px)' : 'translateY(0)',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {isSelected && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          height: '4px',
                          backgroundColor: option.themeColor,
                        }}
                      />
                    )}

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
                        <div
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '14px',
                            backgroundColor: isSelected ? option.lightBg : '#F8FAFC',
                            color: isSelected ? option.themeColor : '#64748B',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: isSelected ? `1.5px solid ${option.themeColor}40` : '1px solid #E2E8F0',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {option.icon}
                        </div>

                        <div
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            border: isSelected ? `2px solid ${option.themeColor}` : '2px solid #CBD5E1',
                            backgroundColor: isSelected ? option.themeColor : '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFFFFF',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {isSelected && <Check size={15} strokeWidth={3} />}
                        </div>
                      </div>

                      <div style={{ marginBottom: '18px' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em',
                            color: option.themeColor,
                            marginBottom: '4px',
                            display: 'block',
                          }}
                        >
                          {option.badge}
                        </span>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', marginBottom: '2px' }}>
                          {option.name}
                        </h3>
                        <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '8px' }}>
                          {option.subtitle}
                        </div>
                        <p style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.5, marginBottom: '16px' }}>
                          {option.description}
                        </p>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '22px' }}>
                        {option.features.map((feat, fidx) => (
                          <div key={fidx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155' }}>
                            <div
                              style={{
                                width: '16px',
                                height: '16px',
                                borderRadius: '50%',
                                backgroundColor: option.lightBg,
                                color: option.themeColor,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Check size={11} strokeWidth={3} />
                            </div>
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: '12px',
                        backgroundColor: isSelected ? option.themeColor : '#F8FAFC',
                        color: isSelected ? '#FFFFFF' : '#475569',
                        fontSize: '0.86rem',
                        fontWeight: 700,
                        textAlign: 'center',
                        border: isSelected ? 'none' : '1px solid #E2E8F0',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {isSelected ? '✓ Selected Industry' : 'Click to Select'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={handleStep1Continue}
                style={{
                  minWidth: '320px',
                  padding: '15px 34px',
                  borderRadius: '13px',
                  background: selectedBusinessOption
                    ? `linear-gradient(135deg, ${selectedBusinessOption.themeColor} 0%, ${selectedBusinessOption.secondaryColor || selectedBusinessOption.themeColor} 100%)`
                    : 'var(--primary, #3366CC)',
                  color: '#FFFFFF',
                  fontSize: '1.02rem',
                  fontWeight: 800,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  boxShadow: selectedBusinessOption?.themeColor
                    ? `0 6px 18px ${selectedBusinessOption.themeColor}55`
                    : '0 6px 18px rgba(9, 0, 64, 0.35)',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>
                  {`Continue to ${selectedBusinessOption?.name || 'Business'} Registration Setup`}
                </span>
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: PROFESSIONAL BUSINESS SETUP                                       */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <div
            className="card"
            style={{
              backgroundColor: '#FFFFFF',
              padding: '36px',
              borderRadius: '20px',
              border: '1px solid #E7E5E4',
              boxShadow: '0 10px 30px -5px rgba(0,0,0,0.06)',
            }}
          >
            {/* Header with Industry Badge */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', paddingBottom: '20px', borderBottom: '1px solid #E7E5E4', flexWrap: 'wrap', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    backgroundColor: selectedBusinessOption?.lightBg || '#F0EEF8',
                    border: `1px solid ${selectedBusinessOption?.themeColor ? selectedBusinessOption.themeColor + '30' : '#D7D0F0'}`,
                    color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {currentFormContext.icon}
                </div>
                <div>
                  <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>
                    {currentFormContext.title}
                  </h2>
                  <span style={{ fontSize: '0.88rem', color: '#475569' }}>
                    {currentFormContext.subtitle}
                  </span>
                </div>
              </div>

              <div
                style={{
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  backgroundColor: selectedBusinessOption?.lightBg || '#F0EEF8',
                  border: `1px solid ${selectedBusinessOption?.themeColor ? selectedBusinessOption.themeColor + '30' : '#D7D0F0'}`,
                  color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Sparkles size={14} />
                <span>{currentFormContext.badge}</span>
              </div>
            </div>

            {/* Form Fields Structured in 4 Clean Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* SECTION 1: BUSINESS IDENTITY */}
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em', marginBottom: '14px' }}>
                  1. Business Identity
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                  {/* Business Name */}
                  <div className="form-group">
                    <label className="form-label">
                      <span>Business / Enterprise Name <span style={{ color: '#DC2626' }}>*</span></span>
                    </label>
                    <div className="input-with-icon">
                      <div className="input-icon">
                        <Building2 size={18} />
                      </div>
                      <input
                        type="text"
                        className={`form-control ${shouldShow('businessName') ? 'is-invalid' : isValidField('businessName', businessName) ? 'is-valid' : ''}`}
                        placeholder={currentFormContext.businessNamePlaceholder}
                        value={businessName}
                        onBlur={() => {
                          const v = trimFieldValue(businessName);
                          setBusinessName(v);
                          markTouched('businessName');
                          validateAndSet('businessName', v);
                        }}
                        onChange={(e) => {
                          const v = normalizeSingleSpaceText(e.target.value);
                          setBusinessName(v);
                          markTouched('businessName');
                          validateAndSet('businessName', v);
                        }}
                      />
                    </div>
                    <FieldFeedback
                      name="businessName"
                      value={businessName}
                      successText="Looks good"
                    />
                  </div>

                  {/* Owner Name */}
                  <div className="form-group">
                    <label className="form-label">
                      <span>Owner / Proprietor Name <span style={{ color: '#DC2626' }}>*</span></span>
                    </label>
                    <div className="input-with-icon">
                      <div className="input-icon">
                        <User size={18} />
                      </div>
                      <input
                        type="text"
                        className={`form-control ${shouldShow('ownerName') ? 'is-invalid' : isValidField('ownerName', ownerName) ? 'is-valid' : ''}`}
                        placeholder={currentFormContext.ownerNamePlaceholder}
                        value={ownerName}
                        onBlur={() => {
                          const v = trimFieldValue(ownerName);
                          setOwnerName(v);
                          markTouched('ownerName');
                          validateAndSet('ownerName', v);
                        }}
                        onChange={(e) => {
                          const v = normalizeSingleSpaceText(e.target.value);
                          setOwnerName(v);
                          markTouched('ownerName');
                          validateAndSet('ownerName', v);
                        }}
                      />
                    </div>
                    <FieldFeedback
                      name="ownerName"
                      value={ownerName}
                      successText="Looks good"
                    />
                  </div>
                </div>

                {/* Business Type & Role Selection */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
                  {/* Business Type */}
                  <div className="form-group">
                    <label className="form-label" style={{ marginBottom: '8px' }}>
                      <span>Business Type <span style={{ color: '#DC2626' }}>*</span></span>
                    </label>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {/* Option: Single */}
                      <button
                        type="button"
                        onClick={() => {
                          setBusinessType('SINGLE');
                          markTouched('businessType');
                          validateAndSet('businessType', 'SINGLE');
                          // Automatically select Single User role
                          setUserRole('SINGLE_USER');
                          markTouched('userRole');
                          validateAndSet('userRole', 'SINGLE_USER');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '12px 14px',
                          borderRadius: '12px',
                          border: businessType === 'SINGLE'
                            ? `2px solid ${selectedBusinessOption?.themeColor || '#C18553'}`
                            : shouldShow('businessType')
                            ? '1.5px solid #EF4444'
                            : '1.5px solid #E2E8F0',
                          backgroundColor: businessType === 'SINGLE'
                            ? (selectedBusinessOption?.lightBg || '#FFF8F0')
                            : shouldShow('businessType')
                            ? '#FEF2F2'
                            : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease',
                          boxShadow: businessType === 'SINGLE' ? `0 4px 12px ${selectedBusinessOption?.themeColor || '#C18553'}22` : 'none',
                          textAlign: 'left',
                        }}
                      >
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '8px',
                            backgroundColor: businessType === 'SINGLE' ? (selectedBusinessOption?.themeColor || '#C18553') : '#F5F5F4',
                            color: businessType === 'SINGLE' ? '#FFFFFF' : '#78716C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Store size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: businessType === 'SINGLE' ? (selectedBusinessOption?.themeColor || '#37352F') : '#37352F' }}>
                              Single
                            </span>
                            <div
                              style={{
                                width: '16px',
                                height: '16px',
                                borderRadius: '50%',
                                border: businessType === 'SINGLE' ? `5px solid ${selectedBusinessOption?.themeColor || '#C18553'}` : '2px solid #CBD5E1',
                                backgroundColor: '#FFFFFF',
                                flexShrink: 0,
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#78716C', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Single Outlet / Branch
                          </div>
                        </div>
                      </button>

                      {/* Option: Multiple */}
                      <button
                        type="button"
                        onClick={() => {
                          setBusinessType('MULTIPLE');
                          markTouched('businessType');
                          validateAndSet('businessType', 'MULTIPLE');
                          // Automatically select Admin / Owner role
                          setUserRole('ADMIN_OWNER');
                          markTouched('userRole');
                          validateAndSet('userRole', 'ADMIN_OWNER');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '12px 14px',
                          borderRadius: '12px',
                          border: businessType === 'MULTIPLE'
                            ? `2px solid ${selectedBusinessOption?.themeColor || '#C18553'}`
                            : shouldShow('businessType')
                            ? '1.5px solid #EF4444'
                            : '1.5px solid #E2E8F0',
                          backgroundColor: businessType === 'MULTIPLE'
                            ? (selectedBusinessOption?.lightBg || '#FFF8F0')
                            : shouldShow('businessType')
                            ? '#FEF2F2'
                            : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease',
                          boxShadow: businessType === 'MULTIPLE' ? `0 4px 12px ${selectedBusinessOption?.themeColor || '#C18553'}22` : 'none',
                          textAlign: 'left',
                        }}
                      >
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '8px',
                            backgroundColor: businessType === 'MULTIPLE' ? (selectedBusinessOption?.themeColor || '#C18553') : '#F5F5F4',
                            color: businessType === 'MULTIPLE' ? '#FFFFFF' : '#78716C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <GitBranch size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: businessType === 'MULTIPLE' ? (selectedBusinessOption?.themeColor || '#37352F') : '#37352F' }}>
                              Multiple
                            </span>
                            <div
                              style={{
                                width: '16px',
                                height: '16px',
                                borderRadius: '50%',
                                border: businessType === 'MULTIPLE' ? `5px solid ${selectedBusinessOption?.themeColor || '#C18553'}` : '2px solid #CBD5E1',
                                backgroundColor: '#FFFFFF',
                                flexShrink: 0,
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#78716C', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Multi-Outlet Network
                          </div>
                        </div>
                      </button>
                    </div>

                    <FieldFeedback
                      name="businessType"
                      value={businessType}
                    />
                  </div>

                  {/* Account Role */}
                  <div className="form-group">
                    <label className="form-label" style={{ marginBottom: '8px' }}>
                      <span>Role <span style={{ color: '#DC2626' }}>*</span></span>
                    </label>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {/* Option: Admin / Owner */}
                      <button
                        type="button"
                        onClick={() => {
                          setUserRole('ADMIN_OWNER');
                          markTouched('userRole');
                          validateAndSet('userRole', 'ADMIN_OWNER');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '12px 14px',
                          borderRadius: '12px',
                          border: userRole === 'ADMIN_OWNER'
                            ? `2px solid ${selectedBusinessOption?.themeColor || '#C18553'}`
                            : shouldShow('userRole')
                            ? '1.5px solid #EF4444'
                            : '1.5px solid #E2E8F0',
                          backgroundColor: userRole === 'ADMIN_OWNER'
                            ? (selectedBusinessOption?.lightBg || '#FFF8F0')
                            : shouldShow('userRole')
                            ? '#FEF2F2'
                            : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease',
                          boxShadow: userRole === 'ADMIN_OWNER' ? `0 4px 12px ${selectedBusinessOption?.themeColor || '#C18553'}22` : 'none',
                          textAlign: 'left',
                        }}
                      >
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '8px',
                            backgroundColor: userRole === 'ADMIN_OWNER' ? (selectedBusinessOption?.themeColor || '#C18553') : '#F5F5F4',
                            color: userRole === 'ADMIN_OWNER' ? '#FFFFFF' : '#78716C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <ShieldCheck size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: userRole === 'ADMIN_OWNER' ? (selectedBusinessOption?.themeColor || '#37352F') : '#37352F' }}>
                              Admin / Owner
                            </span>
                            <div
                              style={{
                                width: '16px',
                                height: '16px',
                                borderRadius: '50%',
                                border: userRole === 'ADMIN_OWNER' ? `5px solid ${selectedBusinessOption?.themeColor || '#C18553'}` : '2px solid #CBD5E1',
                                backgroundColor: '#FFFFFF',
                                flexShrink: 0,
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#78716C', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Full Centralized Control
                          </div>
                        </div>
                      </button>

                      {/* Option: Single User */}
                      <button
                        type="button"
                        onClick={() => {
                          setUserRole('SINGLE_USER');
                          markTouched('userRole');
                          validateAndSet('userRole', 'SINGLE_USER');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '12px 14px',
                          borderRadius: '12px',
                          border: userRole === 'SINGLE_USER'
                            ? `2px solid ${selectedBusinessOption?.themeColor || '#C18553'}`
                            : shouldShow('userRole')
                            ? '1.5px solid #EF4444'
                            : '1.5px solid #E2E8F0',
                          backgroundColor: userRole === 'SINGLE_USER'
                            ? (selectedBusinessOption?.lightBg || '#FFF8F0')
                            : shouldShow('userRole')
                            ? '#FEF2F2'
                            : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease',
                          boxShadow: userRole === 'SINGLE_USER' ? `0 4px 12px ${selectedBusinessOption?.themeColor || '#C18553'}22` : 'none',
                          textAlign: 'left',
                        }}
                      >
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '8px',
                            backgroundColor: userRole === 'SINGLE_USER' ? (selectedBusinessOption?.themeColor || '#C18553') : '#F5F5F4',
                            color: userRole === 'SINGLE_USER' ? '#FFFFFF' : '#78716C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <User size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: userRole === 'SINGLE_USER' ? (selectedBusinessOption?.themeColor || '#37352F') : '#37352F' }}>
                              Single User
                            </span>
                            <div
                              style={{
                                width: '16px',
                                height: '16px',
                                borderRadius: '50%',
                                border: userRole === 'SINGLE_USER' ? `5px solid ${selectedBusinessOption?.themeColor || '#C18553'}` : '2px solid #CBD5E1',
                                backgroundColor: '#FFFFFF',
                                flexShrink: 0,
                              }}
                            />
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#78716C', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Counter / POS Operator
                          </div>
                        </div>
                      </button>
                    </div>

                    <FieldFeedback
                      name="userRole"
                      value={userRole}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: CONTACT & VERIFICATION */}
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em', marginBottom: '14px' }}>
                  2. Direct Contact & Verification
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                  {/* Mobile Number */}
                  <div className="form-group">
                    <label className="form-label">
                      <span>Mobile Number <span style={{ color: '#DC2626' }}>*</span></span>
                      <span style={{ fontSize: '0.75rem', color: '#78716C', fontWeight: 500 }}>{mobile.length}/10 digits</span>
                    </label>
                    <div className="input-with-prefix">
                      <div className="prefix-badge">+91</div>
                      <input
                        type="tel"
                        maxLength={10}
                        inputMode="numeric"
                        className={`form-control ${shouldShow('mobile') ? 'is-invalid' : isValidField('mobile', mobile) ? 'is-valid' : ''}`}
                        placeholder="9876543210"
                        value={mobile}
                        onBlur={() => {
                          markTouched('mobile');
                          validateAndSet('mobile', mobile);
                        }}
                        onChange={(e) => {
                          const v = sanitizeMobileInput(e.target.value);
                          setMobile(v);
                          markTouched('mobile');
                          validateAndSet('mobile', v);
                        }}
                      />
                    </div>
                    <FieldFeedback
                      name="mobile"
                      value={mobile}
                      successText="Valid mobile number"
                    />
                  </div>

                  {/* Business Email */}
                  <div className="form-group">
                    <label className="form-label">
                      <span>Business Email Address <span style={{ color: '#DC2626' }}>*</span></span>
                    </label>
                    <div className="input-with-icon">
                      <div className="input-icon">
                        <Mail size={18} />
                      </div>
                      <input
                        type="text"
                        maxLength={150}
                        inputMode="email"
                        autoComplete="email"
                        className={`form-control ${shouldShow('email') ? 'is-invalid' : isValidField('email', email) ? 'is-valid' : ''}`}
                        placeholder={currentFormContext.emailPlaceholder}
                        value={email}
                        onBlur={() => {
                          markTouched('email');
                          validateAndSet('email', email);
                        }}
                        onChange={(e) => {
                          let next = e.target.value.replace(/\s/g, '');
                          const firstAt = next.indexOf('@');
                          if (firstAt >= 0) {
                            const local = next.slice(0, firstAt).replace(/[^A-Za-z0-9._]/g, '');
                            const domain = next.slice(firstAt + 1).replace(/@/g, '').replace(/[^A-Za-z0-9.-]/g, '');
                            next = `${local}@${domain}`;
                          } else {
                            next = next.replace(/[^A-Za-z0-9._]/g, '');
                            if (next.length > 0 && !/^[A-Za-z]/.test(next)) next = next.replace(/^[0-9._]+/, '');
                          }
                          setEmail(next);
                          markTouched('email');
                          validateAndSet('email', next);
                        }}
                      />
                    </div>
                    <FieldFeedback
                      name="email"
                      value={email}
                      successText="Valid business email"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: OPERATING LOCATION & COMPLIANCE */}
              <div>
                {/* Section header */}
                <div style={{ marginBottom: '14px' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em' }}>
                    3. Location & Statutory Details
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Address */}
                  <div className="form-group">
                    <label className="form-label">
                      <span>Operating Physical Address <span style={{ color: '#DC2626' }}>*</span></span>
                      <span style={{ fontSize: '0.75rem', color: '#78716C', fontWeight: 500 }}>{address.length}/255</span>
                    </label>
                    <div className="input-with-icon">
                      <div className="input-icon">
                        <MapPin size={18} />
                      </div>
                      <input
                        type="text"
                        className={`form-control ${shouldShow('address') ? 'is-invalid' : isValidField('address', address) ? 'is-valid' : ''}`}
                        placeholder={currentFormContext.addressPlaceholder}
                        value={address}
                        onBlur={() => {
                          const v = trimFieldValue(address);
                          setAddress(v);
                          markTouched('address');
                          validateAndSet('address', v);
                        }}
                        onChange={(e) => {
                          const v = normalizeSingleSpaceText(e.target.value, true);
                          setAddress(v);
                          markTouched('address');
                          validateAndSet('address', v);
                        }}
                      />
                    </div>
                    <FieldFeedback
                      name="address"
                      value={address}
                      successText="Address looks good"
                    />
                  </div>

                  {/* City, State, GSTIN Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                    {/* City */}
                    <div className="form-group">
                      <label className="form-label">
                        <span>City <span style={{ color: '#DC2626' }}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${shouldShow('city') ? 'is-invalid' : isValidField('city', city) ? 'is-valid' : ''}`}
                        placeholder="e.g. Pune"
                        value={city}
                        onBlur={() => {
                          const v = trimFieldValue(city);
                          setCity(v);
                          markTouched('city');
                          validateAndSet('city', v);
                        }}
                        onChange={(e) => {
                          const v = normalizeSingleSpaceText(e.target.value);
                          setCity(v);
                          markTouched('city');
                          validateAndSet('city', v);
                        }}
                      />
                      <FieldFeedback name="city" value={city} successText="Valid" />
                    </div>

                    {/* State */}
                    <div className="form-group">
                      <label className="form-label">
                        <span>State <span style={{ color: '#DC2626' }}>*</span></span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${shouldShow('state') ? 'is-invalid' : isValidField('state', state) ? 'is-valid' : ''}`}
                        placeholder="e.g. Maharashtra"
                        value={state}
                        onBlur={() => {
                          const v = trimFieldValue(state);
                          setState(v);
                          markTouched('state');
                          validateAndSet('state', v);
                        }}
                        onChange={(e) => {
                          const v = normalizeSingleSpaceText(e.target.value);
                          setState(v);
                          markTouched('state');
                          validateAndSet('state', v);
                        }}
                      />
                      <FieldFeedback name="state" value={state} successText="Valid" />
                    </div>

                    {/* GSTIN (Optional) */}
                    <div className="form-group">
                      <label className="form-label">
                        <span>GSTIN Number</span>
                        <span style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px', backgroundColor: '#F5F5F4', color: '#78716C', fontWeight: 600 }}>
                          Optional
                        </span>
                      </label>
                      <div className="input-with-icon">
                        <div className="input-icon">
                          <FileText size={18} />
                        </div>
                        <input
                          type="text"
                          maxLength={15}
                          className={`form-control ${shouldShow('gstin') ? 'is-invalid' : (touched.gstin && gstin.length === 15 && !formErrors.gstin) ? 'is-valid' : ''}`}
                          placeholder="e.g. 27AAAAA1111A1Z5"
                          value={gstinFocused ? gstin : maskGSTIN(gstin)}
                          onFocus={() => setGstinFocused(true)}
                          onBlur={() => {
                            setGstinFocused(false);
                            markTouched('gstin');
                            validateAndSet('gstin', gstin);
                          }}
                          onChange={(e) => {
                            const v = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 15);
                            setGstin(v);
                            markTouched('gstin');
                            validateAndSet('gstin', v);
                          }}
                        />
                      </div>
                      {touched.gstin && gstin.length > 0 && gstin.length < 15 && !formErrors.gstin && (
                        <div style={{ fontSize: '0.75rem', color: '#78716C', marginTop: '6px', fontWeight: 600 }}>
                          {gstin.length}/15 characters
                        </div>
                      )}
                      <FieldFeedback name="gstin" value={gstin} successText="Valid GSTIN with checksum ✓" />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 4: ACCOUNT CREDENTIALS & SECURITY */}
              {!isAuthenticated && (
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em', marginBottom: '14px' }}>
                    4. Account Credentials & Login Password
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                    {/* Password */}
                    <div className="form-group">
                      <label className="form-label">
                        <span>Account Login Password <span style={{ color: '#DC2626' }}>*</span></span>
                        <span style={{ fontSize: '0.75rem', color: '#78716C', fontWeight: 500 }}>Min 8 characters</span>
                      </label>
                      <div className="input-with-icon" style={{ position: 'relative' }}>
                        <div className="input-icon">
                          <Lock size={18} />
                        </div>
                        <input
                          type={showAdminPassword ? 'text' : 'password'}
                          name="new_admin_password"
                          autoComplete="new-password"
                          className={`form-control ${shouldShow('adminPassword') ? 'is-invalid' : isValidField('adminPassword', adminPassword) ? 'is-valid' : ''}`}
                          placeholder="Create your login password"
                          value={adminPassword}
                          onBlur={() => {
                            markTouched('adminPassword');
                            validateAndSet('adminPassword', adminPassword);
                          }}
                          onChange={(e) => {
                            const v = e.target.value;
                            setAdminPassword(v);
                            markTouched('adminPassword');
                            validateAndSet('adminPassword', v);
                            // Re-validate confirm if it was already touched
                            if (touched.confirmPassword) {
                              validateAndSet('confirmPassword', confirmPassword);
                            }
                          }}
                        />
                        <button
                          className="password-visibility-toggle"
                          type="button"
                          onClick={() => setShowAdminPassword(!showAdminPassword)}
                          style={{
                            position: 'absolute',
                            right: '12px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: 'transparent',
                            border: 'none',
                            color: '#78716C',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          {showAdminPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>

                      {/* Live Password Strength Meter */}
                      {adminPassword.length > 0 && (
                        <div style={{ marginTop: '10px' }}>
                          <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                            {[1, 2, 3, 4].map((n) => (
                              <div
                                key={n}
                                style={{
                                  flex: 1,
                                  height: '5px',
                                  borderRadius: '3px',
                                  backgroundColor: pwdStrength.score >= n ? pwdStrength.color : '#E2E8F0',
                                  transition: 'background-color 0.2s ease',
                                }}
                              />
                            ))}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700 }}>
                            <span style={{ color: '#475569' }}>Password strength</span>
                            <span style={{ color: pwdStrength.color }}>{pwdStrength.label}</span>
                          </div>

                          {/* Live requirements checklist */}
                          <div
                            style={{
                              marginTop: '10px',
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                              gap: '6px 12px',
                            }}
                          >
                            {pwdChecks.map((c) => (
                              <div
                                key={c.label}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  fontSize: '0.74rem',
                                  color: c.ok ? '#059669' : '#94A3B8',
                                  fontWeight: 600,
                                }}
                              >
                                {c.ok ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                                <span>{c.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <FieldFeedback name="adminPassword" value={adminPassword} successText="Strong password set" />
                    </div>

                    {/* Confirm Password */}
                    <div className="form-group">
                      <label className="form-label">
                        <span>Confirm Password <span style={{ color: '#DC2626' }}>*</span></span>
                      </label>
                      <div className="input-with-icon" style={{ position: 'relative' }}>
                        <div className="input-icon">
                          <ShieldCheck size={18} />
                        </div>
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="new_confirm_password"
                          autoComplete="new-password"
                          className={`form-control ${shouldShow('confirmPassword') ? 'is-invalid' : isValidField('confirmPassword', confirmPassword) ? 'is-valid' : ''}`}
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onBlur={() => {
                            markTouched('confirmPassword');
                            validateAndSet('confirmPassword', confirmPassword);
                          }}
                          onChange={(e) => {
                            const v = e.target.value;
                            setConfirmPassword(v);
                            markTouched('confirmPassword');
                            validateAndSet('confirmPassword', v);
                          }}
                        />
                        <button
                          className="password-visibility-toggle"
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          style={{
                            position: 'absolute',
                            right: '12px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: 'transparent',
                            border: 'none',
                            color: '#78716C',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      <FieldFeedback name="confirmPassword" value={confirmPassword} successText="Passwords match" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Buttons Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '36px', paddingTop: '20px', borderTop: '1px solid #E7E5E4' }}>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="btn btn-outline"
                style={{ padding: '12px 22px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}
              >
                <ArrowLeft size={16} />
                <span>Back to Business Selection</span>
              </button>

              <button
                type="button"
                onClick={handleStep2Continue}
                style={{
                  padding: '14px 32px',
                  borderRadius: '12px',
                  background: selectedBusinessOption
                    ? `linear-gradient(135deg, ${selectedBusinessOption.themeColor} 0%, ${selectedBusinessOption.secondaryColor || selectedBusinessOption.themeColor} 100%)`
                    : 'var(--primary, #3366CC)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  boxShadow: selectedBusinessOption?.themeColor
                    ? `0 4px 14px ${selectedBusinessOption.themeColor}55`
                    : '0 4px 14px rgba(9, 0, 64, 0.35)',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>Continue to Plan Selection</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: INDUSTRY-SPECIFIC PLAN SELECTION                                  */}
        {/* ========================================================================= */}
        {currentStep === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <div
              className="card"
              style={{
                backgroundColor: '#FFFFFF',
                padding: '24px 32px',
                borderRadius: '16px',
                border: '1px solid #E7E5E4',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-primary, #37352F)', letterSpacing: '0.06em' }}>
                    Dedicated Plans
                  </span>
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary, #37352F)' }}>
                  Plans for {selectedBusinessOption?.name}
                </h3>
              </div>

              {/* Monthly / Annual Toggle */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#F1F5F9',
                  padding: '4px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-default, #E9E9E7)',
                }}
              >
                <button
                  onClick={() => setBillingCycle('MONTHLY')}
                  style={{
                    padding: '6px 16px',
                    borderRadius: '9999px',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: billingCycle === 'MONTHLY' ? 'var(--primary, #3366CC)' : 'transparent',
                    color: billingCycle === 'MONTHLY' ? '#FFFFFF' : '#475569',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle('ANNUAL')}
                  style={{
                    padding: '6px 16px',
                    borderRadius: '9999px',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: billingCycle === 'ANNUAL' ? 'var(--primary, #3366CC)' : 'transparent',
                    color: billingCycle === 'ANNUAL' ? '#FFFFFF' : '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>Annual</span>
                  <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', backgroundColor: '#F59E0B', color: '#FFFFFF', fontWeight: 700 }}>
                    20% OFF
                  </span>
                </button>
              </div>
            </div>

            {/* Plans Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
              {currentIndustryPlans.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
                const price = billingCycle === 'MONTHLY' ? plan.monthlyPrice : plan.annualPrice;

                return (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlanId(plan.id)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '16px',
                      border: isSelected ? '2px solid var(--primary, #3366CC)' : '1px solid var(--border-default, #E9E9E7)',
                      padding: '30px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      position: 'relative',
                      boxShadow: isSelected
                        ? '0 12px 28px -6px rgba(9, 0, 64, 0.22)'
                        : '0 1px 3px 0 rgba(9, 0, 64, 0.05)',
                      transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {plan.isPopular && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '-12px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          backgroundColor: '#F59E0B',
                          color: '#FFFFFF',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '3px 12px',
                          borderRadius: '9999px',
                          letterSpacing: '0.04em',
                          boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
                        }}
                      >
                        MOST POPULAR
                      </div>
                    )}

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <h4 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary, #37352F)' }}>{plan.name}</h4>
                        <div
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            border: isSelected ? '2px solid var(--primary, #3366CC)' : '2px solid var(--border-default, #E9E9E7)',
                            backgroundColor: isSelected ? 'var(--primary, #3366CC)' : '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFFFFF',
                          }}
                        >
                          {isSelected && <Check size={13} strokeWidth={3} />}
                        </div>
                      </div>

                      <p style={{ fontSize: '0.84rem', color: '#475569', marginBottom: '16px', minHeight: '38px' }}>
                        {plan.description}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid #E2E8F0' }}>
                        <span style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>{price}</span>
                        <span style={{ fontSize: '0.85rem', color: '#475569' }}>/month</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                        {plan.features.map((feature, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: 'var(--text-primary, #37352F)' }}>
                            <div style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: 'var(--primary-subtle, #EBF1FA)', color: 'var(--text-primary, #37352F)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Check size={10} strokeWidth={3} />
                            </div>
                            <span>{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        backgroundColor: isSelected ? 'var(--primary, #3366CC)' : 'var(--bg-secondary, #F7F7F5)',
                        color: isSelected ? '#FFFFFF' : 'var(--text-primary, #37352F)',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        textAlign: 'center',
                        border: isSelected ? 'none' : '1px solid #E2E8F0',
                      }}
                    >
                      {isSelected ? '✓ Plan Selected' : 'Choose Plan'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' }}>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="btn btn-outline"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <ArrowLeft size={16} />
                <span>Back to Business Registration Setup</span>
              </button>

              <button
                type="button"
                onClick={handleStep3Continue}
                style={{
                  padding: '12px 28px',
                  borderRadius: '10px',
                  background: selectedBusinessOption
                    ? `linear-gradient(135deg, ${selectedBusinessOption.themeColor} 0%, ${selectedBusinessOption.secondaryColor || selectedBusinessOption.themeColor} 100%)`
                    : 'var(--primary, #3366CC)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: selectedBusinessOption?.themeColor
                    ? `0 4px 12px ${selectedBusinessOption.themeColor}55`
                    : '0 4px 12px rgba(9, 0, 64, 0.25)',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>Continue to Confirmation</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: REVIEW & CONFIRMATION                                             */}
        {/* ========================================================================= */}
        {currentStep === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div
              className="card"
              style={{
                backgroundColor: '#FFFFFF',
                padding: '36px',
                borderRadius: '20px',
                border: '1px solid var(--border-default, #E9E9E7)',
                boxShadow: '0 10px 30px -5px rgba(9, 0, 64, 0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px', paddingBottom: '18px', borderBottom: '1px solid #E2E8F0' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: selectedBusinessOption?.lightBg || '#F0EEF8',
                    border: `1px solid ${selectedBusinessOption?.themeColor ? `${selectedBusinessOption.themeColor}33` : '#D7D0F0'}`,
                    color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={24} color="#10B981" />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>
                    Review Business Registration Setup & Confirm
                  </h2>
                  <span style={{ fontSize: '0.86rem', color: '#475569' }}>
                    Please verify your details before creating your dedicated workspace.
                  </span>
                </div>
              </div>

              {/* Summary Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                {/* Business Summary */}
                <div style={{ padding: '22px', borderRadius: '14px', backgroundColor: 'var(--bg-secondary, #F7F7F5)', border: '1px solid var(--border-default, #E9E9E7)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em', marginBottom: '10px' }}>
                    Business Profile
                  </div>
                  <h4 style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--text-primary, #37352F)', marginBottom: '8px' }}>
                    {businessName}
                  </h4>
                  <div style={{ fontSize: '0.86rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div><strong>Owner:</strong> {ownerName}</div>
                    <div><strong>Business Type:</strong> {businessType === 'MULTIPLE' ? 'Multi-Outlet / Multiple Branches' : 'Single Outlet / Single Branch'}</div>
                    <div><strong>Account Role:</strong> {userRole === 'SINGLE_USER' ? 'Single User (Operator)' : 'Admin / Owner'}</div>
                    <div><strong>Mobile:</strong> {mobile}</div>
                    <div><strong>Email:</strong> {email}</div>
                    <div><strong>Location:</strong> {address}, {city}, {state}</div>
                    {gstin && <div><strong>GSTIN:</strong> {maskGSTIN(gstin)}</div>}
                  </div>
                </div>

                {/* Industry & Plan Summary */}
                <div style={{ padding: '22px', borderRadius: '14px', backgroundColor: 'var(--bg-secondary, #F7F7F5)', border: '1px solid var(--border-default, #E9E9E7)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em', marginBottom: '10px' }}>
                    Selected Industry & Plan
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      backgroundColor: selectedBusinessOption?.lightBg || '#F0EEF8',
                      color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      marginBottom: '10px',
                      border: `1px solid ${selectedBusinessOption?.themeColor ? `${selectedBusinessOption.themeColor}33` : '#D7D0F0'}`,
                    }}
                  >
                    <span>{selectedBusinessOption?.name}</span>
                  </div>
                  <h4 style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--text-primary, #37352F)', marginBottom: '4px' }}>
                    {chosenPlanDetails.name}
                  </h4>
                  <div style={{ fontSize: '0.86rem', color: '#475569' }}>
                    <strong>Billing:</strong> {billingCycle === 'MONTHLY' ? `${chosenPlanDetails.monthlyPrice}/month (Monthly)` : `${chosenPlanDetails.annualPrice}/month (Billed Annually)`}
                  </div>
                </div>

                {/* Operator Session Summary */}
                <div style={{ padding: '22px', borderRadius: '14px', backgroundColor: 'var(--bg-secondary, #F7F7F5)', border: '1px solid var(--border-default, #E9E9E7)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: selectedBusinessOption?.themeColor || 'var(--primary, #3366CC)', letterSpacing: '0.06em', marginBottom: '10px' }}>
                    Operator Account
                  </div>
                  <h4 style={{ fontSize: '1.18rem', fontWeight: 700, color: 'var(--text-primary, #37352F)', marginBottom: '8px' }}>
                    {ownerName || user?.fullName || user?.username || 'Primary Administrator'}
                  </h4>
                  <div style={{ fontSize: '0.86rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div><strong>Login Identifiers:</strong> Username, Email ({email || user?.email}), or Mobile ({mobile || user?.phone})</div>
                    <div><strong>Access Level:</strong> {userRole === 'SINGLE_USER' ? 'Single User Operator (ROLE_USER)' : 'Master Admin / Owner (ROLE_OWNER)'}</div>
                    <div><strong>Branch Mode:</strong> {businessType === 'MULTIPLE' ? 'Multi-Branch Centralized Sync' : 'Single Standalone Branch'}</div>
                    <div><strong>Status:</strong> Ready to Launch</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '20px', borderTop: '1px solid #E2E8F0' }}>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  disabled={submitting}
                  className="btn btn-outline"
                  style={{ padding: '12px 22px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <ArrowLeft size={16} />
                  <span>Back to Plans</span>
                </button>

                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={submitting}
                  style={{
                    padding: '14px 36px',
                    borderRadius: '12px',
                    background: selectedBusinessOption
                      ? `linear-gradient(135deg, ${selectedBusinessOption.themeColor} 0%, ${selectedBusinessOption.secondaryColor || selectedBusinessOption.themeColor} 100%)`
                      : 'var(--primary, #3366CC)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '1.05rem',
                    border: 'none',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: selectedBusinessOption?.themeColor
                      ? `0 4px 14px ${selectedBusinessOption.themeColor}55`
                      : '0 4px 14px rgba(9, 0, 64, 0.35)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Configuring Workspace & Dashboard...</span>
                    </>
                  ) : (
                    <>
                      <span>Launch My Workspace Now</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* INTERACTIVE QUICK SIGN IN MODAL                                           */}
        {/* ========================================================================= */}
        {showLoginModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(9, 0, 64, 0.65)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
            onClick={() => setShowLoginModal(false)}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '460px',
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                boxShadow: '0 25px 50px -12px rgba(9, 0, 64, 0.25)',
                border: '1px solid var(--border-default, #E9E9E7)',
                padding: '32px',
                position: 'relative',
                animation: 'modalSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: '1px solid var(--border-default, #E9E9E7)',
                  backgroundColor: 'var(--bg-secondary, #F7F7F5)',
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <X size={18} />
              </button>

              {/* Modal Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '22px' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '14px',
                    background: 'var(--primary, #3366CC)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 18px rgba(9, 0, 64, 0.3)',
                  }}
                >
                  <Lock size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', marginBottom: '2px' }}>
                    {`Login to ${selectedIndustryType === 'MESS' ? 'Mess' : selectedIndustryType === 'CAFE' ? 'Cafe' : 'Hotel'} Workspace`}
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: '#475569' }}>
                    {selectedIndustryType === 'MESS'
                      ? 'Access your active dining mess and meal passes dashboard'
                      : selectedIndustryType === 'CAFE'
                        ? 'Access your active cafe table POS and bistro dashboard'
                        : 'Access your active hotel lodging and dining dashboard'}
                  </p>
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleModalLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary, #37352F)', marginBottom: '6px' }}>
                    Username, Email, or Mobile Number
                  </label>
                  <div className="input-with-icon">
                    <div className="input-icon">
                      <User size={18} color="#64748B" />
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. admin, owner@hotel.com, or 9876543210"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.86rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Password
                  </label>
                  <div className="input-with-icon" style={{ position: 'relative' }}>
                    <div className="input-icon">
                      <Lock size={18} color="#64748B" />
                    </div>
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      style={{ paddingRight: '40px' }}
                    />
                    <button
                      className="password-visibility-toggle"
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#64748B',
                        cursor: 'pointer',
                      }}
                    >
                      {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#475569' }}>
                    <input
                      type="checkbox"
                      checked={loginRemember}
                      onChange={(e) => setLoginRemember(e.target.checked)}
                      style={{ borderRadius: '4px', cursor: 'pointer' }}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLoginModal(false);
                      setShowForgotModal(true);
                    }}
                    style={{ background: 'none', border: 'none', color: 'var(--text-primary, #37352F)', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  style={{
                    marginTop: '4px',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'var(--primary, #3366CC)',
                    color: '#FFFFFF',
                    fontSize: '0.98rem',
                    fontWeight: 800,
                    border: 'none',
                    cursor: loginLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 6px 18px rgba(9, 0, 64, 0.35)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {loginLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Login to Dashboard</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              {/* Link to New Business Registration */}
              <div style={{ textAlign: 'center', marginTop: '18px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
                <span style={{ fontSize: '0.84rem', color: '#64748B' }}>
                  New to Ajalkar POS-Billing?{' '}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowLoginModal(false);
                    setCurrentStep(1);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary, #37352F)',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    textDecoration: 'none',
                  }}
                >
                  Register Your Business →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* FORGOT / RESET PASSWORD MODAL                                             */}
        {/* ========================================================================= */}
        {showForgotModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(9, 0, 64, 0.65)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
            onClick={() => setShowForgotModal(false)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '20px',
                padding: '30px',
                maxWidth: '420px',
                width: '100%',
                boxShadow: '0 25px 50px -12px rgba(9, 0, 64, 0.25)',
                border: '1px solid var(--border-default, #E9E9E7)',
                position: 'relative',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--primary-subtle, #EBF1FA)',
                      color: 'var(--text-primary, #37352F)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <HelpCircle size={20} color="var(--primary, #3366CC)" />
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>Reset Password</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#64748B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {forgotSent ? (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <CheckCircle2 size={44} color="#10B981" style={{ margin: '0 auto 14px' }} />
                  <h4 style={{ fontWeight: 800, color: 'var(--text-primary, #37352F)', fontSize: '1.1rem' }}>Instructions Sent!</h4>
                  <p style={{ fontSize: '0.86rem', color: '#475569', marginTop: '6px', lineHeight: 1.5 }}>
                    We have sent password recovery instructions to <strong>{forgotEmail}</strong>. Please check your inbox.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotModal(false);
                      setForgotSent(false);
                      setShowLoginModal(true);
                    }}
                    style={{
                      width: '100%',
                      marginTop: '20px',
                      padding: '12px',
                      borderRadius: '10px',
                      background: 'var(--primary, #3366CC)',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Return to Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <p style={{ fontSize: '0.86rem', color: '#475569', lineHeight: 1.5 }}>
                    Enter your registered email address or mobile number to receive password recovery instructions.
                  </p>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary, #37352F)' }}>
                      Email Address or Mobile Number
                    </label>
                    <div className="input-with-icon">
                      <div className="input-icon">
                        <Mail size={17} color="#64748B" />
                      </div>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="e.g. admin@ajalkar.com or 9876543210"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        autoFocus
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotModal(false);
                        setShowLoginModal(true);
                      }}
                      className="btn btn-outline"
                      style={{ flex: 1, padding: '12px', borderRadius: '10px', fontWeight: 700 }}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      style={{
                        flex: 1,
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'var(--primary, #3366CC)',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(9, 0, 64, 0.25)',
                      }}
                    >
                      Send Link
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};