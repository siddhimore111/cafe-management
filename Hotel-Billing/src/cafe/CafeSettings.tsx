import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { cafeService, DEFAULT_CAFE_SETTINGS } from '../services/cafeService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeSettingsConfig, CafeTable } from '../types';
import { cafeSettingsI18n, CafeLanguage, localizedCafeDefaults } from './cafeSettingsI18n';
import { useCafeLanguage, setStoredCafeLanguage } from './useCafeLanguage';
import { useToast } from '../context/ToastContext';
import { useTenant } from '../hooks/useTenant';
import { useAuth } from '../context/AuthContext';
import { isOwnerUser, isSingleUserUser, isBranchUser } from '../routes/OwnerGuard';
import './CafeSettings.css';

// Modular Settings Subcomponents
import { SettingsTab, getCategorizedTabItems } from './settings/constants';
import { BusinessTab } from './settings/BusinessTab'; 
import { TaxTab } from './settings/TaxTab';
import { PaymentsTab } from './settings/PaymentsTab';
import { ReceiptTab } from './settings/ReceiptTab';
import { PrinterTab } from './settings/PrinterTab';
import { TablesTab } from './settings/TablesTab';
import { LanguageTab } from './settings/LanguageTab';
import { SecurityTab } from './settings/SecurityTab';
import { PasswordModal } from './settings/PasswordModal';
import { ResetModal } from './settings/ResetModal';
import { PrinterTestModal } from './settings/PrinterTestModal';
import { PricingPlansModule } from '../plans/PricingPlansModule';

import { Save, RotateCcw, RefreshCw, Check, AlertCircle, ChevronDown, Menu, Sparkles } from 'lucide-react';

