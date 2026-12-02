import React, { useState, useMemo } from 'react';
import { CafeSettingsConfig, CafePaymentMethodConfig } from '../../types';
import {
  Plus,
  Trash2,
  Banknote,
  QrCode,
  CreditCard,
  Wallet,
  FileText,
  Tag,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { Modal } from '../../common/Modal';

interface PaymentsTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  showToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const DEFAULT_METHODS: CafePaymentMethodConfig[] = [
  { id: 'cash', name: 'Cash', enabled: true, isCustom: false },
  { id: 'upi', name: 'UPI', enabled: true, isCustom: false },
  { id: 'card', name: 'Card', enabled: true, isCustom: false },
];

const getMethodColor = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('cash')) return '#16A34A';
  if (lower.includes('upi') || lower.includes('qr')) return '#2563EB';
  if (lower.includes('card') || lower.includes('pos')) return '#7C3AED';
  return '#C18553';
};

const getMethodIcon = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('cash')) return <Banknote size={17} color="#16A34A" />;
  if (lower.includes('upi') || lower.includes('qr')) return <QrCode size={17} color="#2563EB" />;
  if (lower.includes('card') || lower.includes('pos')) return <CreditCard size={17} color="#7C3AED" />;
  return <Tag size={17} color="#C18553" />;
};

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  form,
  onChange,
  t,
  showToast,
}) => {
  const [newMethodName, setNewMethodName] = useState('');
  const [methodToDelete, setMethodToDelete] = useState<CafePaymentMethodConfig | null>(null);

  // Structured list of payment methods (defaults + custom, preserving disabled ones)
  const isDefaultSlot = (nameOrId: string, isCustom?: boolean): 'cash' | 'upi' | 'card' | null => {
    const l = (nameOrId || '').trim().toLowerCase();
    if (l === 'cash' || l === 'upi' || l === 'card') return l;
    if (isCustom) return null;
    if (l === 'cash in till') return 'cash';
    if (l === 'upi / qr' || l === 'upi / qr code') return 'upi';
    if (l === 'card / pos' || l === 'card (pos machine)') return 'card';
    return null;
  };

  const methodsList: CafePaymentMethodConfig[] = useMemo(() => {
    const isLegacyDeprecated = (n: string, isCustom?: boolean) => {
      if (isCustom) return false;
      const l = (n || '').toLowerCase();
      return l.includes('wallet') || l.includes('due');
    };

    if (Array.isArray(form.paymentMethodItems) && form.paymentMethodItems.length > 0) {
      const valid = form.paymentMethodItems.filter((m) => !isLegacyDeprecated(m.name || m.id, m.isCustom));
      if (valid.length > 0) return valid;
    }

    const activeTags: string[] = (() => {
      if (Array.isArray(form.paymentMethods) && form.paymentMethods.length > 0) {
        return form.paymentMethods.filter((n) => !isLegacyDeprecated(n));
      }
      if (Array.isArray(form.onlinePaymentMethods) && form.onlinePaymentMethods.length > 0) {
        return form.onlinePaymentMethods.filter((n) => !isLegacyDeprecated(n));
      }
      const def: string[] = [];
      if (form.cashEnabled ?? true) def.push('Cash');
      if (form.upiEnabled ?? true) def.push('UPI');
      if (form.cardEnabled ?? true) def.push('Card');
      return def;
    })();

    const list: CafePaymentMethodConfig[] = DEFAULT_METHODS.map((m) => {
      let isEnabled = false;
      if (m.id === 'cash') {
        isEnabled = form.cashEnabled ?? activeTags.some((t) => isDefaultSlot(t) === 'cash');
      } else if (m.id === 'upi') {
        isEnabled = form.upiEnabled ?? activeTags.some((t) => isDefaultSlot(t) === 'upi');
      } else if (m.id === 'card') {
        isEnabled = form.cardEnabled ?? activeTags.some((t) => isDefaultSlot(t) === 'card');
      } else {
        isEnabled = activeTags.some((t) => t.trim().toLowerCase() === m.name.toLowerCase());
      }
      return { ...m, enabled: isEnabled };
    });

    const extraCustom = activeTags
      .filter((tag) => !isDefaultSlot(tag))
      .map((tag) => ({
        id: `custom_${tag.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        name: tag,
        enabled: true,
        isCustom: true,
      }));

    return [...list, ...extraCustom];
  }, [
    form.paymentMethodItems,
    form.paymentMethods,
    form.onlinePaymentMethods,
    form.cashEnabled,
    form.upiEnabled,
    form.cardEnabled,
  ]);

  // Check if any default methods are missing from methodsList
  const hasMissingDefaults = useMemo(() => {
    return DEFAULT_METHODS.some((def) => !methodsList.some((m) => isDefaultSlot(m.id || m.name, m.isCustom) === def.id));
  }, [methodsList]);

  // Helper to commit changes and sync with CafeSettingsConfig
  const commitMethods = (updated: CafePaymentMethodConfig[], toastMsg?: string) => {
    const activeNames = updated.filter((m) => m.enabled).map((m) => m.name);

    const hasCash = updated.some(
      (m) => m.enabled && isDefaultSlot(m.id || m.name, m.isCustom) === 'cash'
    );
    const hasUpi = updated.some(
      (m) => m.enabled && isDefaultSlot(m.id || m.name, m.isCustom) === 'upi'
    );
    const hasCard = updated.some(
      (m) => m.enabled && isDefaultSlot(m.id || m.name, m.isCustom) === 'card'
    );
    onChange({
      paymentMethodItems: updated,
      paymentMethods: activeNames,
      onlinePaymentMethods: activeNames,
      cashEnabled: hasCash,
      upiEnabled: hasUpi,
      cardEnabled: hasCard,
      walletEnabled: false,
    });

    if (toastMsg) {
      showToast('success', toastMsg);
    }
  };

  // Toggle method enabled/disabled
  const handleToggle = (id: string) => {
    const target = methodsList.find((m) => m.id === id);
    if (!target) return;

    if (target.enabled) {
      const remaining = methodsList.filter((m) => m.enabled && m.id !== id);
      if (remaining.length === 0) {
        showToast('error', 'At least one payment method must remain active.');
        return;
      }
    }

    const nextState = !target.enabled;
    const nextList = methodsList.map((m) =>
      m.id === id ? { ...m, enabled: nextState } : m
    );

    commitMethods(nextList);
  };

  // Add new payment method
  const handleAddMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMethodName.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      showToast('error', 'Payment method name must be at least 2 characters.');
      return;
    }

    if (methodsList.some((m) => m.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast('error', `Payment method "${trimmed}" already exists.`);
      return;
    }

    const newId = `method_${Date.now()}`;
    const newEntry: CafePaymentMethodConfig = {
      id: newId,
      name: trimmed,
      enabled: true,
      isCustom: true,
    };

    const nextList = [...methodsList, newEntry];
    commitMethods(nextList, `Added "${trimmed}" to payment methods.`);
    setNewMethodName('');
  };

  // Request deletion of any payment method
  const handleRequestDelete = (method: CafePaymentMethodConfig) => {
    if (methodsList.length <= 1) {
      showToast('error', 'Cannot delete the only remaining payment method. At least one method must exist.');
      return;
    }

    const remainingActive = methodsList.filter((m) => m.enabled && m.id !== method.id);
    if (method.enabled && remainingActive.length === 0) {
      showToast('error', 'Cannot delete the last active payment method. Enable another method first.');
      return;
    }

    setMethodToDelete(method);
  };

  // Confirm delete payment method
  const handleConfirmDelete = () => {
    if (!methodToDelete) return;
    const id = methodToDelete.id;
    const name = methodToDelete.name;

    const nextList = methodsList.filter((m) => m.id !== id);
    commitMethods(nextList, `Deleted "${name}" from payment methods.`);
    setMethodToDelete(null);
  };

  // Restore default payment methods
  const handleRestoreDefaults = () => {
    const currentMap = new Map(methodsList.map((m) => [m.id, m]));
    const nextList: CafePaymentMethodConfig[] = [];

    // Ensure all default methods are present
    for (const def of DEFAULT_METHODS) {
      if (currentMap.has(def.id)) {
        nextList.push(currentMap.get(def.id)!);
        currentMap.delete(def.id);
      } else {
        nextList.push({ ...def, enabled: true });
      }
    }

    // Add back remaining custom methods
    for (const remaining of currentMap.values()) {
      nextList.push(remaining);
    }

    commitMethods(nextList, 'Default payment methods restored.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 className="settings-panel-title">{t.tabPayments || 'Payment Methods'}</h3>
<<<<<<< Updated upstream
          <p className="settings-panel-subtitle">
            Configure official payment options accepted in POS billing (Cash, UPI, and Card).
          </p>
=======
>>>>>>> Stashed changes
        </div>

        {hasMissingDefaults && (
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="btn btn-outline btn-sm"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78rem',
              fontWeight: 650,
            }}
            title="Restore missing standard payment methods (Cash, UPI, Card)"
          >
            <RotateCcw size={13} />
            <span>Restore Default Methods</span>
          </button>
        )}
      </div>

      {/* Payment Methods List Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1E293B' }}>
              Active & Available Payment Methods ({methodsList.length})
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
              Enabled methods appear on the Live POS checkout and billing screen.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {methodsList.map((method) => {
            const isDefault = !method.isCustom;
            const methodColor = getMethodColor(method.name);
            return (
              <div
                key={method.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: method.enabled ? '1.5px solid #CBD5E1' : '1px solid #E2E8F0',
                  background: method.enabled ? '#FFFFFF' : '#F8FAFC',
                  transition: 'all 0.15s ease',
                  boxShadow: method.enabled ? '0 1px 3px rgba(0,0,0,0.02)' : 'none',
                }}
              >
                <div
                  onClick={() => handleToggle(method.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, cursor: 'pointer', minWidth: 0 }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '9px',
                      background: `${methodColor}15`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {getMethodIcon(method.name)}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 650,
                        fontSize: '0.9rem',
                        color: method.enabled ? '#1E293B' : '#64748B',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <span>{method.name}</span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          padding: '1px 7px',
                          borderRadius: '4px',
                          background: isDefault ? '#F1F5F9' : '#FEF3C7',
                          color: isDefault ? '#64748B' : '#92400E',
                          fontWeight: 600,
                        }}
                      >
                        {isDefault ? 'Default' : 'Custom'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: method.enabled ? '#64748B' : '#94A3B8', marginTop: '1px' }}>
                      {method.enabled ? 'Active at checkout' : 'Disabled'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }}>
                  {/* Mobile-Style On/Off Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={method.enabled}
                    aria-label={`Toggle ${method.name}`}
                    onClick={() => handleToggle(method.id)}
                    style={{
                      position: 'relative',
                      width: '44px',
                      height: '24px',
                      borderRadius: '999px',
                      border: 'none',
                      padding: 0,
                      backgroundColor: method.enabled ? methodColor : '#CBD5E1',
                      transition: 'background-color 0.2s ease',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        left: method.enabled ? '22px' : '2px',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        backgroundColor: '#FFFFFF',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                        transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      }}
                    />
                  </button>

                  {/* Delete Button for ANY payment method */}
                  <button
                    type="button"
                    onClick={() => handleRequestDelete(method)}
                    disabled={methodsList.length <= 1}
                    style={{
                      background: '#FFF5F5',
                      border: '1px solid #FECACA',
                      color: '#DC2626',
                      cursor: methodsList.length <= 1 ? 'not-allowed' : 'pointer',
                      opacity: methodsList.length <= 1 ? 0.4 : 1,
                      padding: '6px',
                      borderRadius: '6px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s ease',
                    }}
                    title={methodsList.length <= 1 ? 'At least one payment method is required' : `Delete ${method.name}`}
                    aria-label={`Delete ${method.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Custom Payment Method */}
        <div
          style={{
            marginTop: '18px',
            paddingTop: '16px',
            borderTop: '1px solid #F1F5F9',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#1E293B', marginBottom: '8px' }}>
            Add Payment Method
          </div>
          <form
            onSubmit={handleAddMethod}
            style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}
          >
            <input
              type="text"
              className="input"
              value={newMethodName}
              onChange={(e) => setNewMethodName(e.target.value)}
              placeholder="e.g. Sodexo / Meal Card, Swiggy / Zomato Pay, Paytm"
              style={{ flex: '1 1 240px', minWidth: '200px' }}
              aria-label="New payment method name"
            />
            <button
              type="submit"
              disabled={!newMethodName.trim()}
              className="btn btn-cafe btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                padding: '9px 16px',
                opacity: newMethodName.trim() ? 1 : 0.55,
                cursor: newMethodName.trim() ? 'pointer' : 'not-allowed',
              }}
            >
              <Plus size={15} />
              <span>Add Payment Method</span>
            </button>
          </form>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(methodToDelete)}
        onClose={() => setMethodToDelete(null)}
        title="Delete Payment Method"
        maxWidth="440px"
      >
        {methodToDelete && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '4px 0' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#FEE2E2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#DC2626',
                }}
              >
                <AlertTriangle size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 750, fontSize: '0.98rem', color: '#1E293B' }}>
                  Delete "{methodToDelete.name}"?
                </div>
                <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '4px', lineHeight: 1.5 }}>
                  Are you sure you want to delete this payment method? It will be immediately removed from POS billing and payment settlement options.
                </div>
                {!methodToDelete.isCustom && (
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: '#B45309',
                      background: '#FFFBEB',
                      border: '1px solid #FDE68A',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      marginTop: '8px',
                    }}
                  >
                    Note: This is a default method. You can restore it later anytime using the "Restore Default Methods" button.
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setMethodToDelete(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                className="btn btn-sm"
                style={{
                  background: '#DC2626',
                  borderColor: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Trash2 size={14} />
                <span>Delete Method</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
