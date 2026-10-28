import React from 'react';
import { CafeSettingsConfig } from '../../types';
import { ExternalLink, ShoppingBag, Utensils } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PosTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
}

export const PosTab: React.FC<PosTabProps> = ({ form, onChange, t }) => {
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabPos || 'POS Preferences & Catalog'}</h3>
        <p className="settings-panel-subtitle">
          {t.posSubtitle || 'Configure billing interface behavior, stock visibility, and quick navigation.'}
        </p>
      </div>

      {/* Stock Visibility Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B' }}>
            {t.hideSoldOutLabel || 'Hide Out-of-Stock / Unavailable Items in POS'}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '3px' }}>
            {t.hideSoldOutDesc || 'When checked, items marked as unavailable will be completely hidden from the POS menu grid.'}
          </div>
        </div>

        <input
          type="checkbox"
          checked={form.hideOutOfStockInPos ?? false}
          onChange={(e) => onChange({ hideOutOfStockInPos: e.target.checked })}
          style={{ width: '18px', height: '18px' }}
        />
      </div>

      {/* Fast Shortcuts Card */}
      <div className="grid-2">
        <div
          style={{
            padding: '18px',
            borderRadius: '12px',
            border: '1px solid var(--apple-border, #E9E9E7)',
            background: '#FAFAFA',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem', color: '#1E293B' }}>
              <Utensils size={16} />
              <span>Menu & Item Catalog</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '4px' }}>
              Add new categories, dishes, custom item variants, toppings and prices.
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/cafe/menu')}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: 'fit-content' }}
          >
            <span>Open Menu Management</span>
            <ExternalLink size={13} />
          </button>
        </div>

        <div
          style={{
            padding: '18px',
            borderRadius: '12px',
            border: '1px solid var(--apple-border, #E9E9E7)',
            background: '#FAFAFA',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem', color: '#1E293B' }}>
              <ShoppingBag size={16} />
              <span>Live POS Billing Counter</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '4px' }}>
              Launch the live counter billing terminal for cashier order punching.
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/cafe/pos')}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: 'fit-content' }}
          >
            <span>Go to Live POS</span>
            <ExternalLink size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
