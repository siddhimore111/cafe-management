import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  Linking,
  Platform,
  Share,
} from 'react-native';
import { Feather, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useNavigation } from '@react-navigation/native';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import { useAuth } from '../context/AuthContext';

export type PlatformOption = 'mobile' | 'desktop' | 'both';
export type PlanTypeOption = 'software' | 'printer';
export type DurationOption = '1year' | '3years' | 'lifetime';

export const PlanUpgradeScreen: React.FC = () => {
  const navigation = useNavigation();
  const { tr, language } = useCafeLanguage();
  const { user } = useAuth();

  // Wizard Step: 1 = Select Plan, 2 = Pay for Your Plan, 3 = Submit Verification, 4 = Success
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Selections
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformOption>('both');
  const [selectedPlanType, setSelectedPlanType] = useState<PlanTypeOption>('software');
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>('3years');
  const [showComparison, setShowComparison] = useState<boolean>(false);

  // Step 3 Form Data
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [screenshotUri, setScreenshotUri] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);

  const orderReference = '#10029';
  const merchantUpi = 'ajalkarkalyani00-1@okaxis';
  const supportPhone = '+91 9625619177';

  // Pricing Matrix
  const basePrices: Record<DurationOption, Record<PlanTypeOption, number>> = {
    '1year': { software: 2999, printer: 6999 },
    '3years': { software: 6999, printer: 10999 },
    'lifetime': { software: 24999, printer: 28999 },
  };

  const basePrice = useMemo(() => {
    return basePrices[selectedDuration][selectedPlanType];
  }, [selectedDuration, selectedPlanType]);

  const gstAmount = useMemo(() => {
    return +(basePrice * 0.18).toFixed(2);
  }, [basePrice]);

  const totalAmount = useMemo(() => {
    return +(basePrice + gstAmount).toFixed(2);
  }, [basePrice, gstAmount]);

  const projectedValidity = useMemo(() => {
    if (selectedDuration === 'lifetime') return 'Lifetime Validity';
    const now = new Date();
    const years = selectedDuration === '1year' ? 1 : 3;
    const targetDate = new Date(now.setFullYear(now.getFullYear() + years));
    return targetDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }, [selectedDuration]);

  const selectedPlanTitle = useMemo(() => {
    const plat = selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop Only' : 'Mobile Only';
    const pType = selectedPlanType === 'printer' ? 'Software + Printer' : 'Software Only';
    const dur = selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime';
    return `${plat} — ${pType} (${dur})`;
  }, [selectedPlatform, selectedPlanType, selectedDuration]);

  const upiUrl = useMemo(() => {
    return `upi://pay?pa=${merchantUpi}&pn=Ajalkar%20InfoTech&am=${totalAmount}&cu=INR&tn=Order%2010029`;
  }, [merchantUpi, totalAmount]);

  const qrImageUrl = useMemo(() => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${encodeURIComponent(upiUrl)}`;
  }, [upiUrl]);

  // Handlers
  const handleCopyUpi = async () => {
    try {
      await Clipboard.setStringAsync(merchantUpi);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      Alert.alert('Copied', merchantUpi);
    }
  };

  const handleOpenUpiApp = (appName: string) => {
    Linking.canOpenURL(upiUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(upiUrl);
        } else {
          Alert.alert(
            `Open ${appName}`,
            `Please copy the Merchant UPI ID: ${merchantUpi} and pay ₹${totalAmount.toLocaleString('en-IN')} inside ${appName}.`,
            [
              { text: 'Copy UPI ID', onPress: handleCopyUpi },
              { text: 'OK' },
            ]
          );
        }
      })
      .catch(() => {
        Alert.alert('Payment Instructions', `Copy UPI ID ${merchantUpi} and transfer ₹${totalAmount.toLocaleString('en-IN')}`);
      });
  };

  const handleDownloadQr = async () => {
    if (Platform.OS === 'web') {
      const link = document.createElement('a');
      link.href = qrImageUrl;
      link.download = `AjalkarBill-QR-${totalAmount}.png`;
      link.target = '_blank';
      link.click();
    } else {
      try {
        await Share.share({
          message: `Pay ₹${totalAmount} for AjalkarBill License to UPI ID: ${merchantUpi}\nUPI Link: ${upiUrl}`,
          title: 'AjalkarBill Payment QR',
        });
      } catch {
        Alert.alert('QR Code', `Scan with any UPI app to pay ₹${totalAmount}`);
      }
    }
  };

  const handlePickScreenshot = () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            setScreenshotUri(event.target?.result as string);
            setScreenshotName(file.name);
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
    } else {
      // Mobile fallback simulation / prompt
      Alert.alert(
        'Upload Payment Screenshot',
        'Attach your payment slip or transaction confirmation screen.',
        [
          {
            text: 'Use Sample Payment Slip',
            onPress: () => {
              setScreenshotUri('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&q=80');
              setScreenshotName('upi_payment_slip_10029.jpg');
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    }
  };

  const handleWhatsAppSupport = () => {
    const text = encodeURIComponent(`Hi Ajalkar InfoTech, I need assistance with Order ${orderReference} for ₹${totalAmount}`);
    Linking.openURL(`https://wa.me/919625619177?text=${text}`);
  };

  const handleCallSupport = () => {
    Linking.openURL('tel:+919625619177');
  };

  const isValidUtr = utrNumber.trim().length >= 6;
  const isScreenshotUploaded = !!screenshotUri;
  const canSubmitVerification = isValidUtr && isScreenshotUploaded;
  const completedRequirementsCount = (isValidUtr ? 1 : 0) + (isScreenshotUploaded ? 1 : 0);

  const handleSubmitVerification = () => {
    if (!canSubmitVerification) {
      Alert.alert('Incomplete Verification', 'Please provide a valid UTR number and attach payment screenshot.');
      return;
    }
    setCurrentStep(4);
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => {
            if (currentStep === 4) {
              navigation.goBack();
            } else if (currentStep === 3) {
              setCurrentStep(2);
            } else if (currentStep === 2) {
              setCurrentStep(1);
            } else {
              navigation.goBack();
            }
          }}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={20} color="#FFFFFF" />
          <Text style={styles.backButtonText}>
            {currentStep === 2 ? 'Change Plan' : currentStep === 3 ? 'Back' : 'Back'}
          </Text>
        </TouchableOpacity>

        <View style={styles.headerRefWrap}>
          <Text style={styles.headerRefLabel}>Order Reference:</Text>
          <Text style={styles.headerRefVal}>{orderReference}</Text>
        </View>
      </View>

      {/* Stepper Progress Bar */}
      {currentStep < 4 && (
        <View style={styles.stepperContainer}>
          <TouchableOpacity
            style={[styles.stepItem, currentStep === 1 && styles.stepItemActive]}
            onPress={() => setCurrentStep(1)}
            activeOpacity={0.8}
          >
            <View style={[styles.stepCircle, currentStep >= 1 && styles.stepCircleActive, currentStep > 1 && styles.stepCircleCompleted]}>
              {currentStep > 1 ? (
                <Feather name="check" size={12} color="#FFFFFF" />
              ) : (
                <Text style={styles.stepCircleText}>1</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, currentStep === 1 && styles.stepLabelActive]}>Select Plan</Text>
          </TouchableOpacity>

          <View style={[styles.stepConnector, currentStep >= 2 && styles.stepConnectorActive]} />

          <TouchableOpacity
            style={[styles.stepItem, currentStep === 2 && styles.stepItemActive]}
            onPress={() => {
              if (currentStep >= 2) setCurrentStep(2);
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.stepCircle, currentStep >= 2 && styles.stepCircleActive, currentStep > 2 && styles.stepCircleCompleted]}>
              {currentStep > 2 ? (
                <Feather name="check" size={12} color="#FFFFFF" />
              ) : (
                <Text style={styles.stepCircleText}>2</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, currentStep === 2 && styles.stepLabelActive]}>Pay for Your Plan</Text>
          </TouchableOpacity>

          <View style={[styles.stepConnector, currentStep >= 3 && styles.stepConnectorActive]} />

          <TouchableOpacity
            style={[styles.stepItem, currentStep === 3 && styles.stepItemActive]}
            onPress={() => {
              if (currentStep >= 3) setCurrentStep(3);
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.stepCircle, currentStep === 3 && styles.stepCircleActive]}>
              <Text style={styles.stepCircleText}>3</Text>
            </View>
            <Text style={[styles.stepLabel, currentStep === 3 && styles.stepLabelActive]}>Submit Verification</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView style={styles.scrollBody} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ========================================================================= */}
        {/* STEP 1: SELECT PLAN                                                      */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <View>
            {/* Promo Banner */}
            <View style={styles.promoBanner}>
              <Text style={styles.promoIcon}>⚡</Text>
              <Text style={styles.promoText}>50% discount on 3-year plan + camera QR scanner</Text>
            </View>

            {/* Title & Subtitle */}
            <View style={styles.titleSection}>
              <Text style={styles.mainTitle}>Renew Your AjalkarBill Plan</Text>
              <Text style={styles.mainSubtitle}>
                Choose your software validity, platform options, and hardware bundle. All existing data, tables, and settings are preserved when you renew.
              </Text>
            </View>

            {/* Account & License Card */}
            <View style={styles.accountCard}>
              <View style={styles.accountCardHeader}>
                <View style={styles.shieldIconWrap}>
                  <Feather name="shield" size={18} color="#3B82F6" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.accountCardTopRow}>
                    <Text style={styles.accountCardTag}>ACCOUNT & LICENSE</Text>
                    <View style={styles.proBadge}>
                      <Text style={styles.proBadgeText}>PRO PLAN</Text>
                    </View>
                  </View>
                  <Text style={styles.shopName} numberOfLines={1}>
                    {user?.fullName || 'Ajalkar Cafe & Bistro'}
                  </Text>
                </View>
              </View>

              <View style={styles.licenseMetricsGrid}>
                <View style={styles.licenseMetric}>
                  <Text style={styles.metricLabel}>Status</Text>
                  <Text style={[styles.metricVal, { color: '#10B981' }]}>Active (Pro)</Text>
                </View>
                <View style={styles.licenseMetric}>
                  <Text style={styles.metricLabel}>Current Plan</Text>
                  <Text style={styles.metricVal}>AjalkarBill Pro</Text>
                </View>
                <View style={styles.licenseMetric}>
                  <Text style={styles.metricLabel}>Validity</Text>
                  <Text style={[styles.metricVal, { color: '#38BDF8' }]}>158 Days Left</Text>
                </View>
              </View>

              <View style={styles.accountInfoNotice}>
                <Feather name="info" size={14} color="#94A3B8" style={{ marginTop: 2 }} />
                <Text style={styles.accountInfoNoticeText}>
                  Your data and settings are safe. Choosing a plan here adds time to your current expiry date. No downtime, and you won't lose any configuration, bills, or items.
                </Text>
              </View>
            </View>

            {/* 1. Choose Your Platform */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionNumBadge}>
                  <Text style={styles.sectionNumText}>1</Text>
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Choose Your Platform</Text>
                  <Text style={styles.sectionSub}>All versions sync across devices with cloud login</Text>
                </View>
              </View>

              {/* Mobile Only */}
              <TouchableOpacity
                style={[styles.platformCard, selectedPlatform === 'mobile' && styles.platformCardActive]}
                onPress={() => setSelectedPlatform('mobile')}
                activeOpacity={0.8}
              >
                <View style={styles.platformCardTop}>
                  <View style={styles.platformIconWrap}>
                    <Feather name="smartphone" size={20} color="#94A3B8" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.platformNameRow}>
                      <Text style={styles.platformName}>Mobile Only</Text>
                      <View style={styles.tierPill}>
                        <Text style={styles.tierPillText}>LITE</Text>
                      </View>
                    </View>
                    <Text style={styles.platformDesc}>
                      Billing on Android phones and tablets. Best for dining spots, food trucks, and small cafes.
                    </Text>
                  </View>
                  <View style={[styles.radioCircle, selectedPlatform === 'mobile' && styles.radioCircleActive]}>
                    {selectedPlatform === 'mobile' && <View style={styles.radioDot} />}
                  </View>
                </View>
                <View style={styles.platformCardBottom}>
                  <Text style={styles.platformSubInfo}>Software License</Text>
                  <Text style={styles.platformPrice}>from ₹1,000/yr</Text>
                </View>
              </TouchableOpacity>

              {/* Desktop Only */}
              <TouchableOpacity
                style={[styles.platformCard, selectedPlatform === 'desktop' && styles.platformCardActive]}
                onPress={() => setSelectedPlatform('desktop')}
                activeOpacity={0.8}
              >
                <View style={styles.platformCardTop}>
                  <View style={styles.platformIconWrap}>
                    <Feather name="monitor" size={20} color="#94A3B8" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.platformNameRow}>
                      <Text style={styles.platformName}>Desktop Only</Text>
                      <View style={styles.tierPill}>
                        <Text style={styles.tierPillText}>STANDARD</Text>
                      </View>
                    </View>
                    <Text style={styles.platformDesc}>
                      Full desktop billing on Windows PC. Best for busy billing counters with thermal printers and barcode scanners.
                    </Text>
                  </View>
                  <View style={[styles.radioCircle, selectedPlatform === 'desktop' && styles.radioCircleActive]}>
                    {selectedPlatform === 'desktop' && <View style={styles.radioDot} />}
                  </View>
                </View>
                <View style={styles.platformCardBottom}>
                  <Text style={styles.platformSubInfo}>Software License</Text>
                  <Text style={styles.platformPrice}>from ₹1,500/yr</Text>
                </View>
              </TouchableOpacity>

              {/* Mobile + Desktop (Recommended) */}
              <TouchableOpacity
                style={[styles.platformCard, selectedPlatform === 'both' && styles.platformCardActive, styles.platformCardRecommended]}
                onPress={() => setSelectedPlatform('both')}
                activeOpacity={0.8}
              >
                <View style={styles.platformCardTop}>
                  <View style={[styles.platformIconWrap, { backgroundColor: '#1E3A8A' }]}>
                    <MaterialCommunityIcons name="devices" size={22} color="#60A5FA" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.platformNameRow}>
                      <Text style={[styles.platformName, { color: '#FFFFFF' }]}>Mobile + Desktop</Text>
                      <View style={[styles.tierPill, { backgroundColor: '#B45309' }]}>
                        <Text style={[styles.tierPillText, { color: '#FEF3C7' }]}>RECOMMENDED</Text>
                      </View>
                    </View>
                    <Text style={[styles.platformDesc, { color: '#CBD5E1' }]}>
                      Total solution: Run cashier counters on desktop while waitstaff take orders on mobile. Cloud-synced in real-time.
                    </Text>
                  </View>
                  <View style={[styles.radioCircle, selectedPlatform === 'both' && styles.radioCircleActive]}>
                    {selectedPlatform === 'both' && <View style={styles.radioDot} />}
                  </View>
                </View>
                <View style={styles.platformCardBottom}>
                  <Text style={styles.platformSubInfo}>Software License</Text>
                  <Text style={[styles.platformPrice, { color: '#60A5FA' }]}>from ₹2,000/yr</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* 2. Choose Plan Type */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionNumBadge}>
                  <Text style={styles.sectionNumText}>2</Text>
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Choose Plan Type</Text>
                  <Text style={styles.sectionSub}>Optionally add hardware with free shipping</Text>
                </View>
              </View>

              {/* Software Only */}
              <TouchableOpacity
                style={[styles.planTypeCard, selectedPlanType === 'software' && styles.planTypeCardActive]}
                onPress={() => setSelectedPlanType('software')}
                activeOpacity={0.8}
              >
                <View style={styles.planTypeTop}>
                  <View style={[styles.planTypeIconWrap, selectedPlanType === 'software' && { backgroundColor: '#2563EB' }]}>
                    <Feather name="code" size={18} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planTypeTitle}>Software Only</Text>
                    <Text style={styles.planTypeSubtitle}>License key sent via email & WhatsApp</Text>
                  </View>
                  <View style={[styles.radioCircle, selectedPlanType === 'software' && styles.radioCircleActive]}>
                    {selectedPlanType === 'software' && <View style={styles.radioDot} />}
                  </View>
                </View>

                <View style={styles.checklistWrap}>
                  <View style={styles.checkItem}>
                    <Feather name="check" size={14} color="#10B981" />
                    <Text style={styles.checkText}>Full AjalkarBill access for all chosen platforms</Text>
                  </View>
                  <View style={styles.checkItem}>
                    <Feather name="check" size={14} color="#10B981" />
                    <Text style={styles.checkText}>All updates and new features during subscription period</Text>
                  </View>
                  <View style={styles.checkItem}>
                    <Feather name="check" size={14} color="#10B981" />
                    <Text style={styles.checkText}>Unlimited cloud sync and backup</Text>
                  </View>
                </View>

                <View style={styles.planTypeFooter}>
                  <Text style={styles.footerNote}>Hardware: Not included</Text>
                  <Text style={styles.footerNoteGreen}>Free WhatsApp / Call Support</Text>
                </View>
              </TouchableOpacity>

              {/* Software + Printer */}
              <TouchableOpacity
                style={[styles.planTypeCard, selectedPlanType === 'printer' && styles.planTypeCardActive]}
                onPress={() => setSelectedPlanType('printer')}
                activeOpacity={0.8}
              >
                <View style={styles.planTypeTop}>
                  <View style={[styles.planTypeIconWrap, selectedPlanType === 'printer' && { backgroundColor: '#2563EB' }]}>
                    <Feather name="printer" size={18} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.planTypeTitle}>Software + Printer</Text>
                      <View style={[styles.tierPill, { backgroundColor: '#065F46' }]}>
                        <Text style={[styles.tierPillText, { color: '#A7F3D0' }]}>RECOMMENDED BUNDLE</Text>
                      </View>
                    </View>
                    <Text style={styles.planTypeSubtitle}>Includes 2-inch Bluetooth / USB Thermal Printer</Text>
                  </View>
                  <View style={[styles.radioCircle, selectedPlanType === 'printer' && styles.radioCircleActive]}>
                    {selectedPlanType === 'printer' && <View style={styles.radioDot} />}
                  </View>
                </View>

                <View style={styles.checklistWrap}>
                  <View style={styles.checkItem}>
                    <Feather name="check" size={14} color="#10B981" />
                    <Text style={styles.checkText}>Full AjalkarBill software license for all platforms</Text>
                  </View>
                  <View style={styles.checkItem}>
                    <Feather name="check" size={14} color="#10B981" />
                    <Text style={styles.checkText}>High-speed 58mm / 80mm Bluetooth Thermal Printer</Text>
                  </View>
                  <View style={styles.checkItem}>
                    <Feather name="check" size={14} color="#10B981" />
                    <Text style={styles.checkText}>3 thermal paper rolls + power adapter included</Text>
                  </View>
                </View>

                <View style={styles.planTypeFooter}>
                  <Text style={[styles.footerNote, { color: '#60A5FA' }]}>Hardware: Printer Included</Text>
                  <Text style={styles.footerNoteGreen}>Free Home Delivery (India)</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* 3. Choose Subscription Duration */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionNumBadge}>
                  <Text style={styles.sectionNumText}>3</Text>
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Choose Subscription Duration</Text>
                  <Text style={styles.sectionSub}>All plans include 24/7 support</Text>
                </View>
              </View>

              {/* 1 Year */}
              <TouchableOpacity
                style={[styles.durationCard, selectedDuration === '1year' && styles.durationCardActive]}
                onPress={() => setSelectedDuration('1year')}
                activeOpacity={0.8}
              >
                <View style={styles.durationCardLeft}>
                  <View style={styles.durationHeaderRow}>
                    <Text style={styles.durationTitle}>1 Year</Text>
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationBadgeText}>POPULAR</Text>
                    </View>
                  </View>
                  <Text style={styles.durationSubtitle}>Standard annual subscription</Text>
                </View>
                <View style={styles.durationCardRight}>
                  <Text style={styles.durationPrice}>
                    ₹{basePrices['1year'][selectedPlanType].toLocaleString('en-IN')}/-
                  </Text>
                  <View style={[styles.radioCircle, selectedDuration === '1year' && styles.radioCircleActive]}>
                    {selectedDuration === '1year' && <View style={styles.radioDot} />}
                  </View>
                </View>
              </TouchableOpacity>

              {/* 3 Years */}
              <TouchableOpacity
                style={[styles.durationCard, selectedDuration === '3years' && styles.durationCardActive]}
                onPress={() => setSelectedDuration('3years')}
                activeOpacity={0.8}
              >
                <View style={styles.durationCardLeft}>
                  <View style={styles.durationHeaderRow}>
                    <Text style={styles.durationTitle}>3 Years</Text>
                    <View style={[styles.durationBadge, { backgroundColor: '#065F46' }]}>
                      <Text style={[styles.durationBadgeText, { color: '#A7F3D0' }]}>BEST VALUE</Text>
                    </View>
                  </View>
                  <Text style={[styles.durationSubtitle, { color: '#10B981', fontWeight: '600' }]}>
                    Save ₹2,000/- vs 1 year renewal
                  </Text>
                  <Text style={[styles.durationSubtitle, { marginTop: 2 }]}>
                    Includes 1 Free Thermal Paper Roll Box
                  </Text>
                </View>
                <View style={styles.durationCardRight}>
                  <Text style={[styles.durationPrice, { color: '#10B981' }]}>
                    ₹{basePrices['3years'][selectedPlanType].toLocaleString('en-IN')}/-
                  </Text>
                  <View style={[styles.radioCircle, selectedDuration === '3years' && styles.radioCircleActive]}>
                    {selectedDuration === '3years' && <View style={styles.radioDot} />}
                  </View>
                </View>
              </TouchableOpacity>

              {/* Lifetime */}
              <TouchableOpacity
                style={[styles.durationCard, selectedDuration === 'lifetime' && styles.durationCardActive]}
                onPress={() => setSelectedDuration('lifetime')}
                activeOpacity={0.8}
              >
                <View style={styles.durationCardLeft}>
                  <View style={styles.durationHeaderRow}>
                    <Text style={styles.durationTitle}>Lifetime</Text>
                    <View style={[styles.durationBadge, { backgroundColor: '#78350F' }]}>
                      <Text style={[styles.durationBadgeText, { color: '#FDE68A' }]}>ONE-TIME</Text>
                    </View>
                  </View>
                  <Text style={styles.durationSubtitle}>Lifetime License • No Renewals</Text>
                </View>
                <View style={styles.durationCardRight}>
                  <Text style={[styles.durationPrice, { color: '#F59E0B' }]}>
                    ₹{basePrices['lifetime'][selectedPlanType].toLocaleString('en-IN')}/-
                  </Text>
                  <View style={[styles.radioCircle, selectedDuration === 'lifetime' && styles.radioCircleActive]}>
                    {selectedDuration === 'lifetime' && <View style={styles.radioDot} />}
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Feature Comparison Accordion */}
            <TouchableOpacity
              style={styles.accordionHeader}
              onPress={() => setShowComparison(!showComparison)}
              activeOpacity={0.7}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <MaterialCommunityIcons name="layers-outline" size={18} color="#60A5FA" />
                <Text style={styles.accordionTitle}>Compare All Platform Features</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={styles.accordionSubtext}>{showComparison ? 'Hide' : 'View Comparison'}</Text>
                <Feather name={showComparison ? 'chevron-up' : 'chevron-down'} size={16} color="#94A3B8" />
              </View>
            </TouchableOpacity>

            {showComparison && (
              <View style={styles.comparisonTable}>
                <View style={styles.compRowHeader}>
                  <Text style={[styles.compColLabel, { fontWeight: '700' }]}>Feature</Text>
                  <Text style={styles.compCol}>Mobile</Text>
                  <Text style={styles.compCol}>Desktop</Text>
                  <Text style={[styles.compCol, { color: '#60A5FA', fontWeight: '700' }]}>Both</Text>
                </View>
                {[
                  ['Cloud Real-Time Sync', '✓', '✓', '✓'],
                  ['Quick Billing & Invoicing', '✓', '✓', '✓'],
                  ['Thermal Receipt Print', 'Bluetooth', 'USB / BT', 'All'],
                  ['Kitchen KDS / KOT Display', '✓', '✓', '✓'],
                  ['Offline Billing Cache', '✓', '✓', '✓'],
                  ['Barcode & QR Scanner', 'Camera', 'USB Gun', 'Both'],
                  ['Multi-Counter Cashier', '—', '✓', '✓ Unlimited'],
                  ['GST Filing & Sales Reports', 'Basic', 'Full', 'Advanced'],
                  ['Priority 24/7 Support', '✓', '✓', 'VIP Dedicated'],
                ].map(([feat, m, d, b], idx) => (
                  <View key={idx} style={[styles.compRow, idx % 2 === 1 && styles.compRowAlt]}>
                    <Text style={styles.compColLabel}>{feat}</Text>
                    <Text style={styles.compCol}>{m}</Text>
                    <Text style={styles.compCol}>{d}</Text>
                    <Text style={[styles.compCol, { color: '#60A5FA', fontWeight: '600' }]}>{b}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* 4. Selected Plan Summary */}
            <View style={styles.summaryCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionNumBadge}>
                  <Text style={styles.sectionNumText}>4</Text>
                </View>
                <Text style={styles.sectionTitle}>Selected Plan Summary</Text>
              </View>

              <View style={styles.summaryGrid}>
                <View style={styles.summaryTile}>
                  <Text style={styles.summaryTileLabel}>Platform</Text>
                  <Text style={styles.summaryTileVal}>
                    {selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop Only' : 'Mobile Only'}
                  </Text>
                </View>
                <View style={styles.summaryTile}>
                  <Text style={styles.summaryTileLabel}>Plan Type</Text>
                  <Text style={styles.summaryTileVal}>
                    {selectedPlanType === 'printer' ? 'Software + Printer' : 'Software Only'}
                  </Text>
                </View>
                <View style={styles.summaryTile}>
                  <Text style={styles.summaryTileLabel}>Duration</Text>
                  <Text style={styles.summaryTileVal}>
                    {selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime'}
                  </Text>
                </View>
                <View style={styles.summaryTile}>
                  <Text style={styles.summaryTileLabel}>Hardware</Text>
                  <Text style={styles.summaryTileVal}>
                    {selectedPlanType === 'printer' ? 'Thermal Printer' : 'None'}
                  </Text>
                </View>
              </View>

              <View style={styles.projectedValidityRow}>
                <Feather name="calendar" size={14} color="#38BDF8" />
                <Text style={styles.projectedValidityLabel}>Projected Validity:</Text>
                <Text style={styles.projectedValidityVal}>{projectedValidity}</Text>
              </View>

              <View style={styles.pricingBreakdown}>
                <View style={styles.pricingRow}>
                  <Text style={styles.pricingLabel}>Base Subscription</Text>
                  <Text style={styles.pricingVal}>₹{basePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                </View>
                <View style={styles.pricingRow}>
                  <Text style={styles.pricingLabel}>+ 18% GST</Text>
                  <Text style={styles.pricingVal}>₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                </View>
                <View style={styles.pricingDivider} />
                <View style={styles.pricingRowTotal}>
                  <Text style={styles.pricingTotalLabel}>TOTAL AMOUNT</Text>
                  <Text style={styles.pricingTotalVal}>₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.continueButton}
                onPress={() => setCurrentStep(2)}
                activeOpacity={0.85}
              >
                <Text style={styles.continueButtonText}>Continue to Payment</Text>
                <Feather name="arrow-right" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Customised Software Callout */}
            <View style={styles.customCallout}>
              <View style={styles.customIconWrap}>
                <MaterialCommunityIcons name="creation" size={20} color="#C084FC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.customTitle}>Need Customised Software?</Text>
                <Text style={styles.customDesc}>
                  We build custom features, integrations, and reports tailored to your food business.
                </Text>
                <TouchableOpacity onPress={handleWhatsAppSupport} activeOpacity={0.7} style={{ marginTop: 6 }}>
                  <Text style={styles.customLink}>Contact Personalized Guide →</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: PAY FOR YOUR PLAN                                                */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <View>
            <View style={styles.titleSection}>
              <Text style={styles.mainTitle}>Pay for Your Plan</Text>
              <Text style={styles.mainSubtitle}>
                Complete payment using UPI QR or tap to open your preferred payment app
              </Text>
            </View>

            {/* Locked Plan Details Header */}
            <View style={styles.lockedOrderBox}>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Selected Plan:</Text>
                <Text style={[styles.lockedVal, { flex: 1, textAlign: 'right', fontWeight: '700' }]}>
                  {selectedPlanTitle}
                </Text>
              </View>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Platform:</Text>
                <Text style={styles.lockedVal}>
                  {selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop' : 'Mobile'}
                </Text>
              </View>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Duration:</Text>
                <Text style={styles.lockedVal}>
                  {selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime'}
                </Text>
              </View>
              <View style={[styles.lockedRow, { marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#334155' }]}>
                <Text style={[styles.lockedLabel, { fontSize: 13 }]}>Amount (incl. 18% GST):</Text>
                <Text style={styles.lockedAmountVal}>₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/-</Text>
              </View>
            </View>

            {/* QR Code Card */}
            <View style={styles.qrCard}>
              <View style={styles.scanPayPill}>
                <Feather name="maximize" size={12} color="#10B981" />
                <Text style={styles.scanPayText}>Scan & Pay</Text>
              </View>

              <View style={styles.qrImageWrapper}>
                <Image
                  source={{ uri: qrImageUrl }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
              </View>

              <TouchableOpacity
                style={styles.downloadQrBtn}
                onPress={handleDownloadQr}
                activeOpacity={0.8}
              >
                <Feather name="download" size={14} color="#FFFFFF" />
                <Text style={styles.downloadQrText}>Download QR Code</Text>
              </TouchableOpacity>

              <Text style={styles.qrScanInstruction}>
                Scan this QR code using another phone or device.
              </Text>
              <Text style={styles.qrCompatibleNote}>
                Compatible with Google Pay, PhonePe, Paytm, BHIM, or any UPI app.
              </Text>
            </View>

            {/* Merchant UPI ID Box */}
            <View style={styles.merchantUpiBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.merchantUpiLabel}>MERCHANT UPI ID</Text>
                <Text style={styles.merchantUpiVal} numberOfLines={1}>{merchantUpi}</Text>
              </View>
              <TouchableOpacity
                style={[styles.copyBtn, copiedUpi && styles.copyBtnSuccess]}
                onPress={handleCopyUpi}
                activeOpacity={0.8}
              >
                <Feather name={copiedUpi ? 'check' : 'copy'} size={14} color="#FFFFFF" />
                <Text style={styles.copyBtnText}>{copiedUpi ? 'Copied' : 'Copy'}</Text>
              </TouchableOpacity>
            </View>

            {/* Or Pay Using Direct Buttons */}
            <View style={styles.orPaySection}>
              <View style={styles.orDividerRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>OR PAY USING</Text>
                <View style={styles.orLine} />
              </View>

              {/* Exact Amount Notice */}
              <View style={styles.exactAmountNotice}>
                <Feather name="alert-circle" size={16} color="#F59E0B" style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.exactAmountTitle}>
                    Enter this exact amount in payment app:
                  </Text>
                  <Text style={styles.exactAmountVal}>₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                  <Text style={styles.exactAmountSub}>
                    UPI ID and purpose name will be autofilled. You must verify the amount accurately.
                  </Text>
                </View>
              </View>

              {/* App Buttons Row */}
              <View style={styles.appButtonsRow}>
                {/* GPay */}
                <TouchableOpacity
                  style={[styles.appBtn, { backgroundColor: '#1E293B' }]}
                  onPress={() => handleOpenUpiApp('Google Pay')}
                  activeOpacity={0.8}
                >
                  <View style={[styles.appIconCircle, { backgroundColor: '#FFFFFF' }]}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#4285F4' }}>G</Text>
                  </View>
                  <Text style={styles.appBtnText}>GPay</Text>
                </TouchableOpacity>

                {/* PhonePe */}
                <TouchableOpacity
                  style={[styles.appBtn, { backgroundColor: '#1E293B' }]}
                  onPress={() => handleOpenUpiApp('PhonePe')}
                  activeOpacity={0.8}
                >
                  <View style={[styles.appIconCircle, { backgroundColor: '#5F259F' }]}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>पे</Text>
                  </View>
                  <Text style={styles.appBtnText}>PhonePe</Text>
                </TouchableOpacity>

                {/* Paytm */}
                <TouchableOpacity
                  style={[styles.appBtn, { backgroundColor: '#1E293B' }]}
                  onPress={() => handleOpenUpiApp('Paytm')}
                  activeOpacity={0.8}
                >
                  <View style={[styles.appIconCircle, { backgroundColor: '#00BAF2' }]}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>Pay</Text>
                  </View>
                  <Text style={styles.appBtnText}>Paytm</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Instructions Guide */}
            <View style={styles.guideBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Feather name="info" size={15} color="#60A5FA" />
                <Text style={styles.guideTitle}>How to Complete Your Payment</Text>
              </View>

              <View style={styles.guideStepRow}>
                <View style={styles.guideNumBadge}><Text style={styles.guideNumText}>1</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.guideStepHead}>Scan & Pay</Text>
                  <Text style={styles.guideStepSub}>Scan the QR code using another phone or device and pay using your preferred UPI app.</Text>
                </View>
              </View>

              <View style={styles.guideStepRow}>
                <View style={styles.guideNumBadge}><Text style={styles.guideNumText}>2</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.guideStepHead}>Pay Using UPI ID</Text>
                  <Text style={styles.guideStepSub}>Copy the Merchant UPI ID shown above and pay directly from any UPI app.</Text>
                </View>
              </View>

              <View style={styles.guideStepRow}>
                <View style={styles.guideNumBadge}><Text style={styles.guideNumText}>3</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.guideStepHead}>Pay Using GPay / PhonePe / Paytm</Text>
                  <Text style={styles.guideStepSub}>Tap any payment app button above to open it directly on your phone.</Text>
                </View>
              </View>
            </View>

            {/* Proof Required Notice */}
            <View style={styles.proofNoticeBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Feather name="alert-triangle" size={16} color="#F59E0B" />
                <Text style={styles.proofNoticeTitle}>Important — Payment Proof Required</Text>
              </View>
              <Text style={styles.proofNoticeSub}>After completing your payment, please ensure the following:</Text>

              <View style={styles.proofChecklist}>
                <View style={styles.proofCheckItem}>
                  <Feather name="check-circle" size={14} color="#10B981" />
                  <Text style={styles.proofCheckText}>Save a screenshot of the successful payment.</Text>
                </View>
                <View style={styles.proofCheckItem}>
                  <Feather name="check-circle" size={14} color="#10B981" />
                  <Text style={styles.proofCheckText}>Keep your UTR / Transaction reference Number.</Text>
                </View>
                <View style={styles.proofCheckItem}>
                  <Feather name="check-circle" size={14} color="#10B981" />
                  <Text style={styles.proofCheckText}>Both are required for payment verification.</Text>
                </View>
                <View style={styles.proofCheckItem}>
                  <Feather name="check-circle" size={14} color="#10B981" />
                  <Text style={styles.proofCheckText}>Your subscription will be activated only after Admin verification.</Text>
                </View>
              </View>
            </View>

            {/* 5-Step Process Bar */}
            <View style={styles.processStepsBar}>
              {[
                '1 Choose Method',
                '2 Pay via UPI',
                '3 Save Screenshot',
                '4 Note UTR',
                '5 Verify',
              ].map((stepText, idx) => (
                <View key={idx} style={styles.processStepChip}>
                  <Text style={styles.processStepText}>{stepText}</Text>
                </View>
              ))}
            </View>

            {/* Continue to Verification Button */}
            <TouchableOpacity
              style={styles.continueButton}
              onPress={() => setCurrentStep(3)}
              activeOpacity={0.85}
            >
              <Text style={styles.continueButtonText}>I Have Paid • Continue</Text>
              <Feather name="arrow-right" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.continueHelperText}>
              Clicking Continue will move you to the payment verification form
            </Text>

            {/* Need Help Footer */}
            <View style={styles.supportFooter}>
              <Text style={styles.supportTitle}>Need help with your payment?</Text>
              <Text style={styles.supportSub}>Support phone: {supportPhone} • Ajalkar InfoTech</Text>
              <View style={styles.supportButtonsRow}>
                <TouchableOpacity
                  style={[styles.supportBtn, { backgroundColor: '#065F46' }]}
                  onPress={handleWhatsAppSupport}
                  activeOpacity={0.8}
                >
                  <FontAwesome5 name="whatsapp" size={16} color="#FFFFFF" />
                  <Text style={styles.supportBtnText}>WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.supportBtn, { backgroundColor: '#1E293B' }]}
                  onPress={handleCallSupport}
                  activeOpacity={0.8}
                >
                  <Feather name="phone-call" size={15} color="#FFFFFF" />
                  <Text style={styles.supportBtnText}>Call</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: SUBMIT PAYMENT VERIFICATION                                       */}
        {/* ========================================================================= */}
        {currentStep === 3 && (
          <View>
            <View style={styles.titleSection}>
              <Text style={styles.mainTitle}>Submit Payment Verification</Text>
              <Text style={styles.mainSubtitle}>
                Confirm your plan details and provide your UTR reference & screenshot for Admin verification.
              </Text>
            </View>

            {/* Locked Order Information Card */}
            <View style={styles.lockedOrderBox}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Feather name="lock" size={14} color="#F59E0B" />
                  <Text style={styles.lockedHeaderTitle}>LOCKED ORDER INFORMATION</Text>
                </View>
                <View style={styles.readOnlyBadge}>
                  <Text style={styles.readOnlyText}>Read Only</Text>
                </View>
              </View>

              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Selected Plan:</Text>
                <Text style={[styles.lockedVal, { flex: 1, textAlign: 'right', fontWeight: '700' }]}>
                  {selectedPlanTitle}
                </Text>
              </View>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Platform:</Text>
                <Text style={styles.lockedVal}>
                  {selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop' : 'Mobile'}
                </Text>
              </View>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Duration:</Text>
                <Text style={styles.lockedVal}>
                  {selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime'}
                </Text>
              </View>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Payment Date:</Text>
                <Text style={styles.lockedVal}>
                  {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <View style={styles.lockedRow}>
                <Text style={styles.lockedLabel}>Payment Method:</Text>
                <View style={styles.qrMethodPill}>
                  <Text style={styles.qrMethodText}>QR</Text>
                </View>
              </View>

              <View style={[styles.lockedRow, { marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#334155' }]}>
                <Text style={[styles.lockedLabel, { fontSize: 14, fontWeight: '700' }]}>Amount:</Text>
                <Text style={styles.lockedAmountVal}>₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/-</Text>
              </View>
            </View>

            {/* Input: Transaction / UTR Number */}
            <View style={styles.formGroup}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
                <Text style={styles.inputLabel}>TRANSACTION / UTR NUMBER</Text>
                <Text style={{ color: '#EF4444', fontWeight: '800' }}>*</Text>
              </View>

              <View style={styles.inputWrap}>
                <Text style={styles.inputPrefix}>#</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="ENTER 12-DIGIT UTR OR TRA"
                  placeholderTextColor="#64748B"
                  value={utrNumber}
                  onChangeText={(val) => setUtrNumber(val.toUpperCase())}
                  autoCapitalize="characters"
                />
                {isValidUtr && (
                  <Feather name="check-circle" size={16} color="#10B981" style={{ marginRight: 12 }} />
                )}
              </View>
              <Text style={styles.inputHelperText}>
                Found in your GPay / PhonePe / Paytm payment receipt under "UPI Ref No" or "UTR".
              </Text>
            </View>

            {/* Input: Payment Screenshot Upload */}
            <View style={styles.formGroup}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.inputLabel}>PAYMENT SCREENSHOT</Text>
                  <Text style={{ color: '#EF4444', fontWeight: '800' }}>*</Text>
                </View>
                <Text style={styles.uploadSubtitle}>Supports Drag & Drop / Click / Paste</Text>
              </View>

              {!screenshotUri ? (
                <TouchableOpacity
                  style={styles.dropzoneBox}
                  onPress={handlePickScreenshot}
                  activeOpacity={0.8}
                >
                  <View style={styles.cloudIconWrap}>
                    <Feather name="upload-cloud" size={28} color="#60A5FA" />
                  </View>
                  <Text style={styles.dropzoneTitle}>
                    Drag & Drop Screenshot here, or <Text style={{ color: '#60A5FA', textDecorationLine: 'underline' }}>Upload Screenshot</Text>
                  </Text>
                  <Text style={styles.dropzoneSub}>
                    Supports PNG, JPG, JPEG, WEBP up to 10MB (or tap to browse)
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.uploadedScreenshotBox}>
                  <Image source={{ uri: screenshotUri }} style={styles.screenshotPreview} resizeMode="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.screenshotFileName} numberOfLines={1}>{screenshotName || 'payment_screenshot.jpg'}</Text>
                    <Text style={styles.screenshotStatusText}>✓ Ready for verification</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.removeScreenshotBtn}
                    onPress={() => {
                      setScreenshotUri(null);
                      setScreenshotName('');
                    }}
                  >
                    <Feather name="trash-2" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Verification Requirements Checklist */}
            <View style={styles.requirementsBox}>
              <View style={styles.requirementsHeader}>
                <Text style={styles.requirementsTitle}>VERIFICATION REQUIREMENTS</Text>
                <View style={[styles.requirementsBadge, completedRequirementsCount === 2 && styles.requirementsBadgeFull]}>
                  <Text style={styles.requirementsBadgeText}>{completedRequirementsCount}/2 COMPLETED</Text>
                </View>
              </View>

              <View style={styles.requirementItem}>
                <Feather
                  name={isValidUtr ? 'check-circle' : 'alert-circle'}
                  size={15}
                  color={isValidUtr ? '#10B981' : '#F59E0B'}
                />
                <Text style={[styles.requirementText, isValidUtr && { color: '#F1F5F9' }]}>
                  Valid Transaction / UTR Number (Min. 6 characters)
                </Text>
              </View>

              <View style={styles.requirementItem}>
                <Feather
                  name={isScreenshotUploaded ? 'check-circle' : 'alert-circle'}
                  size={15}
                  color={isScreenshotUploaded ? '#10B981' : '#F59E0B'}
                />
                <Text style={[styles.requirementText, isScreenshotUploaded && { color: '#F1F5F9' }]}>
                  Payment Screenshot Attached (Slip / Transaction Screen)
                </Text>
              </View>

              <View style={styles.mandatoryNoticeRow}>
                <Feather name="alert-triangle" size={13} color="#F59E0B" style={{ marginTop: 2 }} />
                <Text style={styles.mandatoryNoticeText}>
                  Both UTR number and payment screenshot are mandatory. You cannot proceed until both are attached.
                </Text>
              </View>
            </View>

            {/* Submit Verification Button */}
            <TouchableOpacity
              style={[styles.continueButton, !canSubmitVerification && styles.continueButtonDisabled]}
              onPress={handleSubmitVerification}
              disabled={!canSubmitVerification}
              activeOpacity={0.85}
            >
              <Feather name="send" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.continueButtonText}>Submit Verification</Text>
            </TouchableOpacity>

            <Text style={styles.submitWarningFooter}>
              After submission, your request status will become <Text style={{ fontWeight: '700', color: '#F59E0B' }}>PENDING VERIFICATION</Text>. Admin will verify that your UTR and screenshot match before accepting the request.
            </Text>
          </View>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: SUCCESS / PENDING VERIFICATION STATE                              */}
        {/* ========================================================================= */}
        {currentStep === 4 && (
          <View style={styles.successContainer}>
            <View style={styles.successIconOuter}>
              <View style={styles.successIconInner}>
                <Feather name="check" size={36} color="#FFFFFF" />
              </View>
            </View>

            <View style={styles.pendingStatusBadge}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingStatusText}>PENDING VERIFICATION</Text>
            </View>

            <Text style={styles.successTitle}>Verification Submitted!</Text>
            <Text style={styles.successSubtitle}>
              Your subscription renewal request has been registered under Order Reference <Text style={{ color: '#60A5FA', fontWeight: '700' }}>{orderReference}</Text>.
            </Text>

            <View style={styles.successSummaryCard}>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Selected Plan:</Text>
                <Text style={styles.successVal}>{selectedPlanTitle}</Text>
              </View>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Amount Paid:</Text>
                <Text style={[styles.successVal, { color: '#10B981', fontWeight: '800' }]}>
                  ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </Text>
              </View>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Submitted UTR:</Text>
                <Text style={[styles.successVal, { fontFamily: 'monospace' }]}>{utrNumber}</Text>
              </View>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Projected Validity:</Text>
                <Text style={[styles.successVal, { color: '#38BDF8' }]}>{projectedValidity}</Text>
              </View>
            </View>

            <View style={styles.successNoticeBox}>
              <Feather name="clock" size={16} color="#60A5FA" style={{ marginTop: 2 }} />
              <Text style={styles.successNoticeText}>
                Our administrative billing desk usually verifies payments within 15-30 minutes during business hours. Your POS features remain active in the meantime.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.continueButton, { marginTop: 20 }]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
            >
              <Text style={styles.continueButtonText}>Return to Dashboard</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.successWhatsappBtn}
              onPress={handleWhatsAppSupport}
              activeOpacity={0.8}
            >
              <FontAwesome5 name="whatsapp" size={16} color="#10B981" />
              <Text style={styles.successWhatsappText}>Notify Support on WhatsApp</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090E17',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingBottom: 14,
    backgroundColor: '#0C1322',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backButtonText: {
    color: '#F1F5F9',
    fontSize: 15,
    fontWeight: '600',
  },
  headerRefWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerRefLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  headerRefVal: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    opacity: 0.6,
  },
  stepItemActive: {
    opacity: 1,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  stepCircleActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  stepCircleCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#059669',
  },
  stepCircleText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  stepLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: '#1E293B',
    marginHorizontal: 8,
  },
  stepConnectorActive: {
    backgroundColor: '#2563EB',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#78350F25',
    borderWidth: 1,
    borderColor: '#D9770650',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  promoIcon: {
    fontSize: 14,
  },
  promoText: {
    color: '#FCD34D',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  titleSection: {
    marginBottom: 16,
  },
  mainTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
  },
  mainSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  accountCard: {
    backgroundColor: '#111C30',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  accountCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  shieldIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1E3A8A40',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2563EB50',
  },
  accountCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  accountCardTag: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  proBadge: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  proBadgeText: {
    color: '#93C5FD',
    fontSize: 9,
    fontWeight: '800',
  },
  shopName: {
    color: '#F1F5F9',
    fontSize: 15,
    fontWeight: '700',
  },
  licenseMetricsGrid: {
    flexDirection: 'row',
    backgroundColor: '#0B1322',
    borderRadius: 8,
    padding: 10,
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  licenseMetric: {
    alignItems: 'flex-start',
  },
  metricLabel: {
    color: '#64748B',
    fontSize: 11,
    marginBottom: 2,
  },
  metricVal: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  accountInfoNotice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: '#0F172A',
    padding: 8,
    borderRadius: 6,
  },
  accountInfoNoticeText: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 15,
    flex: 1,
  },
  sectionBlock: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  sectionNumBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionTitle: {
    color: '#F1F5F9',
    fontSize: 15,
    fontWeight: '700',
  },
  sectionSub: {
    color: '#64748B',
    fontSize: 11,
  },
  platformCard: {
    backgroundColor: '#111A2E',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  platformCardActive: {
    borderColor: '#3B82F6',
    backgroundColor: '#14213D',
  },
  platformCardRecommended: {
    borderColor: '#2563EB',
  },
  platformCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 10,
  },
  platformIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  platformName: {
    color: '#F1F5F9',
    fontSize: 14,
    fontWeight: '700',
  },
  tierPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tierPillText: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '800',
  },
  platformDesc: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 16,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: '#3B82F6',
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#3B82F6',
  },
  platformCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  platformSubInfo: {
    color: '#64748B',
    fontSize: 11,
  },
  platformPrice: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },
  planTypeCard: {
    backgroundColor: '#111A2E',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  planTypeCardActive: {
    borderColor: '#3B82F6',
    backgroundColor: '#14213D',
  },
  planTypeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  planTypeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTypeTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
  },
  planTypeSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
  },
  checklistWrap: {
    gap: 6,
    marginBottom: 12,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkText: {
    color: '#CBD5E1',
    fontSize: 12,
    flex: 1,
  },
  planTypeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  footerNote: {
    color: '#64748B',
    fontSize: 11,
  },
  footerNoteGreen: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '600',
  },
  durationCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111A2E',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  durationCardActive: {
    borderColor: '#3B82F6',
    backgroundColor: '#14213D',
  },
  durationCardLeft: {
    flex: 1,
  },
  durationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  durationTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  durationBadge: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationBadgeText: {
    color: '#93C5FD',
    fontSize: 9,
    fontWeight: '800',
  },
  durationSubtitle: {
    color: '#94A3B8',
    fontSize: 11,
  },
  durationCardRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  durationPrice: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111C30',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  accordionTitle: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  accordionSubtext: {
    color: '#94A3B8',
    fontSize: 12,
  },
  comparisonTable: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  compRowHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  compRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    borderBottomWidth: 0.5,
    borderBottomColor: '#1E293B',
  },
  compRowAlt: {
    backgroundColor: '#111D33',
  },
  compColLabel: {
    flex: 2,
    color: '#E2E8F0',
    fontSize: 11,
  },
  compCol: {
    flex: 1,
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#111C30',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
  },
  summaryTile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#0B1322',
    borderRadius: 8,
    padding: 10,
  },
  summaryTileLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  summaryTileVal: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  projectedValidityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
  },
  projectedValidityLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  projectedValidityVal: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
  },
  pricingBreakdown: {
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 12,
    marginBottom: 16,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pricingLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  pricingVal: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  pricingDivider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 8,
  },
  pricingRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingTotalLabel: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  pricingTotalVal: {
    color: '#10B981',
    fontSize: 18,
    fontWeight: '800',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 10,
    shadowColor: '#2563EB',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  continueButtonDisabled: {
    backgroundColor: '#1E293B',
    opacity: 0.6,
    shadowOpacity: 0,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  continueHelperText: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  customCallout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#1E1B4B40',
    borderWidth: 1,
    borderColor: '#4338CA50',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  customIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#312E81',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTitle: {
    color: '#E0E7FF',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  customDesc: {
    color: '#A5B4FC',
    fontSize: 11,
    lineHeight: 15,
  },
  customLink: {
    color: '#C084FC',
    fontSize: 12,
    fontWeight: '700',
  },
  lockedOrderBox: {
    backgroundColor: '#111C30',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  lockedHeaderTitle: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  readOnlyBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  readOnlyText: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '700',
  },
  lockedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  lockedLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  lockedVal: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  lockedAmountVal: {
    color: '#10B981',
    fontSize: 18,
    fontWeight: '800',
  },
  qrMethodPill: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  qrMethodText: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '700',
  },
  qrCard: {
    backgroundColor: '#111C30',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    marginBottom: 14,
  },
  scanPayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#065F4640',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#10B98140',
    marginBottom: 12,
  },
  scanPayText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '700',
  },
  qrImageWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  qrImage: {
    width: 180,
    height: 180,
  },
  downloadQrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  downloadQrText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  qrScanInstruction: {
    color: '#CBD5E1',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 2,
  },
  qrCompatibleNote: {
    color: '#64748B',
    fontSize: 10,
    textAlign: 'center',
  },
  merchantUpiBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#111C30',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  merchantUpiLabel: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  merchantUpiVal: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  copyBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  orPaySection: {
    marginBottom: 16,
  },
  orDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 12,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1E293B',
  },
  orText: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  exactAmountNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#78350F25',
    borderWidth: 1,
    borderColor: '#D9770650',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  exactAmountTitle: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '600',
  },
  exactAmountVal: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: '800',
    marginVertical: 2,
  },
  exactAmountSub: {
    color: '#CBD5E1',
    fontSize: 11,
    lineHeight: 14,
  },
  appButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  appBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  appIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  guideBox: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  guideTitle: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  guideStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  guideNumBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  guideNumText: {
    color: '#60A5FA',
    fontSize: 10,
    fontWeight: '800',
  },
  guideStepHead: {
    color: '#F1F5F9',
    fontSize: 12,
    fontWeight: '600',
  },
  guideStepSub: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 15,
  },
  proofNoticeBox: {
    backgroundColor: '#111C30',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  proofNoticeTitle: {
    color: '#F59E0B',
    fontSize: 13,
    fontWeight: '700',
  },
  proofNoticeSub: {
    color: '#CBD5E1',
    fontSize: 11,
    marginBottom: 8,
  },
  proofChecklist: {
    gap: 6,
  },
  proofCheckItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  proofCheckText: {
    color: '#94A3B8',
    fontSize: 11,
    flex: 1,
  },
  processStepsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    marginBottom: 16,
  },
  processStepChip: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  processStepText: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '700',
  },
  supportFooter: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  supportTitle: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  supportSub: {
    color: '#94A3B8',
    fontSize: 11,
    marginBottom: 12,
  },
  supportButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  supportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
  },
  supportBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111C30',
    borderWidth: 1.5,
    borderColor: '#334155',
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 12,
  },
  inputPrefix: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
  },
  inputHelperText: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 6,
    lineHeight: 15,
  },
  uploadSubtitle: {
    color: '#60A5FA',
    fontSize: 10,
  },
  dropzoneBox: {
    backgroundColor: '#111C30',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#334155',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  dropzoneTitle: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  dropzoneSub: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
  },
  uploadedScreenshotBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#111C30',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  screenshotPreview: {
    width: 48,
    height: 48,
    borderRadius: 6,
  },
  screenshotFileName: {
    color: '#F1F5F9',
    fontSize: 12,
    fontWeight: '700',
  },
  screenshotStatusText: {
    color: '#10B981',
    fontSize: 11,
  },
  removeScreenshotBtn: {
    padding: 8,
  },
  requirementsBox: {
    backgroundColor: '#111C30',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  requirementsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  requirementsTitle: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  requirementsBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  requirementsBadgeFull: {
    backgroundColor: '#065F46',
  },
  requirementsBadgeText: {
    color: '#93C5FD',
    fontSize: 10,
    fontWeight: '800',
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  requirementText: {
    color: '#94A3B8',
    fontSize: 12,
    flex: 1,
  },
  mandatoryNoticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#78350F25',
    padding: 8,
    borderRadius: 6,
    marginTop: 4,
  },
  mandatoryNoticeText: {
    color: '#FDE68A',
    fontSize: 10,
    lineHeight: 14,
    flex: 1,
  },
  submitWarningFooter: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 15,
    marginTop: 12,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  successIconOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#10B98125',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successIconInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D9770630',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 12,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F59E0B',
  },
  pendingStatusText: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  successTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  successSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  successSummaryCard: {
    width: '100%',
    backgroundColor: '#111C30',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  successRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  successLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  successVal: {
    color: '#F1F5F9',
    fontSize: 12,
    fontWeight: '700',
  },
  successNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  successNoticeText: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },
  successWhatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  successWhatsappText: {
    color: '#10B981',
    fontSize: 13,
    fontWeight: '700',
  },
});
