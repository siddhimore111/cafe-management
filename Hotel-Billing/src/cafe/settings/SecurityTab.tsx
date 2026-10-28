import React from 'react';
import { CafeSettingsConfig } from '../../types';
import { Lock, Download, AlertTriangle, KeyRound } from 'lucide-react';
import { cafeService } from '../../services/cafeService';

interface SecurityTabProps {
  form: CafeSettingsConfig;
  t: any;
  onOpenPasswordModal: () => void;
  onOpenResetModal: () => void;
  showToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({
  form,
  t,
  onOpenPasswordModal,
  onOpenResetModal,
  showToast,
}) => {
  const handleExportBackup = async () => {
    try {
      const settings = await cafeService.getSettings();
      const tables = await cafeService.getTables();
      const menu = await cafeService.getMenuItems();

      const backupData = {
        exportedAt: new Date().toISOString(),
        version: '2.0',
        businessName: settings.restaurantName,
        settings,
        tables,
        menu,
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cafe_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('success', 'Cafe system data exported successfully!');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to export backup');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabAccount || 'Security & Data Management'}</h3>
        <p className="settings-panel-subtitle">
          {t.securitySubtitle || 'Terminal authorization passwords, data export backups, and factory reset utilities.'}
        </p>
      </div>

      {/* Terminal Password */}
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
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', color: '#1E293B' }}>
            <KeyRound size={18} color="#2563EB" />
            <span>Terminal Manager PIN & Password</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>
            Protects critical actions like deleting active orders, applying custom bill discounts, and voiding receipts.
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPasswordModal}
          className="btn btn-secondary btn-sm"
          style={{ fontWeight: 700 }}
        >
          Change Password
        </button>
      </div>

      {/* System Backup Export */}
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
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', color: '#1E293B' }}>
            <Download size={18} color="#059669" />
            <span>Export Cafe Configuration & Catalog Backup</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>
            Download an offline JSON snapshot of cafe settings, menu catalog, and table layout.
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportBackup}
          className="btn btn-secondary btn-sm"
          style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Download size={14} />
          <span>Export JSON</span>
        </button>
      </div>

      {/* Danger Zone: Factory Reset */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1.5px solid #FCA5A5',
          background: '#FEF2F2',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.96rem', color: '#991B1B' }}>
            <AlertTriangle size={18} color="#DC2626" />
            <span>Factory Reset Cafe System</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#B91C1C', marginTop: '3px' }}>
            Restores initial default settings, starter menu catalog, and resets floor tables.
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenResetModal}
          className="btn btn-sm"
          style={{ background: '#DC2626', color: '#FFFFFF', fontWeight: 800 }}
        >
          Reset Cafe Data
        </button>
      </div>
    </div>
  );
};
