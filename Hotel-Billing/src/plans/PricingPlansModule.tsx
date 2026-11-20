import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Shield,
  Smartphone,
  Monitor,
  Laptop,
  Code,
  Printer,
  Check,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Calendar,
  Lock,
  Download,
  Copy,
  UploadCloud,
  Clock,
  PhoneCall,
  MessageSquare,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Trash2,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { useIndustry } from '../context/IndustryContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { isOwnerUser } from '../routes/OwnerGuard';

export type PlatformOption = 'mobile' | 'desktop' | 'both';
export type PlanTypeOption = 'software' | 'printer';
export type DurationOption = '1year' | '3years' | 'lifetime';

export const PricingPlansModule: React.FC = () => {
  const navigate = useNavigate();
  const { tr } = useCafeLanguage();
  const { selectedIndustry } = useIndustry();
  const { showToast } = useToast();
  const { user, selectedBranchId } = useAuth();

  const effectiveBranchId = selectedBranchId != null ? Number(selectedBranchId) : (user?.branchId != null ? Number(user.branchId) : 1);
  const isOwner = isOwnerUser(user);
  const isMainBranchAdmin = isOwner && (effectiveBranchId === 1 || !user?.branchId);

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

  // Base Prices (Software vs Software + Printer)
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
    return `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=${encodeURIComponent(upiUrl)}`;
  }, [upiUrl]);

  // Handlers
  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(merchantUpi);
      setCopiedUpi(true);
      showToast('success', 'Merchant UPI ID copied to clipboard!');
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      showToast('info', `UPI ID: ${merchantUpi}`);
    }
  };

  const handleDownloadQr = () => {
    const link = document.createElement('a');
    link.href = qrImageUrl;
    link.download = `AjalkarBill-QR-${totalAmount}.png`;
    link.target = '_blank';
    link.click();
    showToast('success', 'QR Code downloading...');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setScreenshotUri(event.target?.result as string);
        setScreenshotName(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenUpiApp = (appName: string) => {
    showToast('info', `Opening ${appName} or scan the QR code above with amount ₹${totalAmount.toLocaleString('en-IN')}`);
    window.open(upiUrl, '_blank');
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(`Hi Ajalkar InfoTech, I need assistance with Order ${orderReference} for ₹${totalAmount}`);
    window.open(`https://wa.me/919625619177?text=${text}`, '_blank');
  };

  const handleCall = () => {
    window.location.href = `tel:${supportPhone}`;
  };

  const isValidUtr = utrNumber.trim().length >= 6;
  const isScreenshotUploaded = !!screenshotUri;
  const canSubmitVerification = isValidUtr && isScreenshotUploaded;
  const completedRequirementsCount = (isValidUtr ? 1 : 0) + (isScreenshotUploaded ? 1 : 0);

  const handleSubmitVerification = () => {
    if (!canSubmitVerification) {
      showToast('error', 'Please provide a valid UTR number and attach payment screenshot.');
      return;
    }
    setCurrentStep(4);
    showToast('success', 'Verification submitted! Your request status is now PENDING VERIFICATION.');
  };

  if (!isMainBranchAdmin) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', backgroundColor: '#FFF8F0' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            padding: '36px 24px',
            border: '1px solid #EEDFCF',
            maxWidth: '460px',
            textAlign: 'center',
            boxShadow: '0 4px 14px rgba(51, 34, 24, 0.05)',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#FAF0E4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              border: '1px solid #EEDFCF',
            }}
          >
            <Lock size={26} color="#C18553" />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#332218', marginBottom: '8px' }}>
            Main Branch Only Access
          </h2>
          <p style={{ color: '#7B6252', fontSize: '0.86rem', lineHeight: 1.5, marginBottom: '24px' }}>
            Subscription plans and renewal options are exclusively available to the Central Main Branch (HQ) Administrator. Sub-branches cannot view or modify subscription plans.
          </p>
          <button
            onClick={() => navigate('/cafe/overview')}
            style={{
              backgroundColor: '#C18553',
              color: '#FFFFFF',
              padding: '12px 28px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(193, 133, 83, 0.3)',
            }}
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FFF8F0', color: '#332218', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Top Header - Deep Espresso & Terracotta */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 24px',
          backgroundColor: '#332218',
          borderBottom: '1px solid #4A3326',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <button
          onClick={() => {
            if (currentStep === 4) {
              navigate('/cafe/overview');
            } else if (currentStep === 3) {
              setCurrentStep(2);
            } else if (currentStep === 2) {
              setCurrentStep(1);
            } else {
              navigate(-1);
            }
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'transparent',
            border: 'none',
            color: '#FFFFFF',
            fontSize: '0.92rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={18} />
          <span>{currentStep === 2 ? 'Change Plan' : currentStep === 3 ? 'Back' : 'Back'}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: '#DEC3AA', fontSize: '0.8rem' }}>Order Reference:</span>
          <span
            style={{
              backgroundColor: '#4A3326',
              border: '1px solid #C18553',
              color: '#FFF8F0',
              padding: '2px 8px',
              borderRadius: '6px',
              fontSize: '0.85rem',
              fontWeight: 800,
              fontFamily: 'monospace',
            }}
          >
            {orderReference}
          </span>
        </div>
      </header>

      {/* Stepper Progress Bar */}
      {currentStep < 4 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '14px 20px',
            backgroundColor: '#FAF0E4',
            borderBottom: '1px solid #EEDFCF',
            gap: '12px',
          }}
        >
          {/* Step 1 */}
          <div
            onClick={() => setCurrentStep(1)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              opacity: currentStep === 1 ? 1 : 0.7,
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: currentStep > 1 ? '#218653' : currentStep === 1 ? '#C18553' : '#FFFFFF',
                color: currentStep >= 1 ? '#FFFFFF' : '#7B6252',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
                border: `1px solid ${currentStep >= 1 ? '#C18553' : '#EEDFCF'}`,
              }}
            >
              {currentStep > 1 ? <Check size={14} /> : '1'}
            </div>
            <span style={{ fontSize: '0.82rem', fontWeight: currentStep === 1 ? 800 : 600, color: currentStep === 1 ? '#332218' : '#7B6252' }}>
              Select Plan
            </span>
          </div>

          <div style={{ width: '40px', height: '2px', backgroundColor: currentStep >= 2 ? '#C18553' : '#EEDFCF' }} />

          {/* Step 2 */}
          <div
            onClick={() => {
              if (currentStep >= 2) setCurrentStep(2);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: currentStep >= 2 ? 'pointer' : 'default',
              opacity: currentStep === 2 ? 1 : 0.7,
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: currentStep > 2 ? '#218653' : currentStep === 2 ? '#C18553' : '#FFFFFF',
                color: currentStep >= 2 ? '#FFFFFF' : '#7B6252',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
                border: `1px solid ${currentStep >= 2 ? '#C18553' : '#EEDFCF'}`,
              }}
            >
              {currentStep > 2 ? <Check size={14} /> : '2'}
            </div>
            <span style={{ fontSize: '0.82rem', fontWeight: currentStep === 2 ? 800 : 600, color: currentStep === 2 ? '#332218' : '#7B6252' }}>
              Pay for Your Plan
            </span>
          </div>

          <div style={{ width: '40px', height: '2px', backgroundColor: currentStep >= 3 ? '#C18553' : '#EEDFCF' }} />

          {/* Step 3 */}
          <div
            onClick={() => {
              if (currentStep >= 3) setCurrentStep(3);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: currentStep >= 3 ? 'pointer' : 'default',
              opacity: currentStep === 3 ? 1 : 0.7,
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: currentStep === 3 ? '#C18553' : '#FFFFFF',
                color: currentStep === 3 ? '#FFFFFF' : '#7B6252',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
                border: `1px solid ${currentStep === 3 ? '#C18553' : '#EEDFCF'}`,
              }}
            >
              3
            </div>
            <span style={{ fontSize: '0.82rem', fontWeight: currentStep === 3 ? 800 : 600, color: currentStep === 3 ? '#332218' : '#7B6252' }}>
              Submit Verification
            </span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main style={{ maxWidth: '760px', margin: '0 auto', padding: '24px 16px 80px' }}>
        {/* ========================================================================= */}
        {/* STEP 1: SELECT PLAN                                                      */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <div>
            {/* Promo Discount Banner */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#FAF0E4',
                border: '1px solid #C18553',
                borderRadius: '8px',
                padding: '8px 14px',
                marginBottom: '16px',
              }}
            >
              <span>⚡</span>
              <span style={{ color: '#8C5B3D', fontSize: '0.82rem', fontWeight: 700 }}>
                50% discount on 3-year plan + camera QR scanner
              </span>
            </div>

            {/* Title Section */}
            <div style={{ marginBottom: '20px' }}>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#332218', marginBottom: '6px' }}>
                Renew Your AjalkarBill Plan
              </h1>
              <p style={{ color: '#7B6252', fontSize: '0.86rem', lineHeight: 1.5 }}>
                Choose your software validity, platform options, and hardware bundle. All existing data, tables, and settings are preserved when you renew.
              </p>
            </div>

            {/* Account & License Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 2px 8px rgba(51, 34, 24, 0.04)',
                marginBottom: '24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: '#FAF0E4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid #EEDFCF',
                  }}
                >
                  <Shield size={20} color="#C18553" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                    <span style={{ color: '#7B6252', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.05em' }}>
                      ACCOUNT & LICENSE
                    </span>
                    <span
                      style={{
                        backgroundColor: '#C18553',
                        color: '#FFFFFF',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                      }}
                    >
                      PRO PLAN
                    </span>
                  </div>
                  <h3 style={{ color: '#332218', fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                    Ajalkar Cafe & Bistro
                  </h3>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  backgroundColor: '#FAF0E4',
                  borderRadius: '8px',
                  padding: '12px',
                  gap: '8px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <div style={{ color: '#7B6252', fontSize: '0.72rem', marginBottom: '2px' }}>Status</div>
                  <div style={{ color: '#218653', fontSize: '0.85rem', fontWeight: 700 }}>Active (Pro)</div>
                </div>
                <div>
                  <div style={{ color: '#7B6252', fontSize: '0.72rem', marginBottom: '2px' }}>Current Plan</div>
                  <div style={{ color: '#332218', fontSize: '0.85rem', fontWeight: 700 }}>AjalkarBill Pro</div>
                </div>
                <div>
                  <div style={{ color: '#7B6252', fontSize: '0.72rem', marginBottom: '2px' }}>Validity</div>
                  <div style={{ color: '#C18553', fontSize: '0.85rem', fontWeight: 700 }}>158 Days Left</div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'flex-start',
                  backgroundColor: '#FDF8F2',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #EEDFCF',
                }}
              >
                <AlertCircle size={14} color="#7B6252" style={{ marginTop: '2px', flexShrink: 0 }} />
                <span style={{ color: '#7B6252', fontSize: '0.75rem', lineHeight: 1.4 }}>
                  Your data and settings are safe. Choosing a plan here adds time to your current expiry date. No downtime, and you won't lose any configuration, bills, or items.
                </span>
              </div>
            </div>

            {/* 1. Choose Your Platform */}
            <div style={{ marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: '#C18553',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                  }}
                >
                  1
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#332218', margin: 0 }}>
                    Choose Your Platform
                  </h3>
                  <p style={{ color: '#7B6252', fontSize: '0.75rem', margin: '2px 0 0' }}>
                    All versions sync across devices with cloud login
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Mobile Only */}
                <div
                  onClick={() => setSelectedPlatform('mobile')}
                  style={{
                    backgroundColor: selectedPlatform === 'mobile' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedPlatform === 'mobile' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                    boxShadow: selectedPlatform === 'mobile' ? '0 2px 10px rgba(193, 133, 83, 0.15)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        backgroundColor: '#FAF0E4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Smartphone size={20} color="#7B6252" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 700 }}>Mobile Only</span>
                        <span style={{ backgroundColor: '#FAF0E4', color: '#8C5B3D', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                          LITE
                        </span>
                      </div>
                      <p style={{ color: '#7B6252', fontSize: '0.78rem', margin: 0, lineHeight: 1.4 }}>
                        Billing on Android phones and tablets. Best for dining spots, food trucks, and small cafes.
                      </p>
                    </div>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedPlatform === 'mobile' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedPlatform === 'mobile' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEDFCF', paddingTop: '8px', fontSize: '0.75rem' }}>
                    <span style={{ color: '#7B6252' }}>Software License</span>
                    <span style={{ color: '#332218', fontWeight: 700 }}>from ₹1,000/yr</span>
                  </div>
                </div>

                {/* Desktop Only */}
                <div
                  onClick={() => setSelectedPlatform('desktop')}
                  style={{
                    backgroundColor: selectedPlatform === 'desktop' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedPlatform === 'desktop' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                    boxShadow: selectedPlatform === 'desktop' ? '0 2px 10px rgba(193, 133, 83, 0.15)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        backgroundColor: '#FAF0E4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Monitor size={20} color="#7B6252" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 700 }}>Desktop Only</span>
                        <span style={{ backgroundColor: '#FAF0E4', color: '#8C5B3D', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                          STANDARD
                        </span>
                      </div>
                      <p style={{ color: '#7B6252', fontSize: '0.78rem', margin: 0, lineHeight: 1.4 }}>
                        Full desktop billing on Windows PC. Best for busy billing counters with thermal printers and barcode scanners.
                      </p>
                    </div>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedPlatform === 'desktop' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedPlatform === 'desktop' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEDFCF', paddingTop: '8px', fontSize: '0.75rem' }}>
                    <span style={{ color: '#7B6252' }}>Software License</span>
                    <span style={{ color: '#332218', fontWeight: 700 }}>from ₹1,500/yr</span>
                  </div>
                </div>

                {/* Mobile + Desktop (Recommended) */}
                <div
                  onClick={() => setSelectedPlatform('both')}
                  style={{
                    backgroundColor: selectedPlatform === 'both' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedPlatform === 'both' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                    boxShadow: selectedPlatform === 'both' ? '0 4px 14px rgba(193, 133, 83, 0.2)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        backgroundColor: '#FAF0E4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Laptop size={20} color="#C18553" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 700 }}>Mobile + Desktop</span>
                        <span style={{ backgroundColor: '#C18553', color: '#FFFFFF', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                          RECOMMENDED
                        </span>
                      </div>
                      <p style={{ color: '#7B6252', fontSize: '0.78rem', margin: 0, lineHeight: 1.4 }}>
                        Total solution: Run cashier counters on desktop while waitstaff take orders on mobile. Cloud-synced in real-time.
                      </p>
                    </div>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedPlatform === 'both' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedPlatform === 'both' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEDFCF', paddingTop: '8px', fontSize: '0.75rem' }}>
                    <span style={{ color: '#7B6252' }}>Software License</span>
                    <span style={{ color: '#C18553', fontWeight: 700 }}>from ₹2,000/yr</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Choose Plan Type */}
            <div style={{ marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: '#C18553',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                  }}
                >
                  2
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#332218', margin: 0 }}>
                    Choose Plan Type
                  </h3>
                  <p style={{ color: '#7B6252', fontSize: '0.75rem', margin: '2px 0 0' }}>
                    Optionally add hardware with free shipping
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Software Only */}
                <div
                  onClick={() => setSelectedPlanType('software')}
                  style={{
                    backgroundColor: selectedPlanType === 'software' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedPlanType === 'software' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        backgroundColor: selectedPlanType === 'software' ? '#C18553' : '#FAF0E4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Code size={18} color={selectedPlanType === 'software' ? '#FFFFFF' : '#7B6252'} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 700 }}>Software Only</div>
                      <div style={{ color: '#7B6252', fontSize: '0.75rem' }}>License key sent via email & WhatsApp</div>
                    </div>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedPlanType === 'software' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedPlanType === 'software' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#553E31' }}>
                      <Check size={14} color="#218653" /> Full AjalkarBill access for all chosen platforms
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#553E31' }}>
                      <Check size={14} color="#218653" /> All updates and new features during subscription period
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#553E31' }}>
                      <Check size={14} color="#218653" /> Unlimited cloud sync and backup
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEDFCF', paddingTop: '8px', fontSize: '0.75rem' }}>
                    <span style={{ color: '#7B6252' }}>Hardware: Not included</span>
                    <span style={{ color: '#218653', fontWeight: 700 }}>Free WhatsApp / Call Support</span>
                  </div>
                </div>

                {/* Software + Printer */}
                <div
                  onClick={() => setSelectedPlanType('printer')}
                  style={{
                    backgroundColor: selectedPlanType === 'printer' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedPlanType === 'printer' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        backgroundColor: selectedPlanType === 'printer' ? '#C18553' : '#FAF0E4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Printer size={18} color={selectedPlanType === 'printer' ? '#FFFFFF' : '#7B6252'} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 700 }}>Software + Printer</span>
                        <span style={{ backgroundColor: '#EDF5EE', color: '#218653', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                          RECOMMENDED BUNDLE
                        </span>
                      </div>
                      <div style={{ color: '#7B6252', fontSize: '0.75rem' }}>Includes 2-inch Bluetooth / USB Thermal Printer</div>
                    </div>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedPlanType === 'printer' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedPlanType === 'printer' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#553E31' }}>
                      <Check size={14} color="#218653" /> Full AjalkarBill software license for all platforms
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#553E31' }}>
                      <Check size={14} color="#218653" /> High-speed 58mm / 80mm Bluetooth Thermal Printer
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#553E31' }}>
                      <Check size={14} color="#218653" /> 3 thermal paper rolls + power adapter included
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEDFCF', paddingTop: '8px', fontSize: '0.75rem' }}>
                    <span style={{ color: '#C18553' }}>Hardware: Printer Included</span>
                    <span style={{ color: '#218653', fontWeight: 700 }}>Free Home Delivery (India)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Choose Subscription Duration */}
            <div style={{ marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: '#C18553',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                  }}
                >
                  3
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#332218', margin: 0 }}>
                    Choose Subscription Duration
                  </h3>
                  <p style={{ color: '#7B6252', fontSize: '0.75rem', margin: '2px 0 0' }}>
                    All plans include 24/7 support
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* 1 Year */}
                <div
                  onClick={() => setSelectedDuration('1year')}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: selectedDuration === '1year' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedDuration === '1year' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                      <span style={{ color: '#332218', fontSize: '0.95rem', fontWeight: 700 }}>1 Year</span>
                      <span style={{ backgroundColor: '#FAF0E4', color: '#8C5B3D', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                        POPULAR
                      </span>
                    </div>
                    <div style={{ color: '#7B6252', fontSize: '0.75rem' }}>Standard annual subscription</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ color: '#332218', fontSize: '1rem', fontWeight: 800 }}>
                      ₹{basePrices['1year'][selectedPlanType].toLocaleString('en-IN')}/-
                    </span>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedDuration === '1year' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedDuration === '1year' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>
                </div>

                {/* 3 Years */}
                <div
                  onClick={() => setSelectedDuration('3years')}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: selectedDuration === '3years' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedDuration === '3years' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                      <span style={{ color: '#332218', fontSize: '0.95rem', fontWeight: 700 }}>3 Years</span>
                      <span style={{ backgroundColor: '#EDF5EE', color: '#218653', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                        BEST VALUE
                      </span>
                    </div>
                    <div style={{ color: '#218653', fontSize: '0.75rem', fontWeight: 700 }}>Save ₹2,000/- vs 1 year renewal</div>
                    <div style={{ color: '#7B6252', fontSize: '0.72rem', marginTop: '2px' }}>Includes 1 Free Thermal Paper Roll Box</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ color: '#218653', fontSize: '1.05rem', fontWeight: 800 }}>
                      ₹{basePrices['3years'][selectedPlanType].toLocaleString('en-IN')}/-
                    </span>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedDuration === '3years' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedDuration === '3years' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>
                </div>

                {/* Lifetime */}
                <div
                  onClick={() => setSelectedDuration('lifetime')}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: selectedDuration === 'lifetime' ? '#FFF5EB' : '#FFFFFF',
                    border: `1.5px solid ${selectedDuration === 'lifetime' ? '#C18553' : '#EEDFCF'}`,
                    borderRadius: '12px',
                    padding: '14px',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                      <span style={{ color: '#332218', fontSize: '0.95rem', fontWeight: 700 }}>Lifetime</span>
                      <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                        ONE-TIME
                      </span>
                    </div>
                    <div style={{ color: '#7B6252', fontSize: '0.75rem' }}>Lifetime License • No Renewals</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ color: '#C18553', fontSize: '1rem', fontWeight: 800 }}>
                      ₹{basePrices['lifetime'][selectedPlanType].toLocaleString('en-IN')}/-
                    </span>
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1.5px solid ${selectedDuration === 'lifetime' ? '#C18553' : '#C5B4A5'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selectedDuration === 'lifetime' && (
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C18553' }} />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature Comparison Accordion */}
            <div
              onClick={() => setShowComparison(!showComparison)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: '12px 16px',
                border: '1px solid #EEDFCF',
                cursor: 'pointer',
                marginBottom: '16px',
                boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Layers size={18} color="#C18553" />
                <span style={{ color: '#332218', fontSize: '0.86rem', fontWeight: 700 }}>Compare All Platform Features</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#7B6252', fontSize: '0.78rem' }}>
                <span>{showComparison ? 'Hide' : 'View Comparison'}</span>
                {showComparison ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {showComparison && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  padding: '12px',
                  border: '1px solid #EEDFCF',
                  marginBottom: '20px',
                  overflowX: 'auto',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #EEDFCF' }}>
                      <th style={{ textAlign: 'left', padding: '8px', color: '#332218' }}>Feature</th>
                      <th style={{ textAlign: 'center', padding: '8px', color: '#7B6252' }}>Mobile</th>
                      <th style={{ textAlign: 'center', padding: '8px', color: '#7B6252' }}>Desktop</th>
                      <th style={{ textAlign: 'center', padding: '8px', color: '#C18553', fontWeight: 800 }}>Both</th>
                    </tr>
                  </thead>
                  <tbody>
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
                      <tr key={idx} style={{ backgroundColor: idx % 2 === 1 ? '#FAF0E4' : 'transparent', borderBottom: '1px solid #F6EDE2' }}>
                        <td style={{ padding: '8px', color: '#332218' }}>{feat}</td>
                        <td style={{ textAlign: 'center', padding: '8px', color: '#7B6252' }}>{m}</td>
                        <td style={{ textAlign: 'center', padding: '8px', color: '#7B6252' }}>{d}</td>
                        <td style={{ textAlign: 'center', padding: '8px', color: '#C18553', fontWeight: 700 }}>{b}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* 4. Selected Plan Summary */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 2px 8px rgba(51, 34, 24, 0.04)',
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: '#C18553',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                  }}
                >
                  4
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#332218', margin: 0 }}>
                  Selected Plan Summary
                </h3>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '10px',
                  marginBottom: '14px',
                }}
              >
                <div style={{ backgroundColor: '#FAF0E4', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ color: '#7B6252', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Platform</div>
                  <div style={{ color: '#332218', fontSize: '0.85rem', fontWeight: 700, marginTop: '2px' }}>
                    {selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop Only' : 'Mobile Only'}
                  </div>
                </div>
                <div style={{ backgroundColor: '#FAF0E4', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ color: '#7B6252', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Plan Type</div>
                  <div style={{ color: '#332218', fontSize: '0.85rem', fontWeight: 700, marginTop: '2px' }}>
                    {selectedPlanType === 'printer' ? 'Software + Printer' : 'Software Only'}
                  </div>
                </div>
                <div style={{ backgroundColor: '#FAF0E4', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ color: '#7B6252', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Duration</div>
                  <div style={{ color: '#332218', fontSize: '0.85rem', fontWeight: 700, marginTop: '2px' }}>
                    {selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime'}
                  </div>
                </div>
                <div style={{ backgroundColor: '#FAF0E4', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ color: '#7B6252', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Hardware</div>
                  <div style={{ color: '#332218', fontSize: '0.85rem', fontWeight: 700, marginTop: '2px' }}>
                    {selectedPlanType === 'printer' ? 'Thermal Printer' : 'None'}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#FDF8F2',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #EEDFCF',
                  marginBottom: '14px',
                }}
              >
                <Calendar size={15} color="#C18553" />
                <span style={{ color: '#7B6252', fontSize: '0.78rem' }}>Projected Validity:</span>
                <span style={{ color: '#C18553', fontSize: '0.82rem', fontWeight: 800 }}>{projectedValidity}</span>
              </div>

              <div style={{ borderTop: '1px solid #EEDFCF', paddingTop: '12px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#7B6252', marginBottom: '6px' }}>
                  <span>Base Subscription</span>
                  <span style={{ color: '#332218', fontWeight: 600 }}>₹{basePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#7B6252', marginBottom: '8px' }}>
                  <span>+ 18% GST</span>
                  <span style={{ color: '#332218', fontWeight: 600 }}>₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div style={{ height: '1px', backgroundColor: '#EEDFCF', margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.04em' }}>TOTAL AMOUNT</span>
                  <span style={{ color: '#C18553', fontSize: '1.35rem', fontWeight: 800 }}>
                    ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setCurrentStep(2)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#C18553',
                  color: '#FFFFFF',
                  padding: '14px',
                  borderRadius: '10px',
                  border: 'none',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(193, 133, 83, 0.3)',
                }}
              >
                <span>Continue to Payment</span>
                <ArrowRight size={18} />
              </button>
            </div>

            {/* Customised Software Callout */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                backgroundColor: '#FAF0E4',
                border: '1px solid #EEDFCF',
                borderRadius: '12px',
                padding: '14px',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  border: '1px solid #EEDFCF',
                }}
              >
                <Sparkles size={18} color="#C18553" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: '#332218', fontSize: '0.88rem', fontWeight: 700, marginBottom: '2px' }}>
                  Need Customised Software?
                </div>
                <div style={{ color: '#7B6252', fontSize: '0.78rem', lineHeight: 1.4 }}>
                  We build custom features, integrations, and reports tailored to your food business.
                </div>
                <div
                  onClick={handleWhatsApp}
                  style={{ color: '#C18553', fontSize: '0.82rem', fontWeight: 700, marginTop: '6px', cursor: 'pointer' }}
                >
                  Contact Personalized Guide →
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: PAY FOR YOUR PLAN                                                */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#332218', marginBottom: '6px' }}>
                Pay for Your Plan
              </h1>
              <p style={{ color: '#7B6252', fontSize: '0.86rem' }}>
                Complete payment using UPI QR or tap to open your preferred payment app
              </p>
            </div>

            {/* Locked Plan Details Header */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 2px 8px rgba(51, 34, 24, 0.04)',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Selected Plan:</span>
                <span style={{ color: '#332218', fontWeight: 700 }}>{selectedPlanTitle}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Platform:</span>
                <span style={{ color: '#332218' }}>
                  {selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop' : 'Mobile'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Duration:</span>
                <span style={{ color: '#332218' }}>
                  {selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime'}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '8px',
                  paddingTop: '10px',
                  borderTop: '1px solid #EEDFCF',
                }}
              >
                <span style={{ color: '#7B6252', fontSize: '0.85rem' }}>Amount (incl. 18% GST):</span>
                <span style={{ color: '#C18553', fontSize: '1.35rem', fontWeight: 800 }}>
                  ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/-
                </span>
              </div>
            </div>

            {/* QR Code Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                padding: '20px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 2px 8px rgba(51, 34, 24, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#EDF5EE',
                  border: '1px solid rgba(33, 134, 83, 0.3)',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  color: '#218653',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  marginBottom: '14px',
                }}
              >
                <span>📷 Scan & Pay</span>
              </div>

              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  padding: '12px',
                  borderRadius: '12px',
                  marginBottom: '14px',
                  border: '1px solid #EEDFCF',
                  boxShadow: '0 4px 12px rgba(51, 34, 24, 0.08)',
                }}
              >
                <img
                  src={qrImageUrl}
                  alt="UPI Payment QR Code"
                  style={{ width: '200px', height: '200px', display: 'block' }}
                />
              </div>

              <button
                onClick={handleDownloadQr}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#332218',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginBottom: '12px',
                }}
              >
                <Download size={15} />
                <span>Download QR Code</span>
              </button>

              <div style={{ color: '#332218', fontSize: '0.82rem', textAlign: 'center', marginBottom: '4px', fontWeight: 600 }}>
                Scan this QR code using another phone or device.
              </div>
              <div style={{ color: '#7B6252', fontSize: '0.72rem', textAlign: 'center' }}>
                Compatible with Google Pay, PhonePe, Paytm, BHIM, or any UPI app.
              </div>
            </div>

            {/* Merchant UPI ID Box */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: '14px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                marginBottom: '16px',
              }}
            >
              <div>
                <div style={{ color: '#7B6252', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.05em' }}>
                  MERCHANT UPI ID
                </div>
                <div style={{ color: '#332218', fontSize: '0.92rem', fontWeight: 700, fontFamily: 'monospace' }}>
                  {merchantUpi}
                </div>
              </div>
              <button
                onClick={handleCopyUpi}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: copiedUpi ? '#218653' : '#C18553',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
              >
                {copiedUpi ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* OR PAY USING SECTION */}
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '14px 0' }}>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#EEDFCF' }} />
                <span style={{ color: '#7B6252', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em' }}>
                  OR PAY USING
                </span>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#EEDFCF' }} />
              </div>

              {/* Exact Amount Notice */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  backgroundColor: '#FAF0E4',
                  border: '1px solid #EEDFCF',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  marginBottom: '14px',
                }}
              >
                <AlertCircle size={18} color="#8C5B3D" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <div style={{ color: '#8C5B3D', fontSize: '0.82rem', fontWeight: 700 }}>
                    Enter this exact amount in payment app:
                  </div>
                  <div style={{ color: '#C18553', fontSize: '1.15rem', fontWeight: 800, margin: '2px 0' }}>
                    ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                  <div style={{ color: '#7B6252', fontSize: '0.75rem' }}>
                    UPI ID and purpose name will be autofilled. You must verify the amount accurately.
                  </div>
                </div>
              </div>

              {/* App Buttons Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <button
                  onClick={() => handleOpenUpiApp('Google Pay')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    backgroundColor: '#FFFFFF',
                    color: '#332218',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #EEDFCF',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                  }}
                >
                  <span style={{ background: '#FFFFFF', color: '#4285F4', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', border: '1px solid #EEDFCF' }}>
                    G
                  </span>
                  <span>GPay</span>
                </button>

                <button
                  onClick={() => handleOpenUpiApp('PhonePe')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    backgroundColor: '#FFFFFF',
                    color: '#332218',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #EEDFCF',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                  }}
                >
                  <span style={{ background: '#5F259F', color: '#FFFFFF', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>
                    पे
                  </span>
                  <span>PhonePe</span>
                </button>

                <button
                  onClick={() => handleOpenUpiApp('Paytm')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    backgroundColor: '#FFFFFF',
                    color: '#332218',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #EEDFCF',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                  }}
                >
                  <span style={{ background: '#00BAF2', color: '#FFFFFF', borderRadius: '4px', padding: '1px 3px', fontSize: '10px' }}>
                    Pay
                  </span>
                  <span>Paytm</span>
                </button>
              </div>
            </div>

            {/* How to Complete Payment Instructions */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Clock size={16} color="#C18553" />
                <span style={{ color: '#332218', fontSize: '0.88rem', fontWeight: 700 }}>How to Complete Your Payment</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#FAF0E4', color: '#C18553', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800, marginTop: '2px' }}>
                    1
                  </div>
                  <div>
                    <div style={{ color: '#332218', fontSize: '0.82rem', fontWeight: 600 }}>Scan & Pay</div>
                    <div style={{ color: '#7B6252', fontSize: '0.75rem', lineHeight: 1.4 }}>
                      Scan the QR code using another phone or device and pay using your preferred UPI app.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#FAF0E4', color: '#C18553', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800, marginTop: '2px' }}>
                    2
                  </div>
                  <div>
                    <div style={{ color: '#332218', fontSize: '0.82rem', fontWeight: 600 }}>Pay Using UPI ID</div>
                    <div style={{ color: '#7B6252', fontSize: '0.75rem', lineHeight: 1.4 }}>
                      Copy the Merchant UPI ID shown above and pay directly from any UPI app.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#FAF0E4', color: '#C18553', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800, marginTop: '2px' }}>
                    3
                  </div>
                  <div>
                    <div style={{ color: '#332218', fontSize: '0.82rem', fontWeight: 600 }}>Pay Using GPay / PhonePe / Paytm</div>
                    <div style={{ color: '#7B6252', fontSize: '0.75rem', lineHeight: 1.4 }}>
                      Tap any payment app button above to open it directly on your phone.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Proof Required Notice */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#C18553', fontSize: '0.88rem', fontWeight: 700, marginBottom: '6px' }}>
                <AlertTriangle size={16} />
                <span>Important — Payment Proof Required</span>
              </div>
              <div style={{ color: '#7B6252', fontSize: '0.78rem', marginBottom: '10px' }}>
                After completing your payment, please ensure the following:
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem', color: '#553E31' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={14} color="#218653" /> Save a screenshot of the successful payment.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={14} color="#218653" /> Keep your UTR / Transaction reference Number.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={14} color="#218653" /> Both are required for payment verification.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={14} color="#218653" /> Your subscription will be activated only after Admin verification.
                </div>
              </div>
            </div>

            {/* 5 Process Steps */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
              {['1 Choose Method', '2 Pay via UPI', '3 Save Screenshot', '4 Note UTR', '5 Verify'].map((st, i) => (
                <span
                  key={i}
                  style={{
                    backgroundColor: '#FAF0E4',
                    color: '#7B6252',
                    padding: '4px 10px',
                    borderRadius: '4px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    border: '1px solid #EEDFCF',
                  }}
                >
                  {st}
                </span>
              ))}
            </div>

            {/* Continue to Verification Button */}
            <button
              onClick={() => setCurrentStep(3)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: '#C18553',
                color: '#FFFFFF',
                padding: '14px',
                borderRadius: '10px',
                border: 'none',
                fontSize: '0.95rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(193, 133, 83, 0.3)',
              }}
            >
              <span>I Have Paid • Continue</span>
              <ArrowRight size={18} />
            </button>
            <div style={{ color: '#7B6252', fontSize: '0.75rem', textAlign: 'center', marginTop: '8px', marginBottom: '20px' }}>
              Clicking Continue will move you to the payment verification form
            </div>

            {/* Need Help Footer */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: '16px',
                textAlign: 'center',
                border: '1px solid #EEDFCF',
                boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
              }}
            >
              <div style={{ color: '#332218', fontSize: '0.88rem', fontWeight: 700, marginBottom: '2px' }}>
                Need help with your payment?
              </div>
              <div style={{ color: '#7B6252', fontSize: '0.78rem', marginBottom: '14px' }}>
                Support phone: {supportPhone} • Ajalkar InfoTech
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  onClick={handleWhatsApp}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    backgroundColor: '#218653',
                    color: '#FFFFFF',
                    padding: '10px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <MessageSquare size={16} />
                  <span>WhatsApp</span>
                </button>
                <button
                  onClick={handleCall}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    backgroundColor: '#C18553',
                    color: '#FFFFFF',
                    padding: '10px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <PhoneCall size={16} />
                  <span>Call</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: SUBMIT PAYMENT VERIFICATION                                       */}
        {/* ========================================================================= */}
        {currentStep === 3 && (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#332218', marginBottom: '6px' }}>
                Submit Payment Verification
              </h1>
              <p style={{ color: '#7B6252', fontSize: '0.86rem' }}>
                Confirm your plan details and provide your UTR reference & screenshot for Admin verification.
              </p>
            </div>

            {/* Locked Order Information Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 2px 8px rgba(51, 34, 24, 0.04)',
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Lock size={14} color="#C18553" />
                  <span style={{ color: '#332218', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.05em' }}>
                    LOCKED ORDER INFORMATION
                  </span>
                </div>
                <span style={{ backgroundColor: '#FAF0E4', color: '#7B6252', fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px' }}>
                  Read Only
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Selected Plan:</span>
                <span style={{ color: '#332218', fontWeight: 700 }}>{selectedPlanTitle}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Platform:</span>
                <span style={{ color: '#332218' }}>
                  {selectedPlatform === 'both' ? 'Mobile + Desktop' : selectedPlatform === 'desktop' ? 'Desktop' : 'Mobile'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Duration:</span>
                <span style={{ color: '#332218' }}>
                  {selectedDuration === '1year' ? '1 Year' : selectedDuration === '3years' ? '3 Years' : 'Lifetime'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Payment Date:</span>
                <span style={{ color: '#332218' }}>
                  {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Payment Method:</span>
                <span style={{ backgroundColor: '#FAF0E4', color: '#8C5B3D', border: '1px solid #EEDFCF', padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                  QR
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '10px',
                  paddingTop: '10px',
                  borderTop: '1px solid #EEDFCF',
                }}
              >
                <span style={{ color: '#7B6252', fontSize: '0.88rem', fontWeight: 700 }}>Amount:</span>
                <span style={{ color: '#C18553', fontSize: '1.35rem', fontWeight: 800 }}>
                  ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/-
                </span>
              </div>
            </div>

            {/* Field: Transaction / UTR Number */}
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                <label style={{ color: '#332218', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                  TRANSACTION / UTR NUMBER
                </label>
                <span style={{ color: '#C74646', fontWeight: 800 }}>*</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #EEDFCF',
                  borderRadius: '10px',
                  height: '46px',
                  padding: '0 14px',
                }}
              >
                <span style={{ color: '#9E8575', fontSize: '1rem', fontWeight: 700, marginRight: '8px' }}>#</span>
                <input
                  type="text"
                  placeholder="ENTER 12-DIGIT UTR OR TRA"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    color: '#332218',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    outline: 'none',
                  }}
                />
                {isValidUtr && <CheckCircle size={18} color="#218653" />}
              </div>
              <div style={{ color: '#7B6252', fontSize: '0.72rem', marginTop: '6px' }}>
                Found in your GPay / PhonePe / Paytm payment receipt under "UPI Ref No" or "UTR".
              </div>
            </div>

            {/* Field: Payment Screenshot */}
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <label style={{ color: '#332218', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                    PAYMENT SCREENSHOT
                  </label>
                  <span style={{ color: '#C74646', fontWeight: 800 }}>*</span>
                </div>
                <span style={{ color: '#C18553', fontSize: '0.72rem', fontWeight: 600 }}>Supports Drag & Drop / Click / Paste</span>
              </div>

              {!screenshotUri ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('screenshot-upload-input')?.click()}
                  style={{
                    backgroundColor: '#FAF0E4',
                    border: '1.5px dashed #C18553',
                    borderRadius: '12px',
                    padding: '28px 16px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'border-color 0.2s',
                  }}
                >
                  <input
                    id="screenshot-upload-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px',
                      border: '1px solid #EEDFCF',
                    }}
                  >
                    <UploadCloud size={24} color="#C18553" />
                  </div>
                  <div style={{ color: '#332218', fontSize: '0.88rem', fontWeight: 600, marginBottom: '4px' }}>
                    Drag & Drop Screenshot here, or <span style={{ color: '#C18553', textDecoration: 'underline' }}>Upload Screenshot</span>
                  </div>
                  <div style={{ color: '#7B6252', fontSize: '0.75rem' }}>
                    Supports PNG, JPG, JPEG, WEBP up to 10MB (or press Ctrl+V to paste)
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    padding: '12px',
                    border: '1.5px solid #C18553',
                  }}
                >
                  <img
                    src={screenshotUri}
                    alt="Payment Screenshot Preview"
                    style={{ width: '48px', height: '48px', borderRadius: '6px', objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: '#332218', fontSize: '0.82rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {screenshotName || 'payment_screenshot.jpg'}
                    </div>
                    <div style={{ color: '#218653', fontSize: '0.75rem', fontWeight: 600 }}>✓ Attached & ready for verification</div>
                  </div>
                  <button
                    onClick={() => {
                      setScreenshotUri(null);
                      setScreenshotName('');
                    }}
                    style={{ background: 'transparent', border: 'none', color: '#C74646', cursor: 'pointer', padding: '6px' }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )}
            </div>

            {/* Verification Requirements Checklist */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 1px 3px rgba(51, 34, 24, 0.04)',
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ color: '#332218', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                  VERIFICATION REQUIREMENTS
                </span>
                <span
                  style={{
                    backgroundColor: completedRequirementsCount === 2 ? '#EDF5EE' : '#FAF0E4',
                    color: completedRequirementsCount === 2 ? '#218653' : '#C18553',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                  }}
                >
                  {completedRequirementsCount}/2 COMPLETED
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px', fontSize: '0.78rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isValidUtr ? <CheckCircle size={15} color="#218653" /> : <AlertCircle size={15} color="#8C5B3D" />}
                  <span style={{ color: isValidUtr ? '#332218' : '#7B6252', fontWeight: isValidUtr ? 600 : 400 }}>
                    Valid Transaction / UTR Number (Min. 6 characters)
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isScreenshotUploaded ? <CheckCircle size={15} color="#218653" /> : <AlertCircle size={15} color="#8C5B3D" />}
                  <span style={{ color: isScreenshotUploaded ? '#332218' : '#7B6252', fontWeight: isScreenshotUploaded ? 600 : 400 }}>
                    Payment Screenshot Attached (Slip / Transaction Screen)
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '6px',
                  backgroundColor: '#FAF0E4',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  color: '#8C5B3D',
                  lineHeight: 1.4,
                  border: '1px solid #EEDFCF',
                }}
              >
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>Both UTR number and payment screenshot are mandatory. You cannot proceed until both are attached.</span>
              </div>
            </div>

            {/* Submit Verification Button */}
            <button
              onClick={handleSubmitVerification}
              disabled={!canSubmitVerification}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: canSubmitVerification ? '#C18553' : '#C5B4A5',
                color: '#FFFFFF',
                padding: '14px',
                borderRadius: '10px',
                border: 'none',
                fontSize: '0.95rem',
                fontWeight: 700,
                cursor: canSubmitVerification ? 'pointer' : 'not-allowed',
                boxShadow: canSubmitVerification ? '0 4px 14px rgba(193, 133, 83, 0.3)' : 'none',
                opacity: canSubmitVerification ? 1 : 0.7,
              }}
            >
              <span>Submit Verification</span>
            </button>
            <div style={{ color: '#7B6252', fontSize: '0.75rem', textAlign: 'center', lineHeight: 1.4, marginTop: '10px' }}>
              After submission, your request status will become <strong style={{ color: '#8C5B3D' }}>PENDING VERIFICATION</strong>. Admin will verify that your UTR and screenshot match before accepting the request.
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 4: SUCCESS / PENDING VERIFICATION STATE                              */}
        {/* ========================================================================= */}
        {currentStep === 4 && (
          <div style={{ textAlign: 'center', padding: '30px 10px' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#EDF5EE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  backgroundColor: '#218653',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Check size={28} />
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#FAF0E4',
                border: '1px solid #C18553',
                padding: '4px 14px',
                borderRadius: '20px',
                color: '#8C5B3D',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                marginBottom: '14px',
              }}
            >
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#C18553' }} />
              <span>PENDING VERIFICATION</span>
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#332218', marginBottom: '8px' }}>
              Verification Submitted Successfully!
            </h2>
            <p style={{ color: '#7B6252', fontSize: '0.86rem', maxWidth: '480px', margin: '0 auto 20px', lineHeight: 1.5 }}>
              Your subscription renewal request has been registered under Order Reference <strong style={{ color: '#C18553' }}>{orderReference}</strong>.
            </p>

            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #EEDFCF',
                boxShadow: '0 2px 8px rgba(51, 34, 24, 0.04)',
                maxWidth: '460px',
                margin: '0 auto 20px',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Selected Plan:</span>
                <span style={{ color: '#332218', fontWeight: 700 }}>{selectedPlanTitle}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Amount Paid:</span>
                <span style={{ color: '#218653', fontWeight: 800 }}>₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Submitted UTR:</span>
                <span style={{ color: '#332218', fontFamily: 'monospace', fontWeight: 700 }}>{utrNumber}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.82rem' }}>
                <span style={{ color: '#7B6252' }}>Projected Validity:</span>
                <span style={{ color: '#C18553', fontWeight: 700 }}>{projectedValidity}</span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                backgroundColor: '#FAF0E4',
                borderRadius: '8px',
                padding: '12px',
                border: '1px solid #EEDFCF',
                maxWidth: '460px',
                margin: '0 auto 24px',
                textAlign: 'left',
                fontSize: '0.78rem',
                color: '#7B6252',
                lineHeight: 1.4,
              }}
            >
              <Clock size={16} color="#C18553" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                Our billing administration team usually verifies payments within 15-30 minutes during business hours. Your POS features remain active in the meantime.
              </span>
            </div>

            <button
              onClick={() => navigate('/cafe/overview')}
              style={{
                backgroundColor: '#C18553',
                color: '#FFFFFF',
                padding: '12px 28px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.92rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(193, 133, 83, 0.3)',
                marginRight: '10px',
              }}
            >
              Return to Dashboard
            </button>

            <button
              onClick={handleWhatsApp}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#218653',
                padding: '12px 20px',
                borderRadius: '8px',
                border: '1px solid #EEDFCF',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                marginTop: '10px',
              }}
            >
              Notify Support on WhatsApp
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
