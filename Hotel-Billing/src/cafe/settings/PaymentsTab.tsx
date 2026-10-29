import React, { useState, useMemo } from 'react';
import { CafeSettingsConfig, CafePaymentMethodConfig } from '../../types';
import { Plus, Trash2 } from 'lucide-react';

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
  { id: 'wallet', name: 'Digital Wallet', enabled: false, isCustom: false },
  { id: 'due', name: 'Khata / Due', enabled: false, isCustom: false },
];

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  form,
  onChange,
  t,
  showToast,
}) => {
  const [newMethodName, setNewMethodName] = useState('');

  // Structured list of payment methods
  const methodsList: CafePaymentMethodConfig[] = useMemo(() => {
    if (Array.isArray(form.paymentMethodItems) && form.paymentMethodItems.length > 0) {
      return form.paymentMethodItems;
    }

    const activeTags: string[] = (() => {
      if (Array.isArray(form.paymentMethods) && form.paymentMethods.length > 0) {
        return form.paymentMethods;
      }
      if (Array.isArray(form.onlinePaymentMethods) && form.onlinePaymentMethods.length > 0) {
        return form.onlinePaymentMethods;
      }
      const def: string[] = [];
      if (form.cashEnabled ?? true) def.push('Cash');
      if (form.upiEnabled ?? true) def.push('UPI');
      if (form.cardEnabled ?? true) def.push('Card');
      if (form.walletEnabled ?? false) def.push('Digital Wallet');
      return def;
    })();

    const list: CafePaymentMethodConfig[] = DEFAULT_METHODS.map((m) => {
      let isEnabled = false;
      if (m.id === 'cash') {
        isEnabled = form.cashEnabled ?? activeTags.some((t) => t.toLowerCase().includes('cash'));
      } else if (m.id === 'upi') {
        isEnabled = form.upiEnabled ?? activeTags.some((t) => t.toUpperCase().includes('UPI'));
      } else if (m.id === 'card') {
        isEnabled = form.cardEnabled ?? activeTags.some((t) => t.toUpperCase().includes('CARD'));
      } else if (m.id === 'wallet') {
        isEnabled = form.walletEnabled ?? activeTags.some((t) => t.toUpperCase().includes('WALLET'));
      } else {
        isEnabled = activeTags.some((t) => t.toLowerCase() === m.name.toLowerCase());
      }
      return { ...m, enabled: isEnabled };
    });

    // Keep any existing custom tags
    for (const tag of activeTags) {
      const exists = list.some((item) => item.name.toLowerCase() === tag.toLowerCase());
      if (!exists) {
        list.push({
          id: `custom_${tag.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          name: tag,
          enabled: true,
          isCustom: true,
        });
      }
    }

    return list;
  }, [
    form.paymentMethodItems,
    form.paymentMethods,
    form.onlinePaymentMethods,
    form.cashEnabled,
    form.upiEnabled,
    form.cardEnabled,
    form.walletEnabled,
  ]);

  // Helper to commit changes and sync with CafeSettingsConfig
  const commitMethods = (updated: CafePaymentMethodConfig[], toastMsg?: string) => {
    const activeNames = updated.filter((m) => m.enabled).map((m) => m.name);

    const hasCash = updated.some(
      (m) => m.enabled && m.name.toLowerCase().includes('cash')
    );
    const hasUpi = updated.some(
      (m) => m.enabled && (m.name.toUpperCase().includes('UPI') || m.name.toUpperCase().includes('QR'))
    );
    const hasCard = updated.some(
      (m) => m.enabled && (m.name.toUpperCase().includes('CARD') || m.name.toUpperCase().includes('POS'))
    );
    const hasWallet = updated.some(
      (m) => m.enabled && m.name.toUpperCase().includes('WALLET')
    );

    onChange({
      paymentMethodItems: updated,
      paymentMethods: activeNames,
      onlinePaymentMethods: activeNames,
      cashEnabled: hasCash,
      upiEnabled: hasUpi,
      cardEnabled: hasCard,
      walletEnabled: hasWallet,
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

  // Remove custom payment method
  const handleDelete = (id: string, name: string) => {
    const target = methodsList.find((m) => m.id === id);
    if (!target) return;

    if (target.enabled) {
      const remaining = methodsList.filter((m) => m.enabled && m.id !== id);
      if (remaining.length === 0) {
        showToast('error', 'Cannot remove the last active payment method.');
        return;
      }
    }

    const nextList = methodsList.filter((m) => m.id !== id);
    commitMethods(nextList, `Removed "${name}".`);
  };

  const activeCount = methodsList.filter((m) => m.enabled).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabPayments || 'Payment Methods'}</h3>
        <p className="settings-panel-subtitle">
          Enable or disable payment methods accepted at billing, or add custom payment options.
        </p>
      </div>

      {/* Add Payment Method Card */}
      <div
        style={{
          padding: '18px 20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B', marginBottom: '12px' }}>
          Add Payment Method
        </div>
        <form onSubmit={handleAddMethod} style={{ display: 'flex', gap: '10px', alignItems: 'center', maxWidth: '480px' }}>
          <input
            type="text"
            className="input"
            value={newMethodName}
            onChange={(e) => setNewMethodName(e.target.value)}
            placeholder="e.g. Sodexo, Cheque, Delivery..."
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-cafe btn-sm" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
            <Plus size={15} />
            <span>Add Method</span>
          </button>
        </form>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1E293B' }}>
              Payment Methods
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
              Checked methods will be available in POS billing.
            </div>
          </div>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 600,
              padding: '3px 10px',
              borderRadius: '999px',
              background: '#F1F5F9',
              color: '#475569',
            }}
          >
            {activeCount} Active
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {methodsList.map((method) => {
            const isDefault = !method.isCustom;
            return (
              <div
                key={method.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: method.enabled ? '1px solid #CBD5E1' : '1px solid #E2E8F0',
                  background: method.enabled ? '#FFFFFF' : '#F8FAFC',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input
                    type="checkbox"
                    checked={method.enabled}
                    onChange={() => handleToggle(method.id)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    id={`method-${method.id}`}
                  />
                  <label
                    htmlFor={`method-${method.id}`}
                    style={{
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      color: method.enabled ? '#1E293B' : '#64748B',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      userSelect: 'none',
                    }}
                  >
                    <span>{method.name}</span>
                    {isDefault && (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          padding: '1px 7px',
                          borderRadius: '4px',
                          background: '#F1F5F9',
                          color: '#64748B',
                          fontWeight: 500,
                        }}
                      >
                        Default
                      </span>
                    )}
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: method.enabled ? '#DCFCE7' : '#F1F5F9',
                      color: method.enabled ? '#15803D' : '#94A3B8',
                    }}
                  >
                    {method.enabled ? 'Enabled' : 'Disabled'}
                  </span>

                  {method.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDelete(method.id, method.name)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#94A3B8',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title={`Remove ${method.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
