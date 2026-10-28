import React from 'react';
import { CafeSettingsConfig } from '../../types';
import { Sliders, Bell, Clock, AlertTriangle } from 'lucide-react';

interface OrdersKitchenTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  showToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const OrdersKitchenTab: React.FC<OrdersKitchenTabProps> = ({
  form,
  onChange,
  t,
  showToast,
}) => {
  const handleToggleOrderType = (key: 'dineInEnabled' | 'takeawayEnabled' | 'deliveryEnabled') => {
    const nextVal = !(form[key] !== false);
    const enabledTypes = [
      key === 'dineInEnabled' ? nextVal : form.dineInEnabled !== false,
      key === 'takeawayEnabled' ? nextVal : form.takeawayEnabled !== false,
      key === 'deliveryEnabled' ? nextVal : form.deliveryEnabled !== false,
    ].filter(Boolean);

    if (enabledTypes.length === 0) {
      showToast('error', 'At least one order type must remain enabled.');
      return;
    }

    onChange({ [key]: nextVal });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabOrders || 'Order Types & Kitchen Workflow'}</h3>
        <p className="settings-panel-subtitle">
          {t.orderPreferencesDesc || 'Configure enabled order types, default checkout channels, and kitchen alert timers.'}
        </p>
      </div>

      {/* Order Channels & Prefixes Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B', marginBottom: '14px' }}>
          Order Types & Identifiers
        </div>

        <div className="grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t.defaultOrderTypeLabel || 'Default Order Type on POS Launch'}</label>
            <select
              className="select"
              value={form.defaultOrderType || 'DINE_IN'}
              onChange={(e) => onChange({ defaultOrderType: e.target.value as any })}
            >
              <option value="DINE_IN">Dine-In (Table Seating)</option>
              <option value="TAKEAWAY">Takeaway (Parcel / Counter Pickup)</option>
              <option value="DELIVERY">Delivery</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t.orderPrefixLabel || 'Order Number Prefix'}</label>
            <input
              type="text"
              className="input"
              value={form.orderPrefix || 'ORD'}
              onChange={(e) => onChange({ orderPrefix: e.target.value.toUpperCase() })}
              placeholder="e.g. ORD, ORDER"
            />
          </div>
        </div>
      </div>

      {/* Active Order Types Checklist */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
          Active Order Channels
        </div>

        {[
          {
            key: 'dineInEnabled' as const,
            label: 'Enable Dine-In Service',
            desc: 'Allows placing orders tied to specific floor tables with KOT generation',
            val: form.dineInEnabled !== false,
          },
          {
            key: 'takeawayEnabled' as const,
            label: 'Enable Takeaway / Parcel Orders',
            desc: 'Fast counter pickup orders without table allocation',
            val: form.takeawayEnabled !== false,
          },
          {
            key: 'deliveryEnabled' as const,
            label: 'Enable Direct Delivery Orders',
            desc: 'Capture customer delivery address and phone for dispatched orders',
            val: form.deliveryEnabled !== false,
          },
        ].map((item) => (
          <label
            key={item.key}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 12px',
              borderRadius: '8px',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.label}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={item.val}
              onChange={() => handleToggleOrderType(item.key)}
              style={{ width: '16px', height: '16px', marginLeft: '12px' }}
            />
          </label>
        ))}
      </div>

      {/* Kitchen KOT Workflow & Alert Timers */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
          <Bell size={18} color="#2563EB" />
          <span>Kitchen Live Display & KOT Sound Alerts</span>
        </div>

        <label
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 12px',
            borderRadius: '8px',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            cursor: 'pointer',
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Play Audio Chime on New Incoming KOT</div>
            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
              Plays a kitchen bell alert sound on the Kitchen Display System whenever a new order is sent.
            </div>
          </div>
          <input
            type="checkbox"
            checked={form.kitchenSoundEnabled ?? true}
            onChange={(e) => onChange({ kitchenSoundEnabled: e.target.checked })}
            style={{ width: '16px', height: '16px' }}
          />
        </label>

        <div className="grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={14} />
              <span>KOT Delay Warning Threshold (Minutes)</span>
            </label>
            <input
              type="number"
              min={5}
              max={60}
              className="input"
              value={form.orderDelayThresholdMins || 15}
              onChange={(e) => onChange({ orderDelayThresholdMins: Number(e.target.value) })}
            />
            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
              Orders pending longer than this threshold will turn yellow on the kitchen board.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
