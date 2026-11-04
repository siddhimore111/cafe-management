import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { branchService } from '../services/branchService';
import { CafeBranch } from '../types';
import {
  FileText,
  Download,
  Calendar,
  Building2,
  Filter,
  CheckCircle2,
  ReceiptIndianRupee,
} from 'lucide-react';
import './ownerStyles.css';

export const OwnerReportsModule: React.FC = () => {
  const { business } = useAuth();
  const businessId = business?.id || 1;

  const [branches, setBranches] = useState<CafeBranch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('ALL');
  const [reportType, setReportType] = useState<'sales' | 'gst' | 'tax'>('sales');
  const [dateRange, setDateRange] = useState<'today' | 'month' | 'quarter'>('month');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await branchService.getBranches(businessId);
        if (res?.data) {
          setBranches(res.data);
        }
      } catch (err) {
        console.error('Failed to load branches for reports', err);
      }
    };
    load();
  }, [businessId]);

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge">
            <FileText size={22} />
          </div>
          <div>
            <h1>Consolidated Reports & GST Audit</h1>
            <p>Unified financial compliance, GSTR tax breakdowns, and audit reports across your chain</p>
          </div>
        </div>

        <button className="btn-owner-primary">
          <Download size={16} />
          <span>Export Excel / GSTR-1</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="owner-panel" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={16} color="#64748B" />
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>Scope:</span>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
              >
                <option value="ALL">All Branches (Consolidated)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.branchName} ({b.city || 'Pune'})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} color="#64748B" />
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>Period:</span>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
              >
                <option value="today">Today</option>
                <option value="month">This Month</option>
                <option value="quarter">This Financial Quarter</option>
              </select>
            </div>
          </div>

          <div className="filter-button-group">
            <button
              className={`filter-btn ${reportType === 'sales' ? 'active' : ''}`}
              onClick={() => setReportType('sales')}
            >
              Sales Summary
            </button>
            <button
              className={`filter-btn ${reportType === 'gst' ? 'active' : ''}`}
              onClick={() => setReportType('gst')}
            >
              GST Summary
            </button>
            <button
              className={`filter-btn ${reportType === 'tax' ? 'active' : ''}`}
              onClick={() => setReportType('tax')}
            >
              Tax Audit
            </button>
          </div>
        </div>
      </div>

      {/* Reports Summary Cards */}
      <div className="owner-stat-grid">
        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Taxable Turnover</span>
            <ReceiptIndianRupee size={18} color="#059669" />
          </div>
          <div className="owner-stat-value">₹1,48,250.00</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-positive">Audited</span>
            <span>net of discounts</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">CGST (2.5%)</span>
            <ReceiptIndianRupee size={18} color="#2563EB" />
          </div>
          <div className="owner-stat-value">₹3,706.25</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">Central Tax</span>
            <span>5% hospitality slab</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">SGST (2.5%)</span>
            <ReceiptIndianRupee size={18} color="#7C3AED" />
          </div>
          <div className="owner-stat-value">₹3,706.25</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">State Tax</span>
            <span>Maharashtra scope</span>
          </div>
        </div>

        <div className="owner-stat-card">
          <div className="owner-stat-header">
            <span className="owner-stat-label">Total Tax Liability</span>
            <ReceiptIndianRupee size={18} color="#EA580C" />
          </div>
          <div className="owner-stat-value">₹7,412.50</div>
          <div className="owner-stat-footer">
            <span className="trend-badge trend-neutral">CGST + SGST</span>
            <span>ready for GSTR-3B</span>
          </div>
        </div>
      </div>

      {/* Report Records Table */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">Consolidated GST & Tax Register</h3>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Branch Origin</th>
                <th>HSN / SAC</th>
                <th>Taxable Value</th>
                <th>CGST (2.5%)</th>
                <th>SGST (2.5%)</th>
                <th>Total Tax</th>
                <th>Total Billed</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div style={{ fontWeight: 600, color: '#0F172A' }}>Pune Central Outlet</div>
                  <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>BR-PUN-01</div>
                </td>
                <td>996331 (Restaurant Service)</td>
                <td style={{ fontWeight: 600 }}>₹92,400.00</td>
                <td>₹2,310.00</td>
                <td>₹2,310.00</td>
                <td style={{ fontWeight: 600, color: '#EA580C' }}>₹4,620.00</td>
                <td style={{ fontWeight: 700, color: '#059669' }}>₹97,020.00</td>
              </tr>
              <tr>
                <td>
                  <div style={{ fontWeight: 600, color: '#0F172A' }}>Dhule Highway Branch</div>
                  <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>BR-DHL-02</div>
                </td>
                <td>996331 (Restaurant Service)</td>
                <td style={{ fontWeight: 600 }}>₹55,850.00</td>
                <td>₹1,396.25</td>
                <td>₹1,396.25</td>
                <td style={{ fontWeight: 600, color: '#EA580C' }}>₹2,792.50</td>
                <td style={{ fontWeight: 700, color: '#059669' }}>₹58,642.50</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
