import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  GitBranch,
  CreditCard,
  Layers,
  ReceiptIndianRupee,
  Users,
  Store,
  BarChart3,
  LifeBuoy,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import { superAdminApi } from '../services/superAdminApi';
import { useSuperAdminRealtimeEngine } from '../services/superAdminSync';
import { useToast } from '../context/ToastContext';
import '../pages/superadmin/superadmin.css';

interface SidebarItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { label: 'Dashboard', to: '/superadmin/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Business Management', to: '/superadmin/businesses', icon: <Building2 size={18} /> },
  { label: 'Branch Management', to: '/superadmin/branches', icon: <GitBranch size={18} /> },
  { label: 'Subscription Management', to: '/superadmin/subscriptions', icon: <Layers size={18} /> },
  { label: 'Subscription Plans', to: '/superadmin/plans', icon: <ReceiptIndianRupee size={18} /> },
  { label: 'Payment Management', to: '/superadmin/payments', icon: <CreditCard size={18} /> },
  { label: 'User & Role Management', to: '/superadmin/users', icon: <Users size={18} /> },
  { label: 'Branch-wise Sales', to: '/superadmin/branch-sales', icon: <Store size={18} /> },
  { label: 'Reports & Analytics', to: '/superadmin/reports', icon: <BarChart3 size={18} /> },
  { label: 'Support & Complaints', to: '/superadmin/support', icon: <LifeBuoy size={18} /> },
  { label: 'Settings', to: '/superadmin/settings', icon: <Settings size={18} /> },
];

export const SuperAdminLayout: React.FC = () => {
  const { user, logout, refreshProfile } = useSuperAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 : false
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [twoFaSecret, setTwoFaSecret] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');

  useSuperAdminRealtimeEngine((detail) => {
    const name = detail.businessName || detail.payload?.businessName || detail.message;
    showToast('info', name ? `New Cafe Registered: ${name}` : 'New business registered — list updated!');
  });

  React.useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 960;
      setIsMobile(mobile);
      if (!mobile) {
        setSidebarOpen(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/superadmin/login', { replace: true });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superAdminApi.post('/superadmin/auth/change-password', { currentPassword, newPassword });
      showToast('success', 'Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to change password');
    }
  };

  const handleSetup2fa = async () => {
    try {
      const res = await superAdminApi.post('/superadmin/auth/2fa/setup');
      setTwoFaSecret(res.data?.data?.secret || null);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to setup 2FA');
    }
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superAdminApi.post('/superadmin/auth/2fa/enable', { code: twoFaCode });
      showToast('success', '2FA enabled successfully');
      setTwoFaSecret(null);
      setTwoFaCode('');
      await refreshProfile();
    } catch (err: any) {
      showToast('error', err?.message || 'Invalid 2FA code');
    }
  };

  const handleDisable2fa = async () => {
    try {
      await superAdminApi.post('/superadmin/auth/2fa/disable');
      showToast('success', '2FA disabled');
      await refreshProfile();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to disable 2FA');
    }
  };

  return (
    <div className="sa-shell">
      {/* Mobile Overlay */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 40 }}
        />
      )}

      {/* Sidebar */}
      {sidebarOpen && (
        <aside
          className="sa-sidebar"
          style={{
            position: isMobile ? 'fixed' : 'sticky',
            boxShadow: isMobile ? '6px 0 24px rgba(15,23,42,0.35)' : undefined,
          }}
        >
          <div style={{
            padding: '16px 18px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #4F46E5, #2563EB)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                flexShrink: 0,
              }}>
                <ShieldCheck size={21} />
              </div>
              <div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.2 }}>AJALKAR SAAS</div>
                <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '2px' }}>Super Admin Console</div>
              </div>
            </div>
            {isMobile && (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            )}
          </div>

        <nav className="sa-sidebar-nav">
          {SIDEBAR_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => { if (isMobile) setSidebarOpen(false); }}
                className={({ isActive }) => `sa-nav-link${isActive ? ' active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
        </nav>

        <div style={{ padding: '12px 14px', borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}>
          <button
            type="button"
            onClick={() => setSecurityModalOpen(true)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(148, 163, 184, 0.24)',
              background: 'rgba(255,255,255,0.06)',
              color: '#F1F5F9',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              marginBottom: '8px',
            }}
          >
            <KeyRound size={16} />
            <span>Account & 2FA Security</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '9px 12px',
              borderRadius: '8px',
              border: 'none',
              background: 'rgba(239, 68, 68, 0.18)',
              color: '#FECACA',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
      )}

      {/* Main Content */}
      <div className="sa-main-wrap">
        <header
          className="sa-header"
          style={{ padding: isMobile ? '0 14px' : '0 26px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              title="Toggle Sidebar"
              style={{ background: 'none', border: '1px solid #CBD5E1', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: '#1E293B', display: 'flex', alignItems: 'center', flexShrink: 0 }}
            >
              <Menu size={19} />
            </button>
            <span style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Centralized Cafe SaaS Administration
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#0F172A' }}>
                {user?.fullName || user?.username}
              </div>
              <div style={{ fontSize: '13px', color: '#4338CA', fontWeight: 600 }}>
                {user?.role} {user?.twoFactorEnabled ? '• 2FA ON' : ''}
              </div>
            </div>
          </div>
        </header>

        <main className="sa-main" style={{ padding: isMobile ? '16px' : '24px 28px' }}>
          <div className="sa-container">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Account & 2FA Security Modal */}
      {securityModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          zIndex: 100,
        }}>
          <div style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '14px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', color: '#0F172A' }}>Account Security & 2FA</h3>
              <button onClick={() => setSecurityModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleChangePassword} style={{ marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155', marginBottom: '10px' }}>Change Password</div>
              <input
                type="password"
                required
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', marginBottom: '8px', boxSizing: 'border-box', fontSize: '14px' }}
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="New password (min 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', marginBottom: '10px', boxSizing: 'border-box', fontSize: '14px' }}
              />
              <button type="submit" style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: '#4F46E5', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
                Update Password
              </button>
            </form>

            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
                Two-Factor Authentication (TOTP)
              </div>
              {user?.twoFactorEnabled ? (
                <button onClick={handleDisable2fa} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #EF4444', background: '#FEF2F2', color: '#B91C1C', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
                  Disable 2FA
                </button>
              ) : (
                <>
                  {!twoFaSecret ? (
                    <button onClick={handleSetup2fa} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #4F46E5', background: '#EEF2FF', color: '#3730A3', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
                      Generate 2FA Secret
                    </button>
                  ) : (
                    <form onSubmit={handleEnable2fa}>
                      <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '8px', fontSize: '13px', marginBottom: '10px', wordBreak: 'break-all' }}>
                        Add this secret key to Google Authenticator / Authy: <strong>{twoFaSecret}</strong>
                      </div>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="Enter 6-digit code"
                        value={twoFaCode}
                        onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ''))}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', marginBottom: '10px', boxSizing: 'border-box', fontSize: '14px' }}
                      />
                      <button type="submit" style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
                        Verify & Enable 2FA
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