export const CafeSettings: React.FC = () => {
  const businessId = useTenant();
  const { user, selectedBranchId } = useAuth();
  const effectiveBranchId = selectedBranchId != null ? Number(selectedBranchId) : (user?.branchId != null ? Number(user.branchId) : 1);
  const isOwner = isOwnerUser(user);
  const isSingle = isSingleUserUser(user);
  const isBranch = isBranchUser(user);
  // Single users and Central Admin / Owner can upgrade plans and manage bank details.
  // Branch accounts and outlet staff are strictly forbidden.
  const canAccessPlansAndBank = !isBranch;
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('business');
  const [form, setForm] = useState<CafeSettingsConfig>(DEFAULT_CAFE_SETTINGS);
  const [savedForm, setSavedForm] = useState<CafeSettingsConfig>(DEFAULT_CAFE_SETTINGS);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showNavDropdown, setShowNavDropdown] = useState<boolean>(false);
  const navDropdownRef = useRef<HTMLDivElement>(null);
  const lastLocalSaveAtRef = useRef<number>(0);

  // Modals
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isPrinterTestModalOpen, setIsPrinterTestModalOpen] = useState(false);

  // Active Language State (English, Hindi, Marathi) synced with central bus
  const { language: currentLang, changeLanguage, tr } = useCafeLanguage();

  const t = cafeSettingsI18n[currentLang] || cafeSettingsI18n.English;
  const categorizedTabs = useMemo(() => {
    const all = getCategorizedTabItems(t, tr);
    if (canAccessPlansAndBank) return all;
    return all.map((group) => ({
      ...group,
      items: group.items.filter((item) => item.id !== 'plans'),
    }));
  }, [t, tr, canAccessPlansAndBank]);

  // Click outside to close nav popup menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navDropdownRef.current && !navDropdownRef.current.contains(event.target as Node)) {
        setShowNavDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeTabMeta = useMemo(() => {
    for (const group of categorizedTabs) {
      const found = group.items.find((item) => item.id === activeTab);
      if (found) return { ...found, groupName: group.groupName };
    }
    return { id: activeTab, label: 'Settings', icon: null, groupName: '' };
  }, [categorizedTabs, activeTab]);

  // Load Initial Settings & Tables
  const loadData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const [fetchedSettings, fetchedTables] = await Promise.all([
        cafeService.getSettings(silent),
        cafeService.getTables(businessId, undefined, effectiveBranchId),
      ]);

      const resolvedTables = Array.isArray(fetchedTables) ? fetchedTables : [];
      const initialSettings = {
        ...DEFAULT_CAFE_SETTINGS,
        ...(fetchedSettings || {}),
        totalTables: resolvedTables.length > 0 ? resolvedTables.length : (fetchedSettings?.totalTables ?? DEFAULT_CAFE_SETTINGS.totalTables),
      };
      setForm(initialSettings);
      setSavedForm(initialSettings);
      setTables(resolvedTables);

      if (
        silent &&
        initialSettings.language &&
        (initialSettings.language === 'English' || initialSettings.language === 'Hindi' || initialSettings.language === 'Marathi') &&
        initialSettings.language !== currentLang
      ) {
        changeLanguage(initialSettings.language);
      }
      if (silent && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('cafe_settings_updated', { detail: initialSettings }));
      }
    } catch (err: any) {
      console.warn('Backend load warning in CafeSettings, using cached data:', err);
      if (!silent) {
        showToast('error', 'Could not sync settings from backend, using cached state.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [businessId, effectiveBranchId, showToast, currentLang, changeLanguage]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Is Form Dirty Check
  const isDirty = useMemo(() => {
    return JSON.stringify(form) !== JSON.stringify(savedForm);
  }, [form, savedForm]);

  useRealTimeSync(
    ['SETTINGS_UPDATED', 'TABLE_UPDATED', 'TABLES_SEEDED', 'BRANCH_UPDATED'],
    (event) => {
      if (event.eventType === 'SETTINGS_UPDATED') {
        if (isDirty) return;
        // Skip redundant echo refresh immediately after our own Save click
        if (Date.now() - lastLocalSaveAtRef.current < 1500) return;
      }
      loadData(true);
    },
    [loadData, isDirty]
  );

  // Real-time Field Validation Helper
  const validateBusinessField = (field: string, val: string) => {
    let err = '';
    const trimmed = (val || '').trim();
    if (field === 'restaurantName') {
      if (!trimmed) err = 'Cafe display name is required';
      else if (trimmed.length < 2) err = 'Cafe display name must be at least 2 characters';
    } else if (field === 'phone') {
      const digits = trimmed.replace(/\D/g, '');
      if (!digits) err = 'Contact phone number is required';
      else if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) {
        err = 'Enter a valid 10-digit mobile number';
      }
    } else if (field === 'email') {
      if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        err = 'Enter a valid email address';
      }
    }
    setFieldErrors((prev) => {
      const c = { ...prev };
      if (err) c[field] = err;
      else delete c[field];
      return c;
    });
    return err;
  };

  // Form Field Update Helper with Real-time Validation
  const handleFormChange = (updates: Partial<CafeSettingsConfig>) => {
    setForm((prev) => ({ ...prev, ...updates }));
    for (const key of Object.keys(updates)) {
      if (['restaurantName', 'phone', 'email'].includes(key)) {
        validateBusinessField(key, (updates as any)[key]);
      }
    }
  };

  // Language Switch Handler
  const handleLanguageSelect = (lang: CafeLanguage) => {
    changeLanguage(lang);
    const locDefaults = localizedCafeDefaults[lang];

    const updatedForm = {
      ...form,
      language: lang,
      receiptHeader: form.receiptHeader || locDefaults.receiptHeader,
      receiptFooter: form.receiptFooter || locDefaults.receiptFooter,
    };

    setForm(updatedForm);

    // Save and notify all Cafe sections immediately
    lastLocalSaveAtRef.current = Date.now();
    cafeService.saveSettings(updatedForm, { language: lang }).then((saved) => {
      setSavedForm(saved);
      window.dispatchEvent(new CustomEvent('cafe_settings_updated', { detail: saved }));
    }).catch((err) => {
      console.warn('Auto-save language preference failed:', err);
    });

    showToast('success', `${cafeSettingsI18n[lang].langChangedToast || 'Language updated to'} ${lang}`);
  };

  // Form Validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const name = form.restaurantName?.trim();
    if (!name) {
      errors.restaurantName = 'Cafe Name is required';
    } else if (name.length < 2) {
      errors.restaurantName = 'Cafe display name must be at least 2 characters';
    }
    const phone = (form.phone || '').trim().replace(/\D/g, '');
    if (!phone) {
      errors.phone = 'Contact Phone is required';
    } else if (phone.length !== 10 || !/^[6-9]\d{9}$/.test(phone)) {
      errors.phone = 'Enter a valid 10-digit mobile number';
    }
    const email = (form.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Enter a valid email address';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save Settings
  const handleSave = async (overrideForm?: CafeSettingsConfig) => {
    const rawPayload = overrideForm || form;
    const payload = {
      ...rawPayload,
      totalTables: tables.length > 0 ? tables.length : rawPayload.totalTables,
    };
    if (!overrideForm && !validateForm()) {
      showToast('error', 'Please fill in required fields before saving.');
      return;
    }

    // Compute minimal diff patch so Save doesn't re-upload unchanged base64 logos (~160KB+)
    const dirtyPatch: Partial<CafeSettingsConfig> = {};
    for (const key of Object.keys(payload) as Array<keyof CafeSettingsConfig>) {
      if (JSON.stringify(payload[key]) !== JSON.stringify(savedForm[key])) {
        (dirtyPatch as any)[key] = payload[key];
      }
    }
    if (
      dirtyPatch.paymentMethodItems !== undefined ||
      dirtyPatch.paymentMethods !== undefined ||
      dirtyPatch.onlinePaymentMethods !== undefined ||
      dirtyPatch.cashEnabled !== undefined ||
      dirtyPatch.upiEnabled !== undefined ||
      dirtyPatch.cardEnabled !== undefined
    ) {
      dirtyPatch.paymentMethodItems = payload.paymentMethodItems;
      dirtyPatch.paymentMethods = payload.paymentMethods;
      dirtyPatch.onlinePaymentMethods = payload.onlinePaymentMethods;
      dirtyPatch.cashEnabled = payload.cashEnabled;
      dirtyPatch.upiEnabled = payload.upiEnabled;
      dirtyPatch.cardEnabled = payload.cardEnabled;
      dirtyPatch.walletEnabled = false;
    }

    lastLocalSaveAtRef.current = Date.now();
    setIsSaving(true);
    try {
      const updated = await cafeService.saveSettings(
        payload,
        Object.keys(dirtyPatch).length > 0 ? dirtyPatch : undefined
      );
      setForm(updated);
      setSavedForm(updated);
      setFieldErrors({});

      // Notify other components (LivePOS, Dashboard, Reports)
      window.dispatchEvent(new CustomEvent('cafe_settings_updated', { detail: updated }));
      window.dispatchEvent(new CustomEvent('cafe_gst_reports_refresh'));

      showToast('success', (t as any).saveSuccessToast || 'Cafe settings saved successfully!');
    } catch (err: any) {
      console.error('Save settings error:', err);
      showToast('error', err?.message || 'Failed to save cafe settings.');
    } finally {
      setIsSaving(false);
    }
  };

  // Discard Unsaved Changes
  const handleDiscard = () => {
    setForm(savedForm);
    setFieldErrors({});
    showToast('info', 'Reverted unsaved changes to last saved state.');
  };

  // Global Keyboard Shortcut: Ctrl+S / Cmd+S to Save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (isDirty && !isSaving) {
          handleSave();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDirty, isSaving, form]);

  // Tables Handlers
  const handleAddTable = async (number: string, capacity: number, section: string) => {
    try {
      const created = await cafeService.createTable({
        businessId: Number(businessId) || 1,
        branchId: effectiveBranchId,
        tableNumber: number,
        seatingCapacity: capacity,
        section,
        status: 'AVAILABLE',
      });
      const updatedTables = [...tables, created];
      setTables(updatedTables);
      setForm((prev) => ({ ...prev, totalTables: updatedTables.length }));
      showToast('success', `Table ${number} created successfully!`);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to add table');
    }
  };

  const handleDeleteTable = async (id: number, number: string) => {
    try {
      await cafeService.deleteTable(id);
      const remaining = tables.filter((t) => t.id !== id);
      setTables(remaining);
      setForm((prev) => ({ ...prev, totalTables: remaining.length }));
      showToast('success', `Table ${number} deleted.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to delete table');
    }
  };

  // Password / PIN Change Handler
  const handlePasswordSubmit = async (currentPass: string, newPass: string) => {
    try {
      // In a real backend, call api.post('/cafe/settings/password', { currentPass, newPass })
      localStorage.setItem('cafe_terminal_pin', newPass);
      showToast('success', 'Terminal security password updated successfully!');
    } catch (err: any) {
      throw new Error(err?.message || 'Failed to update password');
    }
  };

  // Factory Reset Handler
  const handleResetData = async () => {
    try {
      await cafeService.resetAllData();
      showToast('success', 'Cafe system reset to factory defaults.');
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reset system data');
    }
  };

  if (loading) {
    return (
      <div className="settings-container" style={{ padding: '40px', alignItems: 'center', justifyContent: 'center' }}>
        <RefreshCw size={28} className="animate-spin" color="var(--apple-text-secondary, #7B6252)" />
        <span style={{ marginTop: '12px', fontSize: '0.9rem', color: 'var(--apple-text-secondary, #7B6252)' }}>
          Loading Cafe Configuration...
        </span>
      </div>
    );
  }

  return (
    <div className="settings-container">
      {/* 1. Header Panel with Dirty Status & Save Actions */}
      <div className="settings-header-panel">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 className="settings-header-title">{t.pageTitle || 'Cafe Settings & Preferences'}</h1>
            {isDirty && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: '#FEF3C7',
                  color: '#B45309',
                  border: '1px solid #FDE68A',
                }}
              >
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B' }} />
                Unsaved Changes
              </span>
            )}
          </div>
          <p style={{ fontSize: '0.84rem', color: '#7B6252', margin: '4px 0 0 0', lineHeight: 1.4 }}>
            {t.pageSubtitle || 'Configure store profile, taxation, hardware printers, and operational workflows.'}
          </p>
        </div>

        {/* Global Save / Discard Actions & Navigation Popup Trigger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Navigation Popup Menu Button */}
          <div style={{ position: 'relative', zIndex: 60 }} ref={navDropdownRef}>
            <button
              type="button"
              onClick={() => setShowNavDropdown((prev) => !prev)}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                background: '#FFFFFF',
                border: '1px solid var(--apple-border, #EEDFCF)',
                boxShadow: '0 1px 2px rgba(15,15,15,0.04)',
                fontWeight: 650,
              }}
              title="Switch Settings Section"
            >
              <Menu size={15} color="#475569" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.84rem', color: '#1E293B' }}>{activeTabMeta.label}</span>
              </div>
              <ChevronDown
                size={14}
                style={{
                  transform: showNavDropdown ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.15s ease',
                  color: '#94A3B8',
                }}
              />
            </button>

            {/* Popup Navigation Menu Dropdown */}
            {showNavDropdown && (
              <div className="settings-nav-popup-menu">
                {categorizedTabs.map((group, gIdx) => (
                  <div key={group.groupName} className="settings-nav-popup-group">
                    <div className="settings-nav-popup-group-title">{group.groupName}</div>
                    {group.items.map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.id);
                            setShowNavDropdown(false);
                          }}
                          className={`settings-nav-popup-item ${active ? 'active' : ''}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                            <span className="settings-nav-popup-icon">{tab.icon}</span>
                            <span style={{ fontWeight: active ? 700 : 500 }}>{tab.label}</span>
                          </div>
                          {tab.badge && <span className="settings-nav-pill-badge">{tab.badge}</span>}
                          {active && <Check size={14} color="#C18553" strokeWidth={2.5} />}
                        </button>
                      );
                    })}
                    {gIdx < categorizedTabs.length - 1 && (
                      <div style={{ height: '1px', background: '#F1F5F9', margin: '4px 6px' }} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {canAccessPlansAndBank && (
            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className="btn btn-sm"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: activeTab === 'plans' ? '#C18553' : '#FFF7ED',
                color: activeTab === 'plans' ? '#FFFFFF' : '#9A3412',
                border: '1px solid #FED7AA',
                fontWeight: 700,
                padding: '8px 14px',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              title="Upgrade Plan & Subscription"
            >
              <Sparkles size={14} color={activeTab === 'plans' ? '#FFFFFF' : '#EA580C'} />
              <span>{tr ? tr('Upgrade Plan') : 'Upgrade Plan'}</span>
            </button>
          )}

          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RotateCcw size={14} />
              <span>Discard</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={isSaving}
            className="btn btn-cafe btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 700,
              padding: '8px 18px',
            }}
          >
            {isSaving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {/* 2. Content Area (Full Width, Navigation controlled by Header Popup Menu) */}
      <div className="settings-content-card">
          {activeTab === 'business' && (
            <BusinessTab
              form={form}
              onChange={handleFormChange}
              t={t}
              fieldErrors={fieldErrors}
              onSave={handleSave}
              isSaving={isSaving}
            />
          )}

          {activeTab === 'tax' && (
            <TaxTab
              form={form}
              onChange={handleFormChange}
              t={t}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsTab
              form={form}
              onChange={handleFormChange}
              t={t}
              showToast={showToast}
            />
          )}

          {activeTab === 'receipt' && (
            <ReceiptTab
              form={form}
              onChange={handleFormChange}
              t={t}
              onOpenTestModal={() => setIsPrinterTestModalOpen(true)}
            />
          )}

          {activeTab === 'printer' && (
            <PrinterTab
              form={form}
              onChange={handleFormChange}
              t={t}
              onOpenTestModal={() => setIsPrinterTestModalOpen(true)}
            />
          )}

          {activeTab === 'tables' && (
            <TablesTab
              form={form}
              tables={tables}
              onChange={handleFormChange}
              onAddTable={handleAddTable}
              onDeleteTable={handleDeleteTable}
              t={t}
            />
          )}

          {activeTab === 'plans' && canAccessPlansAndBank && (
            <div style={{ padding: '4px' }}>
              <PricingPlansModule />
            </div>
          )}

          {activeTab === 'language' && (
            <LanguageTab
              currentLang={currentLang}
              onSelectLanguage={handleLanguageSelect}
              t={t}
            />
          )}

          {activeTab === 'account' && (
            <SecurityTab
              form={form}
              t={t}
              onOpenPasswordModal={() => setIsPasswordModalOpen(true)}
              onOpenResetModal={() => setIsResetModalOpen(true)}
              showToast={showToast}
            />
          )}
        </div>

      {/* 3. Floating Bottom Unsaved Changes Bar */}
      {isDirty && (
        <div className="settings-floating-save-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F59E0B' }} />
            <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>You have unsaved changes in settings</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={handleDiscard}
              className="btn btn-secondary btn-sm"
              style={{
                background: '#334155',
                color: '#F8FAFC',
                border: '1px solid #475569',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                fontSize: '0.8rem',
              }}
            >
              <RotateCcw size={13} />
              <span>Discard</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              className="btn btn-cafe btn-sm"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                padding: '7px 16px',
                fontSize: '0.8rem',
                background: '#22C55E',
                color: '#052E16',
                border: 'none',
              }}
            >
              {isSaving ? <RefreshCw size={13} className="animate-spin" /> : <Save size={13} />}
              <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Global Modals */}
      <PasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onSubmit={handlePasswordSubmit}
      />

      <ResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirmReset={handleResetData}
      />

      <PrinterTestModal
        isOpen={isPrinterTestModalOpen}
        onClose={() => setIsPrinterTestModalOpen(false)}
        form={form}
        t={t}
      />
    </div>
  );
};

export default CafeSettings;
