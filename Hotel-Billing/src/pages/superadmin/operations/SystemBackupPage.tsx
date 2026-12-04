import React, { useEffect, useState, useCallback } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Code2,
  Download,
  RefreshCw,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { superAdminApi } from '../../../services/superAdminApi';
import { useToast } from '../../../context/ToastContext';
import { downloadPdfDoc, triggerDirectDownload } from '../../../utils/exportDownloadService';
import { saCardStyle, saSecondaryBtn } from '../components/SuperAdminUI';

const escapeXml = (val: unknown): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const buildWorksheetXml = (name: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]): string => {
  const headerRow = `<Row>${headers
    .map((h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
    .join('')}</Row>`;
  const bodyRows = rows
    .map(
      (r) =>
        `<Row>${r
          .map((cell) => {
            const isNum = typeof cell === 'number' && Number.isFinite(cell);
            return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escapeXml(cell ?? '')}</Data></Cell>`;
          })
          .join('')}</Row>`
    )
    .join('');

  return `<Worksheet ss:Name="${escapeXml(name)}"><Table>${headerRow}${bodyRows}</Table></Worksheet>`;
};

export const SystemBackupPage: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<'EXCEL' | 'PDF' | 'JSON' | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [usrRes, subRes, planRes] = await Promise.all([
        superAdminApi.get('/superadmin/users', { params: { page: 0, size: 500 } }).catch(() => null),
        superAdminApi.get('/superadmin/subscriptions', { params: { page: 0, size: 500 } }).catch(() => null),
        superAdminApi.get('/superadmin/plans').catch(() => null),
      ]);
      setUsers(usrRes?.data?.data?.content || []);
      setSubscriptions(subRes?.data?.data?.content || []);
      setPlans(planRes?.data?.data || []);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load backup records');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const dateStamp = new Date().toISOString().slice(0, 10);

  const userRows = users.map((u) => [
    u.id ?? '',
    u.fullName || u.username || '',
    u.username || '',
    u.email || '',
    u.role || '',
    u.businessName || (u.businessId ? `Business #${u.businessId}` : 'Platform'),
    u.branchName || (u.branchId ? `Branch #${u.branchId}` : 'All'),
    u.active ? 'ACTIVE' : 'INACTIVE',
    u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-IN') : 'Never',
  ]);

  const freeTrialRecords = subscriptions.filter((s) => {
    const st = String(s.status || '').toUpperCase();
    const pt = String(s.planType || '').toUpperCase();
    return st === 'TRIAL' || st === 'PENDING' || st === 'PENDING_APPROVAL' || pt === 'TRIAL';
  });

  const freeTrialRows = freeTrialRecords.map((s) => [
    s.id ?? '',
    s.businessName || `Business #${s.businessId || ''}`,
    s.branchName || `Branch #${s.branchId || ''}`,
    s.planName || s.planType || '',
    s.status || '',
    s.startDate || s.startedAt || '',
    s.endDate || s.expiresAt || '',
    s.amountPaid ?? s.finalPrice ?? 0,
  ]);

  const planRows = plans.map((p) => [
    p.id ?? '',
    p.code || '',
    p.name || '',
    p.planType || '',
    p.basePrice ?? 0,
    p.gstRate ?? 18,
    p.finalPrice ?? 0,
    p.userLimit ?? 'Unlimited',
    p.active ? 'ACTIVE' : 'INACTIVE',
  ]);

  const handleDownloadExcel = async () => {
    setDownloading('EXCEL');
    try {
      const xml =
        `<?xml version="1.0"?>` +
        `<?mso-application progid="Excel.Sheet"?>` +
        `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ` +
        `xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">` +
        `<Styles><Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="#EEF2FF" ss:Pattern="Solid"/></Style></Styles>` +
        buildWorksheetXml(
          'User Details',
          ['ID', 'Full Name', 'Username', 'Email', 'Role', 'Business', 'Branch', 'Status', 'Last Login'],
          userRows
        ) +
        buildWorksheetXml(
          'Free Trial',
          ['ID', 'Business', 'Branch', 'Plan', 'Status', 'Start Date', 'End Date', 'Amount'],
          freeTrialRows
        ) +
        buildWorksheetXml(
          'Subscription Plans',
          ['ID', 'Code', 'Name', 'Type', 'Base Price', 'GST %', 'Final Price', 'User Limit', 'Status'],
          planRows
        ) +
        `</Workbook>`;

      const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      triggerDirectDownload(blob, `ajalkar-system-backup-${dateStamp}.xls`);
      showToast('success', 'Excel backup downloaded');
    } catch (err: any) {
      showToast('error', err?.message || 'Excel export failed');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadPdf = () => {
    setDownloading('PDF');
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.setFontSize(17);
      doc.text('Ajalkar Cafe SaaS — Detailed PDF Audit Report', 14, 16);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(
        `Generated: ${new Date().toLocaleString('en-IN')} | Users: ${users.length} | Free Trial: ${freeTrialRecords.length} | Plans: ${plans.length}`,
        14,
        23
      );

      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('1. User Details', 14, 32);
      autoTable(doc, {
        startY: 35,
        head: [['ID', 'Full Name', 'Username', 'Email', 'Role', 'Business', 'Status', 'Last Login']],
        body: users.map((u) => [
          u.id ?? '',
          u.fullName || u.username || '',
          u.username || '',
          u.email || '',
          u.role || '',
          u.businessName || (u.businessId ? `#${u.businessId}` : 'Platform'),
          u.active ? 'ACTIVE' : 'INACTIVE',
          u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString('en-IN') : 'Never',
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [79, 70, 229] },
      });

      const afterUsersY = ((doc as any).lastAutoTable?.finalY || 45) + 10;
      doc.setFontSize(12);
      doc.text('2. Free Trial', 14, afterUsersY);
      autoTable(doc, {
        startY: afterUsersY + 3,
        head: [['ID', 'Business', 'Branch', 'Plan', 'Status', 'Start Date', 'End Date']],
        body: freeTrialRecords.map((s) => [
          s.id ?? '',
          s.businessName || `#${s.businessId || ''}`,
          s.branchName || `#${s.branchId || ''}`,
          s.planName || s.planType || '',
          s.status || '',
          s.startDate || s.startedAt || '—',
          s.endDate || s.expiresAt || '—',
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [5, 150, 105] },
      });

      const afterSubsY = ((doc as any).lastAutoTable?.finalY || afterUsersY + 20) + 10;
      doc.setFontSize(12);
      doc.text('3. Subscription Plans', 14, afterSubsY);
      autoTable(doc, {
        startY: afterSubsY + 3,
        head: [['ID', 'Code', 'Plan Name', 'Type', 'Base Price', 'GST %', 'Final Price', 'Status']],
        body: plans.map((p) => [
          p.id ?? '',
          p.code || '',
          p.name || '',
          p.planType || '',
          `INR ${p.basePrice ?? 0}`,
          `${p.gstRate ?? 18}%`,
          `INR ${p.finalPrice ?? 0}`,
          p.active ? 'ACTIVE' : 'INACTIVE',
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [220, 38, 38] },
      });

      downloadPdfDoc(doc, `ajalkar-audit-report-${dateStamp}.pdf`);
      showToast('success', 'PDF audit report downloaded');
    } catch (err: any) {
      showToast('error', err?.message || 'PDF export failed');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadJson = () => {
    setDownloading('JSON');
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        summary: {
          totalUsers: users.length,
          totalFreeTrial: freeTrialRecords.length,
          totalPlans: plans.length,
        },
        users,
        freeTrial: freeTrialRecords,
        plans,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      triggerDirectDownload(blob, `ajalkar-raw-backup-${dateStamp}.json`);
      showToast('success', 'JSON backup downloaded');
    } catch (err: any) {
      showToast('error', err?.message || 'JSON export failed');
    } finally {
      setDownloading(null);
    }
  };

  const exportOptions = [
    {
      key: 'EXCEL' as const,
      title: 'Microsoft Excel (.xls)',
      subtitle: 'User Details, Free Trial & Plans',
      icon: FileSpreadsheet,
      iconColor: '#059669',
      iconBg: '#ECFDF5',
      onClick: () => void handleDownloadExcel(),
    },
    {
      key: 'PDF' as const,
      title: 'Detailed PDF Audit Report',
      subtitle: 'User Details, Free Trial & Plans Report',
      icon: FileText,
      iconColor: '#DC2626',
      iconBg: '#FEF2F2',
      onClick: handleDownloadPdf,
    },
    {
      key: 'JSON' as const,
      title: 'Raw JSON Backup',
      subtitle: 'User Details, Free Trial & Plans JSON',
      icon: Code2,
      iconColor: '#D97706',
      iconBg: '#FFFBEB',
      onClick: handleDownloadJson,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            System &amp; Database Backup
          </h1>
          <div style={{ fontSize: '13.5px', color: '#64748B', marginTop: '3px' }}>
            Download current database records directly to your computer.
          </div>
        </div>
        <button
          type="button"
          title="Refresh"
          aria-label="Refresh"
          onClick={() => {
            void loadData();
            showToast('info', 'Backup records refreshed');
          }}
          style={{ ...saSecondaryBtn, padding: '9px 11px' }}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Direct File Download Card */}
      <div style={{ ...saCardStyle, padding: '20px' }}>
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
            <Download size={18} color="#4F46E5" /> Direct File Download
          </div>
          <div style={{ fontSize: '13.5px', color: '#64748B', marginTop: '4px' }}>
            Download current database records directly to your computer without waiting for email.
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '14px' }}>
          {exportOptions.map((opt) => {
            const Icon = opt.icon;
            const busy = downloading === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={loading || Boolean(downloading)}
                onClick={opt.onClick}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '15px 16px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  cursor: loading || downloading ? 'not-allowed' : 'pointer',
                  textAlign: 'left',
                  opacity: loading ? 0.65 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: opt.iconBg,
                      color: opt.iconColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={19} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>
                      {busy ? 'Preparing...' : opt.title}
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '2px' }}>
                      {opt.subtitle}
                    </div>
                  </div>
                </div>
                <Download size={17} color="#64748B" style={{ flexShrink: 0 }} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
